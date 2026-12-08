
import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { Menu, LogOut, UserCircle } from "lucide-react";

import Sidebar from "./Sidebar";
import { useAuth } from "../../context/AuthContext";

function DashboardLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Handle logout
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
    <div className="min-h-screen bg-gray-100">

      {/* Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content */}
      <div className="min-h-screen lg:ml-64">

        {/* Top Navbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-white px-4 shadow-sm">

          <div className="flex items-center gap-4">

            <button
              onClick={() => setIsSidebarOpen(true)}
              className="rounded-lg p-2 hover:bg-gray-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={24} />
            </button>

            <h1 className="text-lg font-semibold text-gray-800">
              Task Management
            </h1>

          </div>

          {/* User Profile and Logout */}
          <div className="flex items-center gap-3">

            <div className="hidden items-center gap-2 sm:flex">
              <UserCircle size={28} className="text-gray-500" />

              <div>
                <p className="text-sm font-semibold text-gray-800">
                  {user?.name || user?.email || "My Account"}
                </p>

                <p className="text-xs capitalize text-gray-500">
                  {user?.role || "User"}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              disabled={logoutLoading}
              className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut size={18} />
              <span>
                {logoutLoading ? "Logging out..." : "Logout"}
              </span>
            </button>

          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 md:p-6">
          <Outlet />
        </main>

      </div>
    </div>
  );
}

export default DashboardLayout;
