const ApiError = require("../../utils/ApiError");
const { createActivity } = require("../activities/activity.service");
const Team = require("./team.model");
const Invitation = require("./teamInvitation.model");
const TeamMember = require("./teamMember.model");

const crypto = require('crypto');
const { sendInvitationEmail } = require('../../utils/emailService');

const mongoose = require("mongoose");

const createTeam = async (id, name) => {
    const session = await mongoose.startSession();
    let team;
    let teamMember;
    try {
        await session.withTransaction(async () => {
            const createdTeams = await Team.create([
                {
                    name,
                    owner: id
                }
            ],
                { session: session })
            team = createdTeams[0];



            const createdTeamMembers = await TeamMember.create([{
                user: id,
                team: team._id,
                role: "OWNER",
                joinedAt: new Date()
            }], { session });

            teamMember = createdTeamMembers[0];

            await createActivity({
                actor: teamMember.user,
                action: 'TEAM_CREATED',
                entityType: 'Team',
                entityId: teamMember.team,
                team: teamMember.team

            }, session);
        });


        return { team, teamMember };
    } catch (error) {
        if (error.code === 11000) {
            throw new ApiError(409, "You already have a team with this name.");
        }
        throw error;
    } finally {
        await session.endSession();
    }

}

const getTeams = async (id) => {
    const memberships = await TeamMember.find({
        user: id,
        leftAt: null
    }).populate("team");

    return memberships.map((membership) => ({
        ...membership.team.toObject(),
        myRole: membership.role
    }));
};

const getTeam = async (userId, teamId) => {
    const team = await Team.findById(teamId);
    if (!team) {
        throw new ApiError(404, "The team doesn't exist");
    }
    const member = await TeamMember.findOne({ user: userId, team: teamId, leftAt: null });
    if (!member) {
        throw new ApiError(403, "Only access the teams if you are a member")
    }
    return team;
}
const updateTeam = async (userId, teamId, name) => {
    const team = await getTeam(userId, teamId);

    const member = await TeamMember.findOne({
        user: userId,
        team: teamId,
        leftAt: null
    });

    if (!member) {
        throw new ApiError(403, "You are not a member of this team");
    }

    if (member.role !== "OWNER" && member.role !== "ADMIN") {
        throw new ApiError(
            403,
            "Only the team owner or admin can edit the team"
        );
    }

    const trimmedName = name?.trim();

    if (!trimmedName) {
        throw new ApiError(400, "Team name is required");
    }

    try {
        team.name = trimmedName;
        await team.save();
    } catch (error) {
        if (error.code === 11000) {
            throw new ApiError(409, "You already have a team with this name.");
        }
        throw error;
    }

    await createActivity({
        actor: userId,
        action: "TEAM_UPDATED",
        entityType: "Team",
        entityId: teamId,
        team: teamId,
        metadata: {
            changes: {
                name: trimmedName
            }
        }
    });

    return team;
};

const archiveTeam = async (userId, teamId) => {
    const team = await getTeam(userId, teamId);

    const owner = await TeamMember.findOne({
        user: userId,
        team: teamId,
        role: "OWNER",
        leftAt: null
    });

    if (!owner) {
        throw new ApiError(
            403,
            "Only the team owner can archive this team"
        );
    }

    if (team.archivedAt) {
        throw new ApiError(409, "Team is already archived");
    }

    team.archivedAt = new Date();
    await team.save();

    await createActivity({
        actor: userId,
        action: "TEAM_ARCHIVED",
        entityType: "Team",
        entityId: teamId,
        team: teamId
    });

    return team;
};

const unarchiveTeam = async (userId, teamId) => {
    const team = await getTeam(userId, teamId);

    const owner = await TeamMember.findOne({
        user: userId,
        team: teamId,
        role: "OWNER",
        leftAt: null
    });

    if (!owner) {
        throw new ApiError(
            403,
            "Only the team owner can unarchive this team"
        );
    }

    if (!team.archivedAt) {
        throw new ApiError(409, "Team is not archived");
    }

    team.archivedAt = null;
    await team.save();

    await createActivity({
        actor: userId,
        action: "TEAM_UNARCHIVED",
        entityType: "Team",
        entityId: teamId,
        team: teamId
    });

    return team;
};

const createInvitation = async (userId, teamId, email) => {
    const team = await getTeam(userId, teamId);

    const creator = await TeamMember.findOne({ team: teamId, user: userId, role: { $in: ["OWNER", "ADMIN"] }, leftAt: null })
        .populate('team');
    if (!creator) {
        throw new ApiError(403, "Only owner or admins can generate an invitation code");
    }

    const code = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const invitation = await Invitation.create({
        team: teamId,
        invitedBy: userId,
        email,
        code,
        expiresAt
    });

    await sendInvitationEmail(email, creator.team.name, code);

    return invitation;

}

