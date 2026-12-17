"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Bell, CheckCircle2, Settings, User } from "lucide-react";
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
          skills: skillsStr.split(",").map((s) => s.trim()).filter(Boolean),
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
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <Card className="p-8 text-center space-y-3">
            <h1 className="text-lg font-bold text-white">Profile & Account Settings</h1>
            <Link href="/login"><Button>Sign In</Button></Link>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Settings className="h-5 w-5 text-indigo-400" />
              Account & Profile Settings
            </h1>
            {username && (
              <Link href={`/u/${username}`} className="text-xs text-indigo-400 hover:underline">
                View Public Profile →
              </Link>
            )}
          </div>

          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Full Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Username</label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Role / Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Company</label>
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Experience Level</label>
                <select
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                >
                  <option value="BEGINNER">BEGINNER</option>
                  <option value="INTERMEDIATE">INTERMEDIATE</option>
                  <option value="SENIOR">SENIOR</option>
                  <option value="STAFF">STAFF / PRINCIPAL</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Daily Goal (minutes)</label>
                <input
                  type="number"
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value) || 30)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Skills (comma-separated)</label>
              <input
                value={skillsStr}
                onChange={(e) => setSkillsStr(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Engineering Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
              />
            </div>

            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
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
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Bell className="h-4 w-4 text-amber-400" />
                Notifications
              </h2>
              <button
                onClick={async () => {
                  await apiFetch("/profile/notifications/read-all", { method: "POST" });
                  void queryClient.invalidateQueries({ queryKey: ["my-notifications"] });
                }}
                className="text-[11px] text-indigo-400 hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-500">All caught up.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-lg border p-3 text-xs ${
                      n.read
                        ? "border-slate-800 bg-slate-900/40 text-slate-400"
                        : "border-indigo-500/40 bg-indigo-950/20 text-slate-200"
                    }`}
                  >
                    <div className="font-semibold text-white">{n.title}</div>
                    <p className="mt-0.5 text-[11px]">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-white">
              <User className="h-4 w-4 text-indigo-400" /> Security & Role
            </div>
            <p className="text-slate-400">Email: {data?.email}</p>
            <div className="flex items-center gap-2">
              <Badge variant="purple">{user.role}</Badge>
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
