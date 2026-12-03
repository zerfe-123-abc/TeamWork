const crypto = require('crypto');
const mongoose = require('mongoose');
const ApiError = require('../../utils/ApiError');
const { isEmailConfigured, sendInvitationEmail } = require('../../utils/emailService');
const { createActivity } = require('../activities/activity.service');
const User = require('../auth/user.model');
const Activity = require('../activities/activity.model');
const Comment = require('../comment/comment.model');
const Notification = require('../notifications/notification.model');
const Project = require('../projects/project.model');
const Task = require('../tasks/tasks.model');
const Team = require('./team.model');
const Invitation = require('./teamInvitation.model');
const TeamMember = require('./teamMember.model');

const INVITATION_EXPIRY_MS = 24 * 60 * 60 * 1000;
const FALLBACK_INVITATION_MESSAGE =
    'Invitation saved, but email delivery is currently unavailable. Share the invitation link or code manually.';

const normalizeEmail = (email) => email.trim().toLowerCase();

const requireTeamAndMembership = async (userId, teamId) => {
    const team = await Team.findById(teamId);
    if (!team) {
        throw new ApiError(404, "The team doesn't exist");
    }

    const member = await TeamMember.findOne({
        user: userId,
        team: teamId,
        leftAt: null
    });
    if (!member) {
        throw new ApiError(403, 'You are not a member of this team');
    }

    return { team, member };
};

const assertHasRole = (member, allowedRoles, message) => {
    if (!allowedRoles.includes(member.role)) {
        throw new ApiError(403, message);
    }
};

const assertTeamNotArchived = (team, message = 'Archived teams are read-only') => {
    if (team.archivedAt) {
        throw new ApiError(409, message);
    }
};

const ensureTeamNotArchived = async (teamId, message = 'Archived teams are read-only') => {
    const team = await Team.findById(teamId);
    if (!team) {
        throw new ApiError(404, "The team doesn't exist");
    }
    assertTeamNotArchived(team, message);
    return team;
};

const expireStaleInvitations = async (filter, now = new Date()) => {
    await Invitation.updateMany(
        {
            ...filter,
            status: 'PENDING',
            acceptedAt: null,
            cancelledAt: null,
            expiresAt: { $lte: now }
        },
        {
            $set: { status: 'EXPIRED' }
        }
    );
};

const createTeam = async (id, name) => {
    const session = await mongoose.startSession();
    let team;
    let teamMember;
    try {
        await session.withTransaction(async () => {
            const createdTeams = await Team.create(
                [{ name: name.trim(), owner: id }],
                { session }
            );
            team = createdTeams[0];

            const createdTeamMembers = await TeamMember.create(
                [{
                    user: id,
                    team: team._id,
                    role: 'OWNER',
                    joinedAt: new Date()
                }],
                { session }
            );
            teamMember = createdTeamMembers[0];

            await createActivity(
                {
                    actor: teamMember.user,
                    action: 'TEAM_CREATED',
                    entityType: 'Team',
                    entityId: teamMember.team,
                    team: teamMember.team
                },
                session
            );
        });

        return { team, teamMember };
    } catch (error) {
        if (error.code === 11000) {
            throw new ApiError(409, 'You already have a team with this name.');
        }
        throw error;
    } finally {
        await session.endSession();
    }
};

const getTeams = async (id) => {
    const memberships = await TeamMember.find({
        user: id,
        leftAt: null
    }).populate('team');

    return memberships
        .filter((membership) => Boolean(membership.team))
        .map((membership) => ({
            ...membership.team.toObject(),
            myRole: membership.role
        }));
};

const getTeam = async (userId, teamId) => {
    const { team } = await requireTeamAndMembership(userId, teamId);
    return team;
};

