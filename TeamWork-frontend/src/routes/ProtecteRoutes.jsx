import { Navigate, Outlet } from "react-router-dom";

const ProtectedRoutes = () => {
    const token = localStorage.getItem('token');
    if (!token) {
        return <Navigate to="/" replace />
    }

    try{
        const payloadBase64 = token.split('.')[1];

        const decodedJson= atob(payloadBase64);
        const decodedToken = JSON.parse(decodedJson);

        const currentTime = Math.floor(Date.now()/ 1000);
        if (decodedToken.exp < currentTime) {
            localStorage.removeItem('token');
            return <Navigate to='/' replace/>
        }

    }catch(error){
        localStorage.removeItem('token');
        return <Navigate to="/" replace />;
    }
    return <Outlet />
}
export default ProtectedRoutes;