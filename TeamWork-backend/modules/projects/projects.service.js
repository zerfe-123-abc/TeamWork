const ApiError = require("../../utils/ApiError");
const { createActivity } = require("../activities/activity.service");
const TeamMember = require("../teams/teamMember.model");
const { ensureTeamNotArchived } = require("../teams/teams.service");
const Project = require("./project.model");


/**
 * Verify user is an active team member and is either team OWNER/ADMIN or the project creator.
 */
const authorizeProjectManagement = async (userId, project) => {
    const member = await TeamMember.findOne({
        user: userId,
        team: project.team,
        leftAt: null
    });

    if (!member) {
        throw new ApiError(403, "Not allowed");
    }

    const isTeamAdminOrOwner = member.role === "OWNER" || member.role === "ADMIN";
    const isProjectOwner = project.owner.toString() === userId.toString();

    if (!isTeamAdminOrOwner && !isProjectOwner) {
        throw new ApiError(403, "Not allowed");
    }

    return member;
};

const createProject = async (userId, name, description, teamId, dueDate, status) => {
    const member = await TeamMember.findOne({ user: userId, team: teamId, leftAt: null });
    if (!member) {
        throw new ApiError(403, "Not allowed");
    }
    await ensureTeamNotArchived(teamId, "Cannot create projects in an archived team");
    const project = await Project.create({
        name,
        description,
        team: teamId,
        owner: userId,
        dueDate,
        status: status || "PLANNING"
    });

    await createActivity({
        actor: userId,
        action: 'PROJECT_CREATED',
        entityType: 'Project',
        entityId: project._id,
        team: project.team
    });

    await project.populate([
        { path: "owner", select: "name email" },
        { path: "team", select: "name" }
    ]);

    return project;
};

const getMyProjects = async (userId) => {
    const member = await TeamMember.find({ user: userId, leftAt: null });
    if (member.length === 0) {
        return [];
    }
    const teamIds = member.map(m => m.team);

    const projects = await Project.find({ team: { $in: teamIds }})
        .populate("owner", "name email")
        .populate("team", "name");

    return projects;
};

const getOneProject = async (userId, projectId) => {
    const project = await Project.findById(projectId)
        .populate("owner", "name email")
        .populate("team", "name");

    if (!project || !project.team) {
        throw new ApiError(404, "No project found");
    }

    const member = await TeamMember.findOne({
        user: userId,
        team: project.team._id,
        leftAt: null
    });

    if (!member) {
        throw new ApiError(403, "Not allowed");
    }

    return project;
};
const valuesAreEqual = (oldValue, newValue, field) => {
    if (field === "dueDate") {
        const oldDate = oldValue
            ? new Date(oldValue).toISOString().slice(0, 10)
            : "";

        const newDate = newValue
            ? new Date(newValue).toISOString().slice(0, 10)
            : "";

        return oldDate === newDate;
    }

    return String(oldValue ?? "") === String(newValue ?? "");
};
const updateProject = async (userId, projectId, updateData) => {
    const project = await Project.findOne({ _id: projectId, archivedAt: null });
    if (!project) {
        throw new ApiError(404, "Not found");
    }

    await authorizeProjectManagement(userId, project);
    await ensureTeamNotArchived(project.team, "Cannot update projects in an archived team");
    const updatedProject = await Project
        .findByIdAndUpdate(project._id, updateData, { new: true, runValidators: true })
        .populate("owner", "name email")
        .populate("team", "name");

    const changes = Object.keys(updateData).reduce((acc, field) => {
        if (!valuesAreEqual(project[field], updatedProject[field], field)) {
            acc[field] = {
                oldValue: project[field],
                newValue: updatedProject[field]
            };
        }

        return acc;
    }, {});

    if (Object.keys(changes).length > 0) {
        await createActivity({
            actor: userId,
            action: 'PROJECT_UPDATED',
            entityType: 'Project',
            entityId: updatedProject._id,
            team: project.team,
            metadata: {
                changes
            }
        });
    }
    return updatedProject
}
const deleteProject = async (userId, projectId) => {
    const project = await Project.findOne({ _id: projectId, archivedAt: null });
    if (!project) {
        throw new ApiError(404, "Not found");
    }

    await authorizeProjectManagement(userId, project);
    await ensureTeamNotArchived(project.team, "Cannot archive projects in an archived team");
    const deletedProject = await Project.findByIdAndUpdate(project._id, {
        archivedAt: new Date()
    }, {
        new: true, runValidators: true
    });

    await createActivity({
        actor: userId,
        action: 'PROJECT_ARCHIVED',
        entityType: 'Project',
        entityId: deletedProject._id,
        team: project.team
    });

    return deletedProject;
}
const restoreProject = async (userId, projectId) => {
    // Find an archived project
    const project = await Project.findOne({
        _id: projectId,
        archivedAt: { $ne: null }
    });

    if (!project) {
        throw new ApiError(404, "Archived project not found");
    }

    await authorizeProjectManagement(userId, project);

    await ensureTeamNotArchived(project.team, "Cannot restore projects in an archived team");

    // Restore the project
    const restoredProject = await Project.findByIdAndUpdate(
        project._id,
        { archivedAt: null },
        { new: true, runValidators: true }
    )
        .populate("owner", "name email")
        .populate("team", "name");

    // Record the activity
    await createActivity({
        actor: userId,
        action: "PROJECT_RESTORED",
        entityType: "Project",
        entityId: restoredProject._id,
        team: project.team
    });

    return restoredProject;
};
module.exports = {
    createProject,
    getMyProjects,
    getOneProject,
    updateProject,
    deleteProject,
    restoreProject
}