const updateTeam = async (userId, teamId, name) => {
    const { team, member } = await requireTeamAndMembership(userId, teamId);
    assertHasRole(
        member,
        ['OWNER', 'ADMIN'],
        'Only the team owner or admin can edit the team'
    );
    assertTeamNotArchived(team, 'Archived teams cannot be edited');

    const trimmedName = name?.trim();
    if (!trimmedName) {
        throw new ApiError(400, 'Team name is required');
    }

    const previousName = team.name;

    try {
        team.name = trimmedName;
        await team.save();
    } catch (error) {
        if (error.code === 11000) {
            throw new ApiError(409, 'You already have a team with this name.');
        }
        throw error;
    }

    if (previousName !== trimmedName) {
        await createActivity({
            actor: userId,
            action: 'TEAM_UPDATED',
            entityType: 'Team',
            entityId: teamId,
            team: teamId,
            metadata: {
                changes: {
                    name: trimmedName
                }
            }
        });
    }

    return team;
};

const archiveTeam = async (userId, teamId) => {
    const { team, member } = await requireTeamAndMembership(userId, teamId);
    assertHasRole(member, ['OWNER'], 'Only the team owner can archive this team');

    if (team.archivedAt) {
        throw new ApiError(409, 'Team is already archived');
    }

    team.archivedAt = new Date();
    await team.save();

    await createActivity({
        actor: userId,
        action: 'TEAM_ARCHIVED',
        entityType: 'Team',
        entityId: teamId,
        team: teamId
    });

    return team;
};

const unarchiveTeam = async (userId, teamId) => {
    const { team, member } = await requireTeamAndMembership(userId, teamId);
    assertHasRole(member, ['OWNER'], 'Only the team owner can unarchive this team');

    if (!team.archivedAt) {
        throw new ApiError(409, 'Team is not archived');
    }

    team.archivedAt = null;
    await team.save();

    await createActivity({
        actor: userId,
        action: 'TEAM_UNARCHIVED',
        entityType: 'Team',
        entityId: teamId,
        team: teamId
    });

    return team;
};

const createInvitation = async (userId, teamId, email) => {
    const { team, member } = await requireTeamAndMembership(userId, teamId);
    assertHasRole(
        member,
        ['OWNER', 'ADMIN'],
        'Only owner or admins can create invitations'
    );
    assertTeamNotArchived(team, 'Cannot invite members to an archived team');

    const normalizedEmail = normalizeEmail(email);

    const existingUser = await User.findOne({ email: normalizedEmail }).select('_id');
    if (existingUser) {
        const existingMember = await TeamMember.findOne({
            team: teamId,
            user: existingUser._id,
            leftAt: null
        });
        if (existingMember) {
            throw new ApiError(409, 'User is already an active member of this team');
        }
    }

    const now = new Date();
    await expireStaleInvitations({ team: teamId, email: normalizedEmail }, now);

    const duplicatePending = await Invitation.findOne({
        team: teamId,
        email: normalizedEmail,
        status: 'PENDING',
        acceptedAt: null,
        cancelledAt: null,
        expiresAt: { $gt: now }
    });
    if (duplicatePending) {
        throw new ApiError(409, 'A pending invitation already exists for this email');
    }

    const code = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(now.getTime() + INVITATION_EXPIRY_MS);

    const invitation = await Invitation.create({
        team: teamId,
        invitedBy: userId,
        email: normalizedEmail,
        code,
        status: 'PENDING',
        expiresAt
    });

    let emailSent = false;
    let message = FALLBACK_INVITATION_MESSAGE;

    if (!isEmailConfigured()) {
        console.warn('Invitation email skipped: email provider is not configured');
    } else {
        try {
            const providerResult = await sendInvitationEmail(normalizedEmail, team.name, code);
            if (providerResult?.messageId) {
                emailSent = true;
                message = null;
            }
        } catch (error) {
            console.error('Invitation email delivery failed:', {
                message: error?.message || 'Unknown error',
                status: error?.status,
                code: error?.code
            });
        }
    }

    return {
        invitation,
        emailSent,
        message
    };
};

