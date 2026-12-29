"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound, Mail } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Button, Card } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { useToastStore } from "@/store/toast";

export default function ForgotPasswordPage() {
  const pushToast = useToastStore((s) => s.push);
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"request" | "reset">("request");
  const [busy, setBusy] = useState(false);

  const requestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch<{ sent: boolean; dev_reset_token?: string }>(
        "/auth/forgot-password",
        { method: "POST", body: JSON.stringify({ email }) }
      );
      if (res.dev_reset_token) {
        setToken(res.dev_reset_token);
      }
      setStep("reset");
      pushToast({
        title: "Reset token issued",
        description: res.dev_reset_token
          ? "Development mode auto-filled your reset token."
          : "Check your email inbox for the reset token.",
        variant: "info",
      });
    } catch (err) {
      pushToast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed",
        variant: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, new_password: newPassword }),
      });
      pushToast({
        title: "Password updated",
        description: "You can now log in with your new password.",
        variant: "success",
      });
    } catch (err) {
      pushToast({
        title: "Reset failed",
        description: err instanceof Error ? err.message : "Invalid token",
        variant: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-6 space-y-4">
          <div className="flex items-center gap-2 text-zinc-950 dark:text-white font-semibold text-lg">
            <KeyRound className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            Reset Password
          </div>

          {step === "request" ? (
            <form onSubmit={requestReset} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Account Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 pl-9 pr-3 py-2 text-sm text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Issuing token..." : "Send Reset Token"}
              </Button>
            </form>
          ) : (
            <form onSubmit={submitReset} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Reset Token
                </label>
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Updating..." : "Update Password"}
              </Button>
            </form>
          )}

          <div className="text-center text-xs text-zinc-500">
            <Link href="/login" className="text-blue-600 dark:text-blue-400 hover:underline">
              Back to Sign In
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