const getPendingInvitations = async (userId, teamId) => {
    await getTeam(userId, teamId);
    const invitations = await Invitation.find({
        team: teamId,
        acceptedAt: null,
        expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });
    return invitations;
}
const accceptInvitation = async (code, user) => {
    const invitation = await Invitation.findOne({ code: code, acceptedAt: null, expiresAt: { $gt: new Date(Date.now()) } });
    if (!invitation) {
        throw new ApiError(400, "Invalid or expired link")
    }
    if (invitation.email !== user.email) {
        throw new ApiError(403, "This invitation is for different email address")
    }
    const team = invitation.team;
    const member = await TeamMember.findOne({ team: team, user: user._id, leftAt: null });
    if (member) {
        throw new ApiError(409, "You are already a member")
    }

    const newMember = await TeamMember.create({
        user: user._id,
        team: team,
        role: "MEMBER",
        joinedAt: new Date()
    })

    const modifiedInvitation = await Invitation
        .findByIdAndUpdate(invitation._id,
            { acceptedAt: new Date(Date.now()) }
        )

    await createActivity({
        actor: user._id,
        action: 'MEMBER_JOINED',
        entityType: 'Team',
        entityId: team,
        team: team,
        metadata: {
            member: user._id
        }
    })

    return { newMember, modifiedInvitation }
}
const getTeamMembers = async (userId, teamId) => {
    const team = await getTeam(userId, teamId);
    const teamMember = await TeamMember.find({ team: teamId, leftAt: null }).populate('user', 'name email createdAt');

    return teamMember;
}

const updateTeamRole = async (userId, teamId, memberId, role) => {
    const ownerOrAdmin = await TeamMember.findOne({ user: userId, team: teamId, role: { $in: ["OWNER", "ADMIN"] }, leftAt: null });
    if (!ownerOrAdmin) {
        throw new ApiError(403, "You are not allowed")
    }
    const member = await TeamMember.findOne({ user: memberId, team: teamId, leftAt: null });
    if (!member) {
        throw new ApiError(404, "Only change role for team member");
    }
    if (member.role === "OWNER") {
        throw new ApiError(403, "Invalid user")
    }
    if (role === "OWNER") {
        throw new ApiError(403, "Invalid role")
    }
    const newMemberRole = await TeamMember.findByIdAndUpdate(member._id,
        { role: role }, { new: true }
    );

    if (member.role !== newMemberRole.role) {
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
    }

    return newMemberRole;
}
const leaveTeam = async (userId, teamId) => {
    const team = await getTeam(userId, teamId);

    const memberDoc = await TeamMember.findOne({ team: teamId, user: userId, leftAt: null });
    if (memberDoc.role === "OWNER") {
        throw new ApiError(403, "Owner is not allowed to leave")
    }
    const leftMember = await TeamMember.findByIdAndUpdate(memberDoc._id,
        { leftAt: new Date() }, { new: true })
    return leftMember
}
const deleteTeamMember = async (userId, teamId, memberId) => {
    const requesterDoc = await TeamMember.findOne({ user: userId, team: teamId, leftAt: null });
    const targetedDoc = await TeamMember.findOne({ user: memberId, team: teamId, leftAt: null });
    if (!requesterDoc || !targetedDoc) {
        throw new ApiError(404, "Not allowed")
    }
    if (requesterDoc.role === "MEMBER") {
        throw new ApiError(403, "You are not allowed to delete")
    }
    if (targetedDoc.role === "OWNER") {
        throw new ApiError(403, "Owner can not be deleted")
    }
    if (requesterDoc.role === "ADMIN" && targetedDoc.role === "ADMIN") {
        throw new ApiError(403, "You can not remove the team admin")
    }

    const deletedMember = await TeamMember.findByIdAndUpdate(targetedDoc._id,
        { leftAt: new Date() }, { new: true }
    )

    await createActivity({
        actor: userId,
        action: 'MEMBER_REMOVED',
        entityType: 'Team',
        entityId: teamId,
        team: teamId,
        metadata: {
            removedMember: deletedMember.user
        }
    })

    return deletedMember
}
module.exports = {
    createTeam,
    getTeams,
    getTeam,
    updateTeam,
    createInvitation,
    getPendingInvitations,
    accceptInvitation,
    getTeamMembers,
    updateTeamRole,
    leaveTeam,
    deleteTeamMember,
    archiveTeam,
    unarchiveTeam
};