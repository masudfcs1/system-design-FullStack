"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Bot, Clock, Play, Send } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  Badge,
  Button,
  Card,
  DifficultyBadge,
} from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { useToastStore } from "@/store/toast";

interface Scenario {
  id: string;
  companyStyle: string;
  topic: string;
  difficulty: string;
  durationMinutes: number;
  prompt: string;
  focusAreas: string[];
}

interface InterviewSession {
  id: string;
  companyStyle: string;
  topic: string;
  difficulty: string;
  status: string;
  startedAt: string;
}

export default function InterviewHubPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);

  const [starting, setStarting] = useState(false);
  const [question, setQuestion] = useState("");
  const [chatReplies, setChatReplies] = useState<
    { role: "user" | "assistant"; text: string; mode?: string }[]
  >([]);
  const [asking, setAsking] = useState(false);

  const { data: scenarios = [] } = useQuery({
    queryKey: ["interview-scenarios"],
    queryFn: () => apiFetch<Scenario[]>("/interviews/scenarios"),
  });

  const { data: mySessions = [] } = useQuery({
    queryKey: ["my-interviews", user?.id],
    queryFn: () => apiFetch<InterviewSession[]>("/interviews"),
    enabled: Boolean(user),
  });

  const startMock = async (sc: Scenario) => {
    if (!user) {
      pushToast({
        title: "Sign in to launch mock interviews",
        description: "Try Demo Student on the Login page.",
        variant: "warning",
      });
      return;
    }
    setStarting(true);
    try {
      const s = await apiFetch<InterviewSession>("/interviews/start", {
        method: "POST",
        body: JSON.stringify({
          companyStyle: sc.companyStyle,
          difficulty: sc.difficulty,
          durationMinutes: sc.durationMinutes,
          topic: sc.topic,
          prompt: sc.prompt,
        }),
      });
      router.push(`/interview/${s.id}`);
    } catch (err) {
      pushToast({
        title: "Failed to start interview",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setStarting(false);
    }
  };

  const askAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    const q = question.trim();
    setQuestion("");
    setChatReplies((r) => [...r, { role: "user", text: q }]);
    setAsking(true);
    try {
      const res = await apiFetch<{ providerMode: string; answer: string }>(
        "/ai/chat",
        {
          method: "POST",
          body: JSON.stringify({ question: q, context: "System Design Study" }),
        }
      );
      setChatReplies((r) => [
        ...r,
        { role: "assistant", text: res.answer, mode: res.providerMode },
      ]);
    } catch {
      pushToast({ title: "Assistant request failed", variant: "error" });
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10 space-y-10">
        <div className="pb-6 border-b border-zinc-200 dark:border-zinc-800">
          <div className="font-mono text-xs uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-semibold mb-1.5">
            Staff Interview Simulator
          </div>
          <h1 className="text-3xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
            Mock System Design Interviews &amp; Architecture Coach
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
            10 company-calibrated interview loops with requirements gathering, capacity math, live canvas design, and 9-axis scorecards.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* 10 Scenarios */}
          <div className="lg:col-span-8 space-y-4">
            <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
              Choose an Interview Loop (10 Scenarios)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {scenarios.map((sc) => (
                <Card key={sc.id} className="p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="info">{sc.companyStyle}</Badge>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-zinc-500 flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {sc.durationMinutes}m
                        </span>
                        <DifficultyBadge difficulty={sc.difficulty} />
                      </div>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-zinc-950 dark:text-white">
                      {sc.topic}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {sc.prompt}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {sc.focusAreas.map((fa) => (
                        <Badge key={fa}>{fa}</Badge>
                      ))}
                    </div>
                  </div>
                  <Button
                    className="mt-5 w-full"
                    size="sm"
                    disabled={starting}
                    onClick={() => startMock(sc)}
                  >
                    <Play className="h-3.5 w-3.5" /> Start Interview
                  </Button>
                </Card>
              ))}
            </div>
          </div>

          {/* Right: AI System Design Assistant + Past Interviews */}
          <div className="lg:col-span-4 space-y-6">
            <Card className="p-5 flex flex-col h-[460px]">
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950 dark:text-white">
                  <Bot className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  System Design Mentor
                </div>
                <Badge>Coach</Badge>
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-3 text-xs">
                {chatReplies.length === 0 && (
                  <p className="text-zinc-500 leading-relaxed">
                    Ask about caching strategies, sharding keys, Kafka vs SQS, rate limiting, or database bottlenecks.
                  </p>
                )}
                {chatReplies.map((m, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl p-3 ${
                      m.role === "user"
                        ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 ml-6"
                        : "bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 mr-4"
                    }`}
                  >
                    {m.mode && (
                      <div className="text-[10px] font-mono text-blue-600 dark:text-blue-400 mb-1">
                        {m.mode}
                      </div>
                    )}
                    <div className="whitespace-pre-wrap">{m.text}</div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={askAssistant}
                className="flex gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800"
              >
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask a system design question..."
                  className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                />
                <Button type="submit" size="sm" disabled={asking}>
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </form>
            </Card>

            {mySessions.length > 0 && (
              <Card className="p-5 space-y-3">
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Recent Interviews
                </h3>
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {mySessions.slice(0, 5).map((s) => (
                    <Link
                      key={s.id}
                      href={`/interview/${s.id}`}
                      className="flex items-center justify-between py-2.5 text-xs hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      <div className="truncate pr-2">
                        <div className="font-semibold text-zinc-950 dark:text-white truncate">
                          {s.topic}
                        </div>
                        <div className="text-[10px] text-zinc-500">{s.companyStyle}</div>
                      </div>
                      <Badge variant={s.status === "COMPLETED" ? "success" : "info"}>
                        {s.status}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
