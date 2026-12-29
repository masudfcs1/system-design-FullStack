"use client";

import React from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Award, Layers, Zap } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge, Card, Skeleton } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";

interface PublicProfile {
  username: string;
  title?: string;
  company?: string;
  bio?: string;
  experienceLevel: string;
  skills: string[];
  xp: number;
  streakDays: number;
  user: {
    name?: string;
    userAchievements: { id: string; achievement: { title: string; category: string } }[];
    architectures: { id: string; title: string; kind: string; description?: string }[];
    leaderboardEntry?: { problemsSolved: number; incidentsResolved: number };
  };
}

export default function PublicProfilePage() {
  const params = useParams<{ username: string }>();
  const username = params?.username || "";

  const { data, isLoading, error } = useQuery({
    queryKey: ["public-profile", username],
    queryFn: () => apiFetch<PublicProfile>(`/profiles/${username}`),
    enabled: Boolean(username),
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 py-10 space-y-6">
        {isLoading ? (
          <Skeleton className="h-64" />
        ) : error || !data ? (
          <Card className="p-8 text-center text-sm text-zinc-500">
            Engineer profile not found or set to private.
          </Card>
        ) : (
          <>
            <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                    {data.user?.name || data.username}
                  </h1>
                  <Badge variant="info">{data.experienceLevel}</Badge>
                </div>
                <p className="text-xs text-blue-600 dark:text-blue-400 font-mono mt-0.5">
                  @{data.username} · {data.title || "Systems Architect"}{" "}
                  {data.company ? `@ ${data.company}` : ""}
                </p>
                {data.bio && (
                  <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">
                    {data.bio}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(data.skills || []).map((s) => (
                    <Badge key={s}>{s}</Badge>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 shrink-0 font-mono text-xs">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 p-3.5 text-center">
                  <div className="text-lg font-semibold text-blue-600 dark:text-blue-400 flex items-center justify-center gap-1">
                    <Zap className="h-4 w-4" /> {data.xp}
                  </div>
                  <div className="text-[10px] text-zinc-500">Total XP</div>
                </div>
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 p-3.5 text-center">
                  <div className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                    {data.user?.leaderboardEntry?.problemsSolved || 0}
                  </div>
                  <div className="text-[10px] text-zinc-500">Solved</div>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-5 space-y-3">
                <h2 className="text-sm font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-500" />
                  Badges &amp; Achievements
                </h2>
                <div className="flex flex-wrap gap-2">
                  {(data.user?.userAchievements || []).map((ua) => (
                    <Badge key={ua.id} variant="warning">
                      {ua.achievement.title}
                    </Badge>
                  ))}
                </div>
              </Card>

              <Card className="p-5 space-y-3">
                <h2 className="text-sm font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
                  <Layers className="h-4 w-4 text-zinc-500" />
                  Public Blueprints
                </h2>
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {(data.user?.architectures || []).map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between py-2.5 text-xs"
                    >
                      <span className="font-semibold text-zinc-950 dark:text-white">
                        {a.title}
                      </span>
                      <Badge variant="info">{a.kind}</Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
