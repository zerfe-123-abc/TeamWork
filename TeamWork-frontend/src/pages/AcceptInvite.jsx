import { useEffect, useState, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import apiClient from "../api/client";

const AcceptInvite = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const code = searchParams.get("code");

    const [status, setStatus] = useState("loading");
    const [message, setMessage] = useState("Verifing you invitation...");
  
    const hasRequested = useRef(false);

    useEffect(() => {
        const token = localStorage.getItem("token");

        const processInvitation = async () => {
            if (!code) {
                setStatus("error");
                setMessage("No invitation code found in the link.");
                return
            }

            if (!token) {
                localStorage.setItem("pendingInviteCode", code);
                navigate("/?message=Please login or register to accept your invitation");
                return;
            }
            if(hasRequested.current) return;
            hasRequested.current = true;
            try {
                await apiClient.post(`/teams/invitations/${encodeURIComponent(code)}/accept`);

               
                    setStatus("success");
                    setMessage("Invitation accepted! Taking you to your dashboard...");

                    setTimeout(() => navigate("/dashboard"), 2000);
                
            } catch (error) {
                
                    setStatus("error");
                    setMessage(
                        error.response?.data?.message ||
                        "Failed to accept invitation. The code may be invalid or expired."
                    );
                
            }
        }
        processInvitation();
        return
    }, [code, navigate])
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
            <div className="max-w-md w-full rounded-2xl bg-white p-8 shadow-xl text-center">
                {status === "loading" && (
                    <div className="flex flex-col items-center gap-4 text-gray-600">
                        <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
                        <p className="font-medium text-gray-700">{message}</p>
                    </div>
                )}
                {status === "success" && (
                    <div className="flex flex-col items-center gap-4">
                        <CheckCircle2 className="w-16 h-16 text-green-500" />
                        <h2 className="text-xl font-bold text-gray-900">Welcome to the Team!</h2>
                        <p className="font-medium text-green-600">{message}</p>
                    </div>
                )}
                {status === "error" && (
                    <div className="flex flex-col items-center gap-4">
                        <XCircle className="w-16 h-16 text-red-500" />
                        <h2 className="text-xl font-bold text-gray-900">Oops!</h2>
                        <p className="font-medium text-red-600">{message}</p>
                        <button
                            onClick={() => navigate("/dashboard")}
                            className="mt-4 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition"
                        >
                            Go to Dashboard
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}
export default AcceptInvite