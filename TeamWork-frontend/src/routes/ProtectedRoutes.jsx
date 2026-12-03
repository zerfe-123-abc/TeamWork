import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import PageLoader from "../components/ui/PageLoader";

const ProtectedRoutes = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <PageLoader message="Checking authentication..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoutes;
