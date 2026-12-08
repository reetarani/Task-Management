import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute() {
    const { user, loading } = useAuth();

    // Wait until authentication check completes
    if (loading) {
        return <p>Checking authentication...</p>;
    }

    // Redirect unauthenticated users
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // Allow authenticated users
    return <Outlet />;
}

export default ProtectedRoute;