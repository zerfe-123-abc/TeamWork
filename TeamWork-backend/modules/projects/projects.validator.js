const validateProject = (req, res, next) => {
    const { name, teamId, dueDate} = req.body;

if(!name || name.trim() === '' || !teamId || !dueDate){
   return res.status(400).json({
    success: false,
    message: "Name ,Team and DueDate are required"
   })
}


next()
    
}
const validateProjectUpdate = (req, res, next) => {
    const {name, description, status, dueDate} = req.body;
    const allowedFields = ["name", "description", "status", "dueDate"];

    if(name === undefined && description === undefined && status === undefined && dueDate === undefined){
        return res.status(400).json({
            success: false,
            message: "At least one field must be provided to update"
        })
    }
    const validField = Object.keys(req.body).every(key => allowedFields.includes(key));
    if(!validField){
        return res.status(400).json({
            success: false,
            message: "Invalid field"
        })
    }
    if(name !== undefined){
        if( typeof name !== "string" || name.trim() === "" ){
            return res.status(400).json({
            success: false,
            message: "Invalid name"
        })
        }
    }
    if(status !== undefined){
        const validStatus = ["PLANNING", "ACTIVE", "COMPLETED"];
        const valid = validStatus.includes(req.body.status);

        if(typeof status !== "string" || status.trim() === ""  || !valid){
            return res.status(400).json({
            success: false,
            message: "Invalid status"
        })
        }
    }
    if(dueDate !== undefined){
        if(dueDate === ""){
            return res.status(400).json({
            success: false,
            message: "Invalid Date"
        })
        }
    }
    next()

}
module.exports = { validateProject, validateProjectUpdate }