const getPendingInvitations = async (userId, teamId) => {
    const { member } = await requireTeamAndMembership(userId, teamId);
    assertHasRole(
        member,
        ['OWNER', 'ADMIN'],
        'Only owner or admins can view pending invitations'
    );

    const now = new Date();
    await expireStaleInvitations({ team: teamId }, now);

    const invitations = await Invitation.find({
        team: teamId,
        status: 'PENDING',
        acceptedAt: null,
        cancelledAt: null,
        expiresAt: { $gt: now }
    }).sort({ createdAt: -1 });

    return invitations;
};

const cancelInvitation = async (userId, teamId, invitationId) => {
    const { team, member } = await requireTeamAndMembership(userId, teamId);
    assertHasRole(
        member,
        ['OWNER', 'ADMIN'],
        'Only owner or admins can cancel invitations'
    );
    assertTeamNotArchived(team, 'Cannot cancel invitations for an archived team');

    const invitation = await Invitation.findOne({
        _id: invitationId,
        team: teamId
    });
    if (!invitation) {
        throw new ApiError(404, 'Invitation not found');
    }

    if (invitation.status === 'ACCEPTED' || invitation.acceptedAt) {
        throw new ApiError(409, 'Accepted invitations cannot be cancelled');
    }

    if (invitation.status === 'CANCELLED' || invitation.cancelledAt) {
        throw new ApiError(409, 'Invitation is already cancelled');
    }

    const now = new Date();
    if (invitation.status === 'EXPIRED' || invitation.expiresAt <= now) {
        if (invitation.status === 'PENDING') {
            invitation.status = 'EXPIRED';
            await invitation.save();
        }
        throw new ApiError(409, 'Expired invitations cannot be cancelled');
    }

    invitation.status = 'CANCELLED';
    invitation.cancelledAt = now;
    await invitation.save();

    await createActivity({
        actor: userId,
        action: 'INVITATION_CANCELLED',
        entityType: 'Team',
        entityId: teamId,
        team: teamId,
        metadata: {
            invitationId: invitation._id,
            email: invitation.email
        }
    });

    return invitation;
};

const acceptInvitation = async (code, user) => {
    if (typeof code !== 'string' || !code.trim()) {
        throw new ApiError(400, 'Invalid invitation code');
    }

    const trimmedCode = code.trim();
    const invitation = await Invitation.findOne({ code: trimmedCode });
    if (!invitation) {
        throw new ApiError(400, 'Invalid or expired invitation');
    }

    if (invitation.status === 'CANCELLED' || invitation.cancelledAt) {
        throw new ApiError(400, 'This invitation has been cancelled');
    }

    if (invitation.status === 'ACCEPTED' || invitation.acceptedAt) {
        throw new ApiError(409, 'This invitation has already been accepted');
    }

    const now = new Date();
    if (invitation.status === 'EXPIRED' || invitation.expiresAt <= now) {
        if (invitation.status === 'PENDING') {
            invitation.status = 'EXPIRED';
            await invitation.save();
        }
        throw new ApiError(400, 'Invitation has expired');
    }

    if (normalizeEmail(invitation.email) !== normalizeEmail(user.email)) {
        throw new ApiError(403, 'This invitation is for a different email address');
    }

    const team = await Team.findById(invitation.team);
    if (!team) {
        throw new ApiError(404, "The team doesn't exist");
    }
    assertTeamNotArchived(team, 'Cannot accept invitations for an archived team');

    const existingMember = await TeamMember.findOne({
        team: team._id,
        user: user._id,
        leftAt: null
    });
    if (existingMember) {
        throw new ApiError(409, 'You are already a member');
    }

    const session = await mongoose.startSession();
    let newMember;
    let modifiedInvitation;

    try {
        await session.withTransaction(async () => {
            const acceptTime = new Date();
            modifiedInvitation = await Invitation.findOneAndUpdate(
                {
                    _id: invitation._id,
                    status: 'PENDING',
                    acceptedAt: null,
                    cancelledAt: null,
                    expiresAt: { $gt: acceptTime }
                },
                {
                    $set: {
                        status: 'ACCEPTED',
                        acceptedAt: acceptTime
                    }
                },
                { new: true, session }
            );

            if (!modifiedInvitation) {
                throw new ApiError(409, 'This invitation is no longer valid');
            }

            const createdMembers = await TeamMember.create(
                [{
                    user: user._id,
                    team: team._id,
                    role: 'MEMBER',
                    joinedAt: acceptTime
                }],
                { session }
            );
            newMember = createdMembers[0];

            await createActivity(
                {
                    actor: user._id,
                    action: 'MEMBER_JOINED',
                    entityType: 'Team',
                    entityId: team._id,
                    team: team._id,
                    metadata: {
                        member: user._id
                    }
                },
                session
            );
        });

        return { newMember, modifiedInvitation };
    } catch (error) {
        if (error.code === 11000) {
            throw new ApiError(409, 'You are already a member');
        }
        throw error;
    } finally {
        await session.endSession();
    }
};

