import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import PageLoader from "../components/ui/PageLoader";

const PublicRoutes = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <PageLoader message="Loading..." />;
  }

  if (isAuthenticated) {
    const pendingCode = localStorage.getItem("pendingInviteCode");
    if (pendingCode) {
      return <Navigate to={`/join?code=${encodeURIComponent(pendingCode)}`} replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default PublicRoutes;
