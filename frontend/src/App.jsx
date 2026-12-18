
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./routes/ProtectedRoute";
import DashboardLayout from "./components/layout/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import Trash from "./pages/Trash";
import KanbanBoard from "./pages/KanbanBoard";
import Teams from "./pages/Teams";
import TeamDetails from "./pages/TeamDetails";
import PendingInvitations from "./pages/PendingInvitations";
import TeamTrash from "./pages/TeamTrash";
import TeamTaskBoard from "./pages/TeamTaskBoard";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import TeamDashboard from "./pages/TeamDashboard";
import ActivityHistory from "./pages/ActivityHistory";
import Profile from "./pages/Profile";
import SettingsPage from "./pages/Settings";
function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />

                {/* Public routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password/:token" element={<ResetPassword />} />

                {/* Protected routes */}
                <Route element={<ProtectedRoute />}>
                    <Route element={<DashboardLayout />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/tasks" element={<Tasks />} />
                        <Route path="/tasks/pending" element={<PendingInvitations />} />
                        <Route path="/trash" element={<Trash />} />
                        <Route path="/kanban" element={<KanbanBoard />} />
                        <Route path="/teams" element={<Teams />} />
                        <Route path="/teams/:id" element={<TeamDetails />} />
                        <Route path="/teams/:id/trash" element={<TeamTrash />} />
                        <Route path="/teams/:id/board" element={<TeamTaskBoard />} />
                        <Route path="/teams/:id/dashboard" element={<TeamDashboard />} />
                        <Route path="/activity-history" element={<ActivityHistory />} />
                        <Route path="/profile" element={<Profile />} />
                        <Route path="/settings" element={<SettingsPage />} />
                    </Route>
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
