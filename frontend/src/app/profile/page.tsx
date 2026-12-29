"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCircle2, Settings, User } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { useToastStore } from "@/store/toast";

interface ProfilePayload {
  id: string;
  email: string;
  name?: string;
  role: string;
  emailVerified: boolean;
  profile?: {
    username: string;
    title?: string;
    company?: string;
    bio?: string;
    experienceLevel: string;
    skills: string[];
    learningGoals: string[];
    isPublic: boolean;
    dailyGoalMinutes: number;
    weeklyGoalProblems: number;
  };
}

const inputCls =
  "w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none";

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => apiFetch<ProfilePayload>("/profile/me"),
    enabled: Boolean(user),
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ["my-notifications"],
    queryFn: () =>
      apiFetch<{ id: string; title: string; message: string; read: boolean }[]>(
        "/profile/notifications"
      ),
    enabled: Boolean(user),
  });

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [bio, setBio] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("INTERMEDIATE");
  const [skillsStr, setSkillsStr] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [dailyGoal, setDailyGoal] = useState(30);

  useEffect(() => {
    if (!data) return;
    setName(data.name || "");
    setUsername(data.profile?.username || "");
    setTitle(data.profile?.title || "");
    setCompany(data.profile?.company || "");
    setBio(data.profile?.bio || "");
    setExperienceLevel(data.profile?.experienceLevel || "INTERMEDIATE");
    setSkillsStr((data.profile?.skills || []).join(", "));
    setIsPublic(data.profile?.isPublic ?? true);
    setDailyGoal(data.profile?.dailyGoalMinutes || 30);
  }, [data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/profile/me", {
        method: "PATCH",
        body: JSON.stringify({
          name,
          username,
          title,
          company,
          bio,
          experienceLevel,
          skills: skillsStr
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          isPublic,
          dailyGoalMinutes: dailyGoal,
        }),
      });
      pushToast({ title: "Profile settings updated", variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["my-profile"] });
    } catch (err) {
      pushToast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 text-center space-y-3">
            <h1 className="text-lg font-semibold text-zinc-950 dark:text-white">
              Profile &amp; Account Settings
            </h1>
            <Link href="/login">
              <Button>Sign In</Button>
            </Link>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
            <h1 className="text-lg font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
              <Settings className="h-4 w-4 text-zinc-500" />
              Account &amp; Profile Settings
            </h1>
            {username && (
              <Link
                href={`/u/${username}`}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Public Profile →
              </Link>
            )}
          </div>

          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-zinc-500 block mb-1">Full Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-zinc-500 block mb-1">Username</label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className="text-zinc-500 block mb-1">Role / Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-zinc-500 block mb-1">Company</label>
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-zinc-500 block mb-1">Experience Level</label>
                <select
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  className={inputCls}
                >
                  <option value="BEGINNER">BEGINNER</option>
                  <option value="INTERMEDIATE">INTERMEDIATE</option>
                  <option value="SENIOR">SENIOR</option>
                  <option value="STAFF">STAFF / PRINCIPAL</option>
                </select>
              </div>
              <div>
                <label className="text-zinc-500 block mb-1">Daily Goal (minutes)</label>
                <input
                  type="number"
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value) || 30)}
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="text-zinc-500 block mb-1">Skills (comma-separated)</label>
              <input
                value={skillsStr}
                onChange={(e) => setSkillsStr(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="text-zinc-500 block mb-1">Engineering Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className={inputCls}
              />
            </div>

            <label className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              Make my engineering profile public
            </label>

            <Button type="submit">Save Profile Settings</Button>
          </form>
        </Card>

        <div className="lg:col-span-5 space-y-5">
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
                <Bell className="h-4 w-4 text-amber-500" />
                Notifications
              </h2>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch("/profile/notifications/read-all", { method: "POST" });
                  void queryClient.invalidateQueries({ queryKey: ["my-notifications"] });
                }}
                className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="text-xs text-zinc-500">All caught up.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-lg border p-3 text-xs ${
                      n.read
                        ? "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/40 text-zinc-500 dark:text-zinc-400"
                        : "border-blue-200 dark:border-blue-500/35 bg-blue-50/70 dark:bg-blue-500/10 text-zinc-800 dark:text-zinc-200"
                    }`}
                  >
                    <div className="font-semibold text-zinc-950 dark:text-white">
                      {n.title}
                    </div>
                    <p className="mt-0.5 text-[11px]">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-zinc-950 dark:text-white">
              <User className="h-4 w-4 text-zinc-500" /> Security &amp; Role
            </div>
            <p className="text-zinc-500">Email: {data?.email}</p>
            <div className="flex items-center gap-2 pt-1">
              <Badge variant="info">{user.role}</Badge>
              {data?.emailVerified && (
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" /> Verified
                </Badge>
              )}
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
