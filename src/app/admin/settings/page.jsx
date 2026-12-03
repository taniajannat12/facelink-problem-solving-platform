
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminSidebar from "../AdminSidebar";
import {
  User,
  Bell,
  ShieldCheck,
  Globe,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";

const API = "/api/admin/settings";

const defaultSettings = {
  profile: {
    name: "Admin User",
    email: "admin@facelink.com",
    role: "Super Admin",
  },
  notifications: {
    newUsers: true,
    newProblems: true,
    reports: false,
  },
  security: {
    twoFactor: false,
    loginAlerts: true,
  },
  platform: {
    siteName: "FaceLink",
    maintenanceMode: false,
    allowRegistration: true,
    allowLogin: true,
  },
};

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load settings.");
      }

      setSettings({
        profile: {
          ...defaultSettings.profile,
          ...data.settings?.profile,
        },
        notifications: {
          ...defaultSettings.notifications,
          ...data.settings?.notifications,
        },
        security: {
          ...defaultSettings.security,
          ...data.settings?.security,
        },
        platform: {
          ...defaultSettings.platform,
          ...data.settings?.platform,
        },
      });
    } catch (err) {
      setError(err.message || "Could not load settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const updateSetting = (section, field, value) => {
    setSettings((previous) => ({
      ...previous,
      [section]: {
        ...previous[section],
        [field]: value,
      },
    }));

    setMessage("");
    setError("");
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage("");
      setError("");

      const response = await fetch(API, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          notifications: settings.notifications,
          security: settings.security,
          platform: settings.platform,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to save settings.");
      }

      setSettings((previous) => ({
        ...previous,
        ...data.settings,
      }));

      setMessage("Settings saved successfully.");
    } catch (err) {
      setError(err.message || "Could not save settings.");
    } finally {
      setSaving(false);
    }
  };

  const Toggle = ({ checked, onChange }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? "bg-blue-600" : "bg-gray-300"
      }`}
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );

  const SettingRow = ({ title, description, checked, onChange }) => (
    <div className="flex items-center justify-between gap-4 border-b border-gray-100 py-5 last:border-b-0">
      <div>
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <AdminSidebar />
        <main className="flex flex-1 items-center justify-center">
          <div className="flex items-center gap-3 text-gray-600">
            <RefreshCw className="h-5 w-5 animate-spin" />
            Loading settings...
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <AdminSidebar />

      <main className="min-w-0 flex-1 p-5 md:p-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link
                href="/admin"
                className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
              >
                <ArrowLeft size={16} />
                Back to Dashboard
              </Link>

              <h1 className="text-2xl font-bold text-gray-900">
                Admin Settings
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Manage your FaceLink platform from one place.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchSettings}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {message && (
            <div className="mb-6 flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              <CheckCircle2 size={18} />
              {message}
            </div>
          )}

          {error && (
            <div className="mb-6 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          <div className="space-y-6">
            {/* Profile */}
            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-lg bg-blue-100 p-3 text-blue-600">
                  <User size={21} />
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900">Profile Information</h2>
                  <p className="text-sm text-gray-500">Your administrator account.</p>
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {[
                  ["Full Name", settings.profile.name],
                  ["Email Address", settings.profile.email],
                  ["Account Role", settings.profile.role],
                ].map(([label, value]) => (
                  <div key={label}>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      {label}
                    </label>
                    <input
                      value={value}
                      readOnly
                      className="w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600 outline-none"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Notifications */}
            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="mb-2 flex items-center gap-3">
                <div className="rounded-lg bg-purple-100 p-3 text-purple-600">
                  <Bell size={21} />
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900">Notification Preferences</h2>
                  <p className="text-sm text-gray-500">Manage notification preferences.</p>
                </div>
              </div>

              <SettingRow
                title="New User Notifications"
                description="Receive notifications when a new user registers."
                checked={settings.notifications.newUsers}
                onChange={(v) => updateSetting("notifications", "newUsers", v)}
              />

              <SettingRow
                title="New Problem Notifications"
                description="Receive notifications when a new problem is submitted."
                checked={settings.notifications.newProblems}
                onChange={(v) => updateSetting("notifications", "newProblems", v)}
              />

              <SettingRow
                title="Report Notifications"
                description="Receive notifications about platform reports."
                checked={settings.notifications.reports}
                onChange={(v) => updateSetting("notifications", "reports", v)}
              />
            </section>

            {/* Security */}
            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="mb-2 flex items-center gap-3">
                <div className="rounded-lg bg-green-100 p-3 text-green-600">
                  <ShieldCheck size={21} />
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900">Security Settings</h2>
                  <p className="text-sm text-gray-500">Manage account security preferences.</p>
                </div>
              </div>

              <SettingRow
                title="Two-Factor Authentication"
                description="Enable an additional security verification step."
                checked={settings.security.twoFactor}
                onChange={(v) => updateSetting("security", "twoFactor", v)}
              />

              <SettingRow
                title="Login Alerts"
                description="Enable alerts for account login activities."
                checked={settings.security.loginAlerts}
                onChange={(v) => updateSetting("security", "loginAlerts", v)}
              />
            </section>

            {/* Platform */}
            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="mb-2 flex items-center gap-3">
                <div className="rounded-lg bg-orange-100 p-3 text-orange-600">
                  <Globe size={21} />
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900">Platform Control</h2>
                  <p className="text-sm text-gray-500">
                    Control registration, login and platform availability.
                  </p>
                </div>
              </div>

              <div className="border-b border-gray-100 py-5">
                <label className="mb-2 block text-sm font-semibold text-gray-800">
                  Platform Name
                </label>
                <input
                  type="text"
                  value={settings.platform.siteName}
                  onChange={(e) => updateSetting("platform", "siteName", e.target.value)}
                  placeholder="Enter platform name"
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm text-gray-800 outline-none focus:border-blue-500"
                />
              </div>

              <SettingRow
                title="Maintenance Mode"
                description="Block normal user access while maintenance is active. Admin access remains available."
                checked={settings.platform.maintenanceMode}
                onChange={(v) => updateSetting("platform", "maintenanceMode", v)}
              />

              <SettingRow
                title="Allow New Registrations"
                description="OFF prevents new users from creating accounts."
                checked={settings.platform.allowRegistration}
                onChange={(v) => updateSetting("platform", "allowRegistration", v)}
              />

              <SettingRow
                title="Allow User Login"
                description="OFF prevents normal users from logging in. Admin login remains available."
                checked={settings.platform.allowLogin}
                onChange={(v) => updateSetting("platform", "allowLogin", v)}
              />

              <div className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
                Admin login is kept available so you can always manage the platform.
              </div>
            </section>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
