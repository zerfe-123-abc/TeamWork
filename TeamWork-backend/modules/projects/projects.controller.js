const { createProject, getMyProjects, getOneProject, updateProject, deleteProject, restoreProject } = require("./projects.service");

const create = async (req, res) => {
    const userId = req.user._id;
    const {name, description, teamId, dueDate} = req.body;

    const project = await createProject(userId, name, description, teamId, dueDate);

    res.status(201).json({
        success: true,
        data:{project}
    });
}
const getProjects = async (req, res) => {
    const userId = req.user._id;

    const projects = await getMyProjects(userId);

    res.status(200).json({
        success: true,
        data: projects
    })
}

const getProject = async (req, res) => {
    const userId = req.user._id;
    const projectId = req.params.projectId;

    const project = await getOneProject(userId, projectId);
    
    res.status(200).json({
        success: true,
        data:{project}
    })
}
const update = async (req, res) => {
    const userId = req.user._id;
    const projectId = req.params.projectId;
    const updateData = req.body;
    
    const updatedProject = await updateProject(userId, projectId, updateData);

    res.status(200).json({
        success: true,
        data : { updatedProject }
    })
}
const removeProject = async (req, res) => {
    const userId = req.user._id;
    const projectId = req.params.projectId;

    await deleteProject(userId, projectId);

    res.status(200).json({
        success: true,
        message: "Project deleted successfully"
    })
}
const restore = async (req, res) => {
   const userId = req.user._id;
   const projectId = req.params.projectId;

   const restoredProject = await restoreProject(userId, projectId);

    res.status(200).json({
        success: true,
        message: "Project restored successfully",
        restoredProject
    });

}
module.exports= {create, getProjects, getProject, update, removeProject, restore}