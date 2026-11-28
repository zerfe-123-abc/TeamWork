const RoleGuard = ({userRole, allowedRole=[], children}) => {
    if(allowedRole.includes(userRole)){
        return children
    }
    return null;
}

export default RoleGuard;