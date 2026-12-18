
import { useEffect, useState } from "react";
import {
  UserCircle,
  Mail,
  ShieldCheck,
  LockKeyhole,
  Save,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";

// Reusable feedback message component
function FeedbackMessage({ message }) {
  if (!message.text) return null;

  const isSuccess = message.type === "success";
  const Icon = isSuccess ? CheckCircle2 : AlertCircle;

  return (
    <div
      role={isSuccess ? "status" : "alert"}
      className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
        isSuccess
          ? "border-green-200 bg-green-50 text-green-700"
          : "border-red-200 bg-red-50 text-red-700"
      }`}
    >
      <Icon size={18} className="shrink-0" />
      <span>{message.text}</span>
    </div>
  );
}

// Reusable password field component
function PasswordField({
  label,
  name,
  value,
  visible,
  onToggle,
  onChange,
  placeholder
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete="new-password"
          required
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        <button
          type="button"
          onClick={onToggle}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  );
}

function Profile() {
  const { user, setUser } = useAuth();

  // Profile form state
  const [profileData, setProfileData] = useState({
    name: "",
    email: ""
  });

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState({
    type: "",
    text: ""
  });

  // Password form state
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState({
    type: "",
    text: ""
  });

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Sync profile form with logged-in user
  useEffect(() => {
    setProfileData({
      name: user?.name || "",
      email: user?.email || ""
    });
  }, [user]);

  // Profile input handler
  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setProfileData((previous) => ({
      ...previous,
      [name]: value
    }));

    setProfileMessage({
      type: "",
      text: ""
    });
  };

  // Password input handler
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;

    setPasswordData((previous) => ({
      ...previous,
      [name]: value
    }));

    setPasswordMessage({
      type: "",
      text: ""
    });
  };

  // Update profile
  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    setProfileMessage({
      type: "",
      text: ""
    });

    const cleanName = profileData.name.trim();
    const cleanEmail = profileData.email.trim().toLowerCase();

    if (!cleanName || !cleanEmail) {
      setProfileMessage({
        type: "error",
        text: "Name and email are required."
      });
      return;
    }

    if (cleanName.length > 100) {
      setProfileMessage({
        type: "error",
        text: "Name cannot exceed 100 characters."
      });
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      setProfileMessage({
        type: "error",
        text: "Please enter a valid email address."
      });
      return;
    }

    try {
      setProfileLoading(true);

      const response = await api.patch("/auth/me", {
        name: cleanName,
        email: cleanEmail
      });

      setUser(response.data.user);

      setProfileMessage({
        type: "success",
        text: response.data.message || "Profile updated successfully."
      });

    } catch (error) {
      setProfileMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Unable to update your profile. Please try again."
      });
    } finally {
      setProfileLoading(false);
    }
  };

  // Change password
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    setPasswordMessage({
      type: "",
      text: ""
    });

    const {
      currentPassword,
      newPassword,
      confirmPassword
    } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordMessage({
        type: "error",
        text: "Please fill in all password fields."
      });
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 72) {
      setPasswordMessage({
        type: "error",
        text: "New password must be between 8 and 72 characters."
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage({
        type: "error",
        text: "New password and confirmation do not match."
      });
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordMessage({
        type: "error",
        text: "New password must be different from current password."
      });
      return;
    }

    try {
      setPasswordLoading(true);

      const response = await api.patch("/auth/change-password", {
        currentPassword,
        newPassword
      });

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });

      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);

      setPasswordMessage({
        type: "success",
        text: response.data.message || "Password changed successfully."
      });

    } catch (error) {
      setPasswordMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Unable to change password. Please try again."
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  // Get user initial
  const getInitial = () => {
    return (user?.name || user?.email || "U")
      .charAt(0)
      .toUpperCase();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your personal information and account security.
        </p>
      </div>

      {/* Profile Overview */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="h-24 bg-gradient-to-r from-slate-800 to-blue-700" />

        <div className="px-5 pb-6 md:px-7">
          <div className="-mt-11 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

            <div className="flex items-end gap-4">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-blue-100 text-3xl font-bold text-blue-700 shadow-sm">
                {getInitial()}
              </div>

              <div className="pb-1">
                <h2 className="text-xl font-bold text-slate-800">
                  {user?.name || "My Account"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {user?.email}
                </p>
              </div>
            </div>

            <span className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold capitalize text-blue-700">
              <ShieldCheck size={15} />
              {user?.role || "User"}
            </span>

          </div>
        </div>
      </section>

      {/* Personal Information */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <UserCircle size={23} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              Personal Information
            </h2>
            <p className="text-sm text-slate-500">
              Update your name and email address.
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-5">

          <FeedbackMessage message={profileMessage} />

          <div>
            <label
              htmlFor="name"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Full Name
            </label>

            <div className="relative">
              <UserCircle
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="name"
                name="name"
                type="text"
                value={profileData.name}
                onChange={handleProfileChange}
                maxLength={100}
                required
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Email Address
            </label>

            <div className="relative">
              <Mail
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="email"
                name="email"
                type="email"
                value={profileData.email}
                onChange={handleProfileChange}
                required
                placeholder="Enter your email address"
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-5">
            <button
              type="submit"
              disabled={profileLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {profileLoading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Save Changes
                </>
              )}
            </button>
          </div>

        </form>
      </section>

      {/* Change Password */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <LockKeyhole size={22} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              Change Password
            </h2>
            <p className="text-sm text-slate-500">
              Keep your TaskFlow account secure.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-5">

          <FeedbackMessage message={passwordMessage} />

          <PasswordField
            label="Current Password"
            name="currentPassword"
            value={passwordData.currentPassword}
            visible={showCurrentPassword}
            onToggle={() => setShowCurrentPassword((previous) => !previous)}
            onChange={handlePasswordChange}
            placeholder="Enter current password"
          />

          <PasswordField
            label="New Password"
            name="newPassword"
            value={passwordData.newPassword}
            visible={showNewPassword}
            onToggle={() => setShowNewPassword((previous) => !previous)}
            onChange={handlePasswordChange}
            placeholder="Enter new password"
          />

          <p className="-mt-3 text-xs text-slate-400">
            Password must contain between 8 and 72 characters.
          </p>

          <PasswordField
            label="Confirm New Password"
            name="confirmPassword"
            value={passwordData.confirmPassword}
            visible={showConfirmPassword}
            onToggle={() => setShowConfirmPassword((previous) => !previous)}
            onChange={handlePasswordChange}
            placeholder="Confirm new password"
          />

          <div className="flex justify-end border-t border-slate-100 pt-5">
            <button
              type="submit"
              disabled={passwordLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {passwordLoading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <LockKeyhole size={18} />
                  Update Password
                </>
              )}
            </button>
          </div>

        </form>
      </section>

    </div>
  );
}

export default Profile;