const getTeamMembers = async (userId, teamId) => {
    await requireTeamAndMembership(userId, teamId);
    const teamMembers = await TeamMember.find({ team: teamId, leftAt: null }).populate(
        'user',
        'name email createdAt'
    );

    return teamMembers;
};

const updateTeamRole = async (userId, teamId, memberId, role) => {
    const { team, member: requesterDoc } = await requireTeamAndMembership(userId, teamId);
    assertTeamNotArchived(team, 'Cannot update member roles in an archived team');

    assertHasRole(
        requesterDoc,
        ['OWNER'],
        'Only the team owner can update member roles'
    );

    if (userId.toString() === memberId.toString()) {
        throw new ApiError(403, 'You cannot change your own role');
    }

    const member = await TeamMember.findOne({
        user: memberId,
        team: teamId,
        leftAt: null
    });
    if (!member) {
        throw new ApiError(404, 'Team member not found');
    }

    if (member.role === 'OWNER') {
        throw new ApiError(403, 'Team owner role cannot be modified');
    }

    if (role === 'OWNER') {
        throw new ApiError(403, 'Invalid role');
    }

    if (member.role === role) {
        return member;
    }

    const newMemberRole = await TeamMember.findByIdAndUpdate(
        member._id,
        { role },
        { new: true }
    );

    await createActivity({
        actor: userId,
        action: 'MEMBER_ROLE_UPDATED',
        entityType: 'Team',
        entityId: teamId,
        team: teamId,
        metadata: {
            changes: {
                oldRole: member.role,
                newRole: newMemberRole.role
            }
        }
    });

    return newMemberRole;
};

const getTeamNotificationResources = async (teamId, session) => {
    const projects = await Project.find({ team: teamId })
        .select('_id')
        .session(session);
    const projectIds = projects.map((project) => project._id);

    const tasks = projectIds.length > 0
        ? await Task.find({ project: { $in: projectIds } }).select('_id').session(session)
        : [];
    const taskIds = tasks.map((task) => task._id);

    const invitations = await Invitation.find({ team: teamId })
        .select('_id')
        .session(session);
    const invitationIds = invitations.map((inv) => inv._id);

    const notificationFilters = [
        { type: 'TEAM_INVITATION', relatedId: { $in: [teamId, ...invitationIds] } }
    ];
    if (taskIds.length > 0) {
        notificationFilters.push({
            type: { $in: ['TASK_ASSIGNED', 'TASK_COMMENT'] },
            relatedId: { $in: taskIds }
        });
    }
    if (projectIds.length > 0) {
        notificationFilters.push({
            type: 'PROJECT_UPDATED',
            relatedId: { $in: projectIds }
        });
    }

    return { projectIds, taskIds, notificationFilters };
};

const deleteUserTeamNotifications = async (teamId, recipientUserId, session) => {
    const { notificationFilters } = await getTeamNotificationResources(teamId, session);
    await Notification.deleteMany(
        {
            recipient: recipientUserId,
            $or: notificationFilters
        },
        { session }
    );
};

