
import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";

import Header from "./Header";
import Sidebar from "./Sidebar";
import { useAuth } from "../../context/AuthContext";

function DashboardLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      setLogoutLoading(true);
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
      alert("Unable to logout. Please try again.");
    } finally {
      setLogoutLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gray-100">

      {/* Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content */}
      <div className="min-h-screen w-full lg:ml-64 lg:w-[calc(100%-16rem)]">

        {/* Header */}
        <Header
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onLogout={handleLogout}
          logoutLoading={logoutLoading}
        />

        {/* Page Content */}
        <main className="min-h-[calc(100vh-76px)] p-4 pb-10 md:p-6 md:pb-10">
          <Outlet />
        </main>

      </div>
    </div>
  );
}

export default DashboardLayout;
