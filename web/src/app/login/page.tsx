"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Boxes, Info, Lock, LogIn, User } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid username or password.");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="glass-card w-full max-w-md p-8 shadow-glow">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-xl shadow-blue-600/35">
            <Boxes className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-50">Digital Inventory &amp; POS</h1>
          <p className="mt-1 text-xs text-slate-400">
            Sign in to manage stock, billing, customers &amp; analytics
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/35 bg-red-500/15 px-3.5 py-2.5 text-xs font-medium text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Username
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-navy pl-10"
                placeholder="Enter admin username"
                required
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-navy pl-10"
                placeholder="Enter password"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary-glow w-full py-3"
          >
            <LogIn className="h-4 w-4" />
            <span>{loading ? "Signing In..." : "Sign In to Dashboard"}</span>
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-blue-500/20 bg-blue-500/10 p-3.5 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-cyan-300">
            <Info className="h-3.5 w-3.5" />
            Default Local Dev Credentials
          </p>
          <p className="mt-1 text-slate-300">
            Username: <code className="rounded bg-navy-950 px-1.5 py-0.5 text-white">admin</code>
            <span className="mx-2 text-slate-500">|</span>
            Password:{" "}
            <code className="rounded bg-navy-950 px-1.5 py-0.5 text-white">admin123</code>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            You can change your password anytime from <strong>Settings</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