const unassignIncompleteMemberTasks = async (teamId, memberUserId, session) => {
    const teamProjects = await Project.find({ team: teamId })
        .select('_id')
        .session(session);
    const projectIds = teamProjects.map((project) => project._id);

    if (projectIds.length === 0) {
        return;
    }

    await Task.updateMany(
        {
            project: { $in: projectIds },
            assignedTo: memberUserId,
            status: { $ne: 'COMPLETED' },
            archivedAt: null
        },
        {
            $set: { assignedTo: null }
        },
        { session }
    );
};

const leaveTeam = async (userId, teamId) => {
    const { team, member: memberDoc } = await requireTeamAndMembership(userId, teamId);
    assertTeamNotArchived(team, 'Cannot leave an archived team');

    if (memberDoc.role === 'OWNER') {
        throw new ApiError(403, 'Owner must transfer ownership before leaving the team');
    }

    const session = await mongoose.startSession();
    let leftMember;

    try {
        await session.withTransaction(async () => {
            leftMember = await TeamMember.findOneAndUpdate(
                { _id: memberDoc._id, leftAt: null },
                { $set: { leftAt: new Date() } },
                { returnDocument: 'after', session }
            );

            if (!leftMember) {
                throw new ApiError(404, 'Active team membership not found');
            }

            await unassignIncompleteMemberTasks(teamId, userId, session);
            await deleteUserTeamNotifications(team._id, userId, session);

            await createActivity(
                {
                    actor: userId,
                    action: 'MEMBER_LEFT',
                    entityType: 'Team',
                    entityId: teamId,
                    team: teamId,
                    metadata: {
                        member: userId
                    }
                },
                session
            );
        });

        return leftMember;
    } finally {
        await session.endSession();
    }
};

const deleteTeamMember = async (userId, teamId, memberId) => {
    const { team, member: requesterDoc } = await requireTeamAndMembership(userId, teamId);
    assertTeamNotArchived(team, 'Cannot remove members from an archived team');

    assertHasRole(
        requesterDoc,
        ['OWNER', 'ADMIN'],
        'You are not allowed to delete team members'
    );

    if (userId.toString() === memberId.toString()) {
        throw new ApiError(403, 'You cannot remove yourself');
    }

    const targetedDoc = await TeamMember.findOne({
        user: memberId,
        team: teamId,
        leftAt: null
    });
    if (!targetedDoc) {
        throw new ApiError(404, 'Team member not found');
    }

    if (targetedDoc.role === 'OWNER') {
        throw new ApiError(403, 'Owner cannot be deleted');
    }

    if (requesterDoc.role === 'ADMIN' && targetedDoc.role === 'ADMIN') {
        throw new ApiError(403, 'You cannot remove another team admin');
    }

    const session = await mongoose.startSession();
    let deletedMember;

    try {
        await session.withTransaction(async () => {
            deletedMember = await TeamMember.findOneAndUpdate(
                { _id: targetedDoc._id, leftAt: null },
                { $set: { leftAt: new Date() } },
                { returnDocument: 'after', session }
            );

            if (!deletedMember) {
                throw new ApiError(404, 'Team member not found');
            }

            await unassignIncompleteMemberTasks(teamId, memberId, session);
            await deleteUserTeamNotifications(team._id, deletedMember.user, session);

            await createActivity(
                {
                    actor: userId,
                    action: 'MEMBER_REMOVED',
                    entityType: 'Team',
                    entityId: teamId,
                    team: teamId,
                    metadata: {
                        removedMember: deletedMember.user
                    }
                },
                session
            );
        });

        return deletedMember;
    } finally {
        await session.endSession();
    }
};

