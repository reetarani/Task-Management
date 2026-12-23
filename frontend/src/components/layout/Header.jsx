
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Menu,
  LogOut,
  Bell,
  CheckCheck,
  X
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import {
  getNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead
} from "../../services/notificationService";

function Header({ onOpenSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [logoutLoading, setLogoutLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const [notificationResponse, countResponse] = await Promise.all([
        getNotifications(),
        getUnreadCount()
      ]);

      const result = notificationResponse.data;

      const notificationList =
        result.notifications ||
        (Array.isArray(result.data) ? result.data : []);

      setNotifications(notificationList);

      const unreadFromList = notificationList.filter(
        (item) => !item.isRead
      ).length;

      setUnreadCount(
        countResponse.data.unreadCount ?? unreadFromList
      );
    } catch (error) {
      console.error("Notification fetch failed:", error);
    }
  };

  // Load notifications and refresh every 30 seconds
  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 30000);

    return () => clearInterval(interval);
  }, []);

  // Mark one notification as read
  const handleMarkAsRead = async (notification) => {
    if (notification.isRead) return;

    try {
      await markNotificationAsRead(notification._id);

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === notification._id
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      console.error("Mark as read failed:", error);
    }
  };

  // Mark all notifications as read
  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead();

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, isRead: true }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Mark all as read failed:", error);
    }
  };

  // Logout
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

  // Get user initial
  const getInitial = () => {
    const name = user?.name || user?.email || "User";
    return name.charAt(0).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm md:px-7">

      {/* Left Section */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu size={22} />
        </button>

        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-800">
            TaskFlow
          </h1>

          <p className="hidden text-xs text-slate-500 sm:block">
            Workspace / Manage your work
          </p>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-3 md:gap-5">

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => {
              const nextState = !isNotificationOpen;
              setIsNotificationOpen(nextState);

              if (nextState) {
                fetchNotifications();
              }
            }}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100"
            aria-label="Notifications"
            aria-expanded={isNotificationOpen}
          >
            <Bell size={21} />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-[20px] min-w-[20px] items-center justify-center rounded-full border-2 border-white bg-red-600 px-1 text-[10px] font-bold leading-none text-white shadow-sm">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown */}
          {isNotificationOpen && (
            <div className="absolute right-0 z-50 mt-3 w-[320px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-[380px]">

              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
                <div>
                  <h3 className="font-semibold text-slate-800">
                    Notifications
                  </h3>

                  <p className="text-xs text-slate-500">
                    {unreadCount} unread notifications
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllAsRead}
                      className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800"
                    >
                      <CheckCheck size={15} />
                      Mark all read
                    </button>
                  )}

                  <button
                    onClick={() => setIsNotificationOpen(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                    aria-label="Close notifications"
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>

              <div className="max-h-[380px] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-4 py-12 text-center">
                    <Bell
                      size={30}
                      className="mx-auto mb-3 text-slate-300"
                    />

                    <p className="text-sm font-medium text-slate-600">
                      You're all caught up!
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      No notifications yet.
                    </p>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <button
                      key={notification._id}
                      onClick={() => handleMarkAsRead(notification)}
                      className={`block w-full border-b border-slate-100 px-4 py-4 text-left transition hover:bg-slate-50 ${
                        !notification.isRead ? "bg-blue-50/60" : ""
                      }`}
                    >
                      <div className="flex gap-3">
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            notification.isRead
                              ? "bg-slate-300"
                              : "bg-blue-600"
                          }`}
                        />

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-800">
                            {notification.title}
                          </p>

                          <p className="mt-1 text-sm text-slate-600">
                            {notification.message}
                          </p>

                          <p className="mt-2 text-xs text-slate-400">
                            {notification.createdAt
                              ? new Date(
                                  notification.createdAt
                                ).toLocaleString()
                              : ""}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <button
          type="button"
          onClick={() => {
            setIsNotificationOpen(false);
            navigate("/profile");
          }}
          title="View my profile"
          aria-label="Go to my profile"
          className="flex items-center gap-2 rounded-xl p-1.5 text-left transition hover:bg-slate-100 sm:gap-3 sm:border-l sm:border-slate-200 sm:pl-4"
        >
          {/* Profile Picture */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-blue-100 text-sm font-bold text-blue-700">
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

          <div className="hidden min-w-0 sm:block">
            <p className="max-w-36 truncate text-sm font-semibold text-slate-800">
              {user?.name || user?.email || "My Account"}
            </p>

            <p className="text-xs capitalize text-slate-500">
              {user?.role || "User"}
            </p>
          </div>
        </button>

        {/* Logout */}
        <button
          onClick={handleLogout}
          disabled={logoutLoading}
          title="Logout"
          aria-label="Logout"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
        >
          <LogOut size={19} />
        </button>

      </div>
    </header>
  );
}

export default Header;
