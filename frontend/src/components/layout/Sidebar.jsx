
import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  ListTodo,
  Clock,
  Settings,
  Trash2,
  X,
  Users,
  UserCircle
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const menuItems = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard
  },
  {
    name: "All Tasks",
    path: "/tasks",
    icon: ListTodo
  },
  {
    name: "Trash",
    path: "/trash",
    icon: Trash2
  },
  {
    name: "Pending",
    path: "/tasks/pending",
    icon: Clock
  },
  {
    name: "Task Board",
    path: "/kanban",
    icon: LayoutDashboard
  },
  {
    name: "Teams",
    path: "/teams",
    icon: Users
  },
  {
    name: "My Profile",
    path: "/profile",
    icon: UserCircle
  },
  {
    name: "Settings",
    path: "/settings",
    icon: Settings
  }
];

function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();

  const getInitial = () => {
    const name = user?.name || user?.email || "User";
    return name.charAt(0).toUpperCase();
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col overflow-y-auto bg-slate-900 text-white
        transform transition-transform duration-300
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      >
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-700 px-6">
          <h2 className="text-xl font-bold">
            Task<span className="text-blue-400">Flow</span>
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={22} />
          </button>
        </div>

        {/* User Profile */}
        <div className="border-b border-slate-700 px-5 py-5">
          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-600 bg-blue-600 text-sm font-bold text-white">
              {user?.profilePicture ? (
                <img
                  src={user.profilePicture}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitial()
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {user?.name || user?.email || "My Account"}
              </p>

              <p className="mt-0.5 text-xs capitalize text-slate-400">
                {user?.role || "User"}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2 p-4">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === "/dashboard"}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition
                  ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`
                }
              >
                <Icon size={20} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

      </aside>
    </>
  );
}

export default Sidebar;
