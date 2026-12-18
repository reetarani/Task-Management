
import { useEffect, useState } from "react";
import {
  Bell,
  Mail,
  Monitor,
  Moon,
  Sun,
  ShieldCheck,
  Users,
  ListTodo,
  RefreshCw,
  Save,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  UserCircle,
  Settings as SettingsIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useTheme } from "../context/ThemeContext";

const defaultSettings = {
  notifications: {
    inApp: true,
    email: false,
    taskAssignments: true,
    taskUpdates: true,
    teamInvitations: true,
  },
  appearance: {
    theme: "system",
  },
};

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
        <Icon size={20} />
      </div>

      <div>
        <h2 className="font-semibold text-slate-800 dark:text-slate-100">
          {title}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
    </div>
  );
}

function SettingToggle({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-4 last:border-b-0 dark:border-slate-700">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <div className="mt-1 text-slate-500 dark:text-slate-400">
            <Icon size={18} />
          </div>
        )}

        <div>
          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
            {title}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-600"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

function ThemeOption({ value, selected, icon: Icon, title, description, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition ${
        selected
          ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600 dark:bg-blue-950/40"
          : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-500"
      }`}
      aria-pressed={selected}
    >
      <div
        className={`rounded-lg p-2 ${
          selected
            ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
        }`}
      >
        <Icon size={20} />
      </div>

      <div className="flex-1">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          {title}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>

      <span
        className={`mt-1 h-4 w-4 rounded-full border-2 ${
          selected
            ? "border-blue-600 bg-blue-600 ring-2 ring-blue-100 dark:ring-blue-900"
            : "border-slate-300 dark:border-slate-600"
        }`}
      />
    </button>
  );
}

export default function Settings() {
  const navigate = useNavigate();
  const { setTheme } = useTheme();

  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/settings");
        const saved = response.data.settings;

        const loadedSettings = {
          notifications: {
            ...defaultSettings.notifications,
            ...(saved?.notifications || {}),
          },
          appearance: {
            ...defaultSettings.appearance,
            ...(saved?.appearance || {}),
          },
        };

        setSettings(loadedSettings);
        setTheme(loadedSettings.appearance.theme);
      } catch (err) {
        console.error("Failed to load settings:", err);
        setError(
          err.response?.data?.message || "Unable to load your settings."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [setTheme]);

  const handleNotificationChange = (key, value) => {
    setSettings((previous) => ({
      ...previous,
      notifications: {
        ...previous.notifications,
        [key]: value,
      },
    }));

    setSuccess("");
    setError("");
  };

  const handleThemeChange = (value) => {
    setSettings((previous) => ({
      ...previous,
      appearance: {
        ...previous.appearance,
        theme: value,
      },
    }));

    // Apply the selected theme immediately.
    setTheme(value);
    setSuccess("");
    setError("");
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setSuccess("");
      setError("");

      const response = await api.patch("/settings", settings);

      const savedSettings = response.data.settings;

      setSettings({
        notifications: {
          ...defaultSettings.notifications,
          ...(savedSettings?.notifications || {}),
        },
        appearance: {
          ...defaultSettings.appearance,
          ...(savedSettings?.appearance || {}),
        },
      });

      setTheme(savedSettings?.appearance?.theme || settings.appearance.theme);

      setSuccess("Your settings have been saved successfully.");
    } catch (err) {
      console.error("Failed to save settings:", err);
      setError(
        err.response?.data?.message || "Unable to save your settings."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
          <LoaderCircle size={20} className="animate-spin" />
          Loading settings...
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-24">
      {/* Page heading */}
      <div>
        <div className="flex items-center gap-2">
          <SettingsIcon className="text-blue-600 dark:text-blue-400" size={25} />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Settings
          </h1>
        </div>

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Manage your TaskFlow preferences and account settings.
        </p>
      </div>

      {/* Feedback */}
      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Notifications */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
        <SectionHeading
          icon={Bell}
          title="Notifications"
          description="Choose which notifications you want to receive."
        />

        <SettingToggle
          icon={Bell}
          title="In-app notifications"
          description="Receive notifications inside your TaskFlow dashboard."
          checked={settings.notifications.inApp}
          onChange={(value) => handleNotificationChange("inApp", value)}
        />

        <SettingToggle
          icon={Mail}
          title="Email notifications"
          description="Receive notification emails in your registered email inbox."
          checked={settings.notifications.email}
          onChange={(value) => handleNotificationChange("email", value)}
        />

        <div className="my-4 border-t border-slate-100 dark:border-slate-700" />

        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Notification types
        </p>

        <SettingToggle
          icon={Users}
          title="Task assignments"
          description="When a task is assigned to you or reassigned."
          checked={settings.notifications.taskAssignments}
          onChange={(value) =>
            handleNotificationChange("taskAssignments", value)
          }
        />

        <SettingToggle
          icon={ListTodo}
          title="Task updates"
          description="When a task you are involved in is updated or completed."
          checked={settings.notifications.taskUpdates}
          onChange={(value) => handleNotificationChange("taskUpdates", value)}
        />

        <SettingToggle
          icon={Users}
          title="Team invitations"
          description="When someone invites you to join a team."
          checked={settings.notifications.teamInvitations}
          onChange={(value) =>
            handleNotificationChange("teamInvitations", value)
          }
        />
      </section>

      {/* Appearance */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
        <SectionHeading
          icon={Monitor}
          title="Appearance"
          description="Choose how TaskFlow should look on your device."
        />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <ThemeOption
            value="light"
            selected={settings.appearance.theme === "light"}
            icon={Sun}
            title="Light"
            description="Use the light appearance."
            onClick={() => handleThemeChange("light")}
          />

          <ThemeOption
            value="dark"
            selected={settings.appearance.theme === "dark"}
            icon={Moon}
            title="Dark"
            description="Use the dark appearance."
            onClick={() => handleThemeChange("dark")}
          />

          <ThemeOption
            value="system"
            selected={settings.appearance.theme === "system"}
            icon={Monitor}
            title="System"
            description="Follow your device preference."
            onClick={() => handleThemeChange("system")}
          />
        </div>

        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          Your selected appearance is applied immediately. Click Save Changes
          to keep it as your saved preference.
        </p>
      </section>

      {/* Account and security */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
        <SectionHeading
          icon={ShieldCheck}
          title="Account & Security"
          description="Manage your personal information and password."
        />

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <UserCircle
              size={22}
              className="mt-1 text-slate-500 dark:text-slate-400"
            />
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                Profile and password
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Update your name, email address, and account password.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Manage Profile
          </button>
        </div>
      </section>

      {/* Save button */}
      <div className="fixed bottom-0 left-0 right-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 lg:left-64">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
            Remember to save your preference changes.
          </p>

          <div className="ml-auto flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => window.location.reload()}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw size={16} />
              Reset
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
