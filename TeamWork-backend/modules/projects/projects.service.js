const ApiError = require("../../utils/ApiError");
const { createActivity } = require("../activities/activity.service");
const TeamMember = require("../teams/teamMember.model");
const Project = require("./project.model");


const createProject = async (userId, name, description, teamId, dueDate) => {
    const member = await TeamMember.findOne({ user: userId, team: teamId, leftAt: null });
    if (!member) {
        throw new ApiError(403, "Not allowed")
    }
    const project = await Project.create({
        name,
        description,
        team: teamId,
        owner: userId,
        dueDate
    });

    await createActivity({
        actor: userId,
        action: 'PROJECT_CREATED',
        entityType: 'Project',
        entityId: project._id,
        team: project.team
    })

    return project
}

const getMyProjects = async (userId) => {
    const member = await TeamMember.find({ user: userId, leftAt: null });
    if (member.length === 0) {
        throw new ApiError(403, "You should belong to a team")
    }
    const teamIds = member.map(m => m.team);

    const projects = await Project.find({ team: { $in: teamIds }})
        .populate("owner", "name email")
        .populate("team", "name");

    return projects
}
const getOneProject = async (userId, projectId) => {
    const project = await Project.findById(projectId)
        .populate("owner", "name email")
        .populate("team", "name");

    if (!project) {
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
        throw new ApiError(404, "Not found")
    }
    const projectOwner = await Project.findOne({ _id: project._id, owner: userId });
    if (!projectOwner) {
        const allowedMember = await TeamMember.findOne({ user: userId, team: project.team, role: { $in: ["OWNER", "ADMIN"] }, leftAt: null });
        if (!allowedMember) {
            throw new ApiError(403, "Not allowed");
        }
    }
    const updatedProject = await Project
        .findByIdAndUpdate(project._id, updateData, { new: true, runValidators: true })
        .populate("owner", "name email")
        .populate("team", "name");

    const updatedFields = Object.keys(updateData);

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
        throw new ApiError(404, "Not found")
    }
    const owner = await Project.findOne({ owner: userId, _id: projectId });
    if (!owner) {
        const allowedMember = await TeamMember.findOne({ team: project.team, user: userId, role: { $in: ["OWNER", "ADMIN"] }, leftAt: null });
        if (!allowedMember) {
            throw new ApiError(403, "Not allowed");
        }
    }
    const deletedProject = await Project.findByIdAndUpdate(project._id, {
        archivedAt: new Date()
    }, {
        new: true, runValidators: true
    })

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

    // Check whether the user owns the project
    const owner = await Project.findOne({
        _id: projectId,
        owner: userId
    });

    // If not the project owner, check team permissions
    if (!owner) {
        const allowedMember = await TeamMember.findOne({
            team: project.team,
            user: userId,
            role: { $in: ["OWNER", "ADMIN"] },
            leftAt: null
        });

        if (!allowedMember) {
            throw new ApiError(403, "Not allowed");
        }
    }

    // Restore the project
    const restoredProject = await Project.findByIdAndUpdate(
        project._id,
        { archivedAt: null },
        { new: true, runValidators: true }
    );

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