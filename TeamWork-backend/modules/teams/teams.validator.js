const validateRole = (req, res, next) => {
    const role = req.body.role;

    if(!role){
        return res.status(400).json({
            success: false,
            message: "Role is required"
        })
    }

    if(role!== "ADMIN" && role!=="MEMBER"){
        return res.status(400).json({
            success: false,
            message: "Invalid role"
        })
    }

    next()

}
module.exports ={
    validateRole
}