import { useState, useEffect, useContext,createContext } from "react";
import apiClient from "../api/client";

const AuthContext = createContext();

export const AuthProvider = ({children}) => {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchCurrentUser = async () =>{
           const token = localStorage.getItem('token');

           if(!token){
            setIsLoading(false);
            return;
           }

           try{
            const res = await apiClient.get("/auth/me");
            setUser(res.data.user || res.data);
           }catch(error){
            console.log("failed to verify user token", error);
            localStorage.removeItem('token')
           }finally{
            setIsLoading(false)
           }
        }
        fetchCurrentUser();
    }, []);

   
    return (
    <AuthContext.Provider value={{user, setUser, isLoading}}>
        {children}
    </AuthContext.Provider>
    )
    
}

export const useAuth = () => useContext(AuthContext);