const transferOwnership = async (userId, teamId, newOwnerId) => {
    const { team, member: currentOwnerMember } = await requireTeamAndMembership(userId, teamId);
    assertHasRole(
        currentOwnerMember,
        ['OWNER'],
        'Only the team owner can transfer ownership'
    );
    assertTeamNotArchived(team, 'Cannot transfer ownership of an archived team');

    if (userId.toString() === newOwnerId.toString()) {
        throw new ApiError(400, 'You are already the owner of this team');
    }

    const targetMember = await TeamMember.findOne({
        user: newOwnerId,
        team: teamId,
        leftAt: null
    });
    if (!targetMember) {
        throw new ApiError(404, 'New owner must be an active member of this team');
    }

    const session = await mongoose.startSession();
    let updatedTeam;
    let previousOwnerMember;
    let newOwnerMember;

    try {
        await session.withTransaction(async () => {
            updatedTeam = await Team.findOneAndUpdate(
                { _id: teamId, owner: userId, archivedAt: null },
                { $set: { owner: newOwnerId } },
                { returnDocument: 'after', session }
            );
            if (!updatedTeam) {
                throw new ApiError(409, 'Team ownership changed concurrently or team is archived');
            }

            previousOwnerMember = await TeamMember.findOneAndUpdate(
                { _id: currentOwnerMember._id, team: teamId, user: userId, role: 'OWNER', leftAt: null },
                { $set: { role: 'ADMIN' } },
                { returnDocument: 'after', session }
            );
            if (!previousOwnerMember) {
                throw new ApiError(409, 'Current owner membership changed concurrently');
            }

            newOwnerMember = await TeamMember.findOneAndUpdate(
                { _id: targetMember._id, team: teamId, user: newOwnerId, role: { $ne: 'OWNER' }, leftAt: null },
                { $set: { role: 'OWNER' } },
                { returnDocument: 'after', session }
            );
            if (!newOwnerMember) {
                throw new ApiError(409, 'Target membership changed concurrently');
            }

            await createActivity(
                {
                    actor: userId,
                    action: 'OWNERSHIP_TRANSFERRED',
                    entityType: 'Team',
                    entityId: teamId,
                    team: teamId,
                    metadata: {
                        previousOwner: userId,
                        newOwner: newOwnerId
                    }
                },
                session
            );
        });

        return {
            team: updatedTeam,
            previousOwner: previousOwnerMember,
            newOwner: newOwnerMember
        };
    } catch (error) {
        if (error.code === 11000) {
            throw new ApiError(409, 'Target user already owns a team with this name');
        }
        throw error;
    } finally {
        await session.endSession();
    }
};

const deleteTeam = async (userId, teamId) => {
    const { member } = await requireTeamAndMembership(userId, teamId);
    assertHasRole(member, ['OWNER'], 'Only the team owner can permanently delete this team');

    const session = await mongoose.startSession();

    try {
        await session.withTransaction(async () => {
            const team = await Team.findOne({ _id: teamId, owner: userId }).session(session);
            if (!team) {
                throw new ApiError(403, 'Only the team owner can permanently delete this team');
            }

            const {
                projectIds,
                taskIds,
                notificationFilters
            } = await getTeamNotificationResources(team._id, session);

            if (taskIds.length > 0) {
                await Comment.deleteMany({ task: { $in: taskIds } }, { session });
            }

            await Notification.deleteMany({ $or: notificationFilters }, { session });

            if (projectIds.length > 0) {
                await Task.deleteMany({ project: { $in: projectIds } }, { session });
            }

            await Project.deleteMany({ team: teamId }, { session });
            await Activity.deleteMany({ team: teamId }, { session });
            await Invitation.deleteMany({ team: teamId }, { session });
            await TeamMember.deleteMany({ team: teamId }, { session });
            await Team.deleteOne({ _id: teamId, owner: userId }, { session });
        });

        return true;
    } finally {
        await session.endSession();
    }
};

module.exports = {
    createTeam,
    getTeams,
    getTeam,
    updateTeam,
    createInvitation,
    getPendingInvitations,
    cancelInvitation,
    acceptInvitation,
    accceptInvitation: acceptInvitation,
    getTeamMembers,
    updateTeamRole,
    leaveTeam,
    deleteTeamMember,
    transferOwnership,
    deleteTeam,
    archiveTeam,
    unarchiveTeam,
    ensureTeamNotArchived
};
