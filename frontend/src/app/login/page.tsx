"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { useAuthStore } from "@/store/auth";
import { useToastStore } from "@/store/toast";

const DEMO_ACCOUNTS = [
  { label: "Demo Student", email: "student@systemforge.dev", role: "USER" },
  { label: "Demo Instructor", email: "instructor@systemforge.dev", role: "INSTRUCTOR" },
  { label: "Demo Admin", email: "admin@systemforge.dev", role: "ADMIN" },
  { label: "Demo Super Admin", email: "superadmin@systemforge.dev", role: "SUPER_ADMIN" },
];

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const pushToast = useToastStore((s) => s.push);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password, rememberMe);
      pushToast({
        title: `Welcome back, ${user.name || user.email}`,
        description: `Signed in with role ${user.role}`,
        variant: "success",
      });
      if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") {
        router.push("/admin");
      } else {
        router.push("/dashboard");
      }
    } catch (err) {
      pushToast({
        title: "Login failed",
        description: err instanceof Error ? err.message : "Invalid credentials",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("Password123!");
    setSubmitting(true);
    try {
      const user = await login(demoEmail, "Password123!", true);
      pushToast({
        title: `Signed in as ${user.role}`,
        description: demoEmail,
        variant: "success",
      });
      router.push(
        user.role === "ADMIN" || user.role === "SUPER_ADMIN"
          ? "/admin"
          : user.role === "INSTRUCTOR"
          ? "/instructor"
          : "/dashboard"
      );
    } catch (err) {
      pushToast({
        title: "Demo login failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2.5">
            <div className="flex justify-center">
              <BrandLogo compact />
            </div>
            <h1 className="text-2xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
              Sign in to SystemForge
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Access your architectures, incident sessions, and courses
            </p>
          </div>

          <Card className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="engineer@company.com"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 pl-9 pr-3 py-2 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 pl-9 pr-3 py-2 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Keep me signed in for 30 days
              </label>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            <div className="mt-5 border-t border-zinc-200 dark:border-zinc-800 pt-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Quick Demo Accounts
                </span>
                <Badge>1-Click</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((d) => (
                  <button
                    key={d.email}
                    type="button"
                    disabled={submitting}
                    onClick={() => quickDemoLogin(d.email)}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 px-2.5 py-2 text-left hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-white dark:hover:bg-zinc-800 transition cursor-pointer"
                  >
                    <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      {d.label}
                    </div>
                    <div className="text-[10px] font-mono text-blue-600 dark:text-blue-400">
                      {d.role}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-zinc-500 dark:text-zinc-400">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                Create one
              </Link>
            </p>
          </Card>
        </div>
      </main>
    </div>
  );
}
