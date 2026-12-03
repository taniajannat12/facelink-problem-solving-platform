
"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      // Step 1: Authenticate user with Better Auth
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe: remember,
      });

      if (result.error) {
        setError(result.error.message || "Invalid email or password.");
        return;
      }

      // Step 2: Verify administrator permission on server
      const response = await fetch("/api/admin/check", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      // Step 3: Reject non-admin users
      if (!response.ok || !data.success) {
        await authClient.signOut();

        setError(
          data.message ||
            "Access denied. Only administrators can login here."
        );

        return;
      }

      // Step 4: Redirect verified administrator
      router.replace("/admin");
      router.refresh();
    } catch (error) {
      console.error("Admin Login Error:", error);

      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f8faff] px-4 py-10 sm:px-6">
      <div className="absolute -left-32 top-10 h-80 w-80 rounded-full bg-indigo-200/40 blur-3xl" />

      <div className="absolute -right-32 bottom-10 h-96 w-96 rounded-full bg-cyan-200/30 blur-3xl" />

      <div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-100/30 blur-3xl" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[32px] border border-slate-200 bg-white shadow-2xl shadow-indigo-100/60 md:grid-cols-2">
        {/* Left Side */}
        <div className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 p-10 text-white md:flex md:flex-col md:justify-between">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />

          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full border border-white/10" />

          <div className="relative z-10">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-2xl font-bold tracking-tight transition hover:opacity-80"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sm font-bold text-indigo-600">
                F
              </span>

              FaceLink
            </Link>

            <div className="mt-20">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-indigo-100">
                Administrator Portal
              </p>

              <h2 className="mt-4 text-4xl font-bold leading-tight">
                Manage your
                <br />
                platform with
                <br />
                <span className="text-cyan-200">confidence.</span>
              </h2>

              <p className="mt-6 max-w-md text-sm leading-7 text-indigo-100">
                Monitor users, manage problems, review reports and keep the
                FaceLink community running smoothly.
              </p>
            </div>
          </div>

          <div className="relative z-10">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-100">
                  Admin Control Center
                </span>

                <span className="flex items-center gap-2 text-[10px] text-emerald-200">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-300" />
                  Secure Access
                </span>
              </div>

              <div className="mt-5 flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold">FaceLink</p>

                  <p className="mt-1 text-xs text-indigo-100">
                    Administrator Dashboard
                  </p>
                </div>

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-2xl">
                  A
                </div>
              </div>
            </div>

            <p className="mt-4 text-[11px] text-indigo-100/70">
              Monitor • Manage • Control
            </p>
          </div>
        </div>

        {/* Right Side */}
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
          <div className="mb-8">
            <Link
              href="/"
              className="mb-8 inline-flex items-center gap-2 md:hidden"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-sm font-bold text-white">
                F
              </span>

              <span className="text-xl font-bold text-slate-900">
                FaceLink
              </span>
            </Link>

            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">
              Admin Portal
            </p>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Administrator Login
            </h1>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Sign in with your administrator account to continue.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Admin Email Address
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 outline-none transition duration-300 placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-50"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Password
              </label>

              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 outline-none transition duration-300 placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-50"
              />
            </div>

            <div className="flex items-center gap-3">
              <input
                id="remember"
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />

              <label
                htmlFor="remember"
                className="cursor-pointer text-sm text-slate-500"
              >
                Remember me
              </label>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 py-3.5 font-semibold text-white shadow-lg shadow-indigo-200 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="relative z-10">
                {loading ? "Verifying Admin..." : "Login as Administrator"}
              </span>

              {!loading && (
                <span className="absolute inset-0 -translate-x-full bg-white/10 transition duration-500 group-hover:translate-x-full" />
              )}
            </button>
          </form>

          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-100" />

            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Restricted Access
            </span>

            <div className="h-px flex-1 bg-slate-100" />
          </div>

          <p className="text-center text-sm text-slate-500">
            Not an administrator?{" "}
            <Link
              href="/login"
              className="font-semibold text-indigo-600 transition hover:text-violet-600"
            >
              User Login
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
