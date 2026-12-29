"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Edge, Node } from "@xyflow/react";
import { ArrowLeft, CheckCircle2, Clock, Send } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { ArchitectureStudio } from "@/components/studio/ArchitectureStudio";
import {
  Badge,
  Button,
  Card,
  DifficultyBadge,
  Skeleton,
} from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { useToastStore } from "@/store/toast";

interface InterviewMessage {
  id: string;
  role: string;
  content: string;
  stage: string;
  createdAt: string;
}

interface InterviewSession {
  id: string;
  companyStyle: string;
  difficulty: string;
  durationMinutes: number;
  topic: string;
  prompt: string;
  status: string;
  currentStage: string;
  architectureJson?: { nodes?: Node[]; edges?: Edge[] };
  messages: InterviewMessage[];
}

interface Scorecard {
  overallScore: number;
  providerMode: string;
  summary: string;
  dimensions: Record<string, number>;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}

const STAGES = ["CLARIFICATION", "CAPACITY", "ARCHITECTURE", "DEEP_DIVE"] as const;

export default function InterviewSessionPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [msgInput, setMsgInput] = useState("");
  const [stage, setStage] = useState<string>("CLARIFICATION");
  const [dau, setDau] = useState(10_000_000);
  const [reqPerUser, setReqPerUser] = useState(15);
  const [bytesPerReq, setBytesPerReq] = useState(2048);
  const [sending, setSending] = useState(false);
  const [scorecard, setScorecard] = useState<Scorecard | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(45 * 60);

  const { data: session, isLoading } = useQuery({
    queryKey: ["interview-session", id],
    queryFn: async () => {
      const s = await apiFetch<InterviewSession>(`/interviews/${id}`);
      setStage(s.currentStage || "CLARIFICATION");
      setSecondsLeft((s.durationMinutes || 45) * 60);
      return s;
    },
    enabled: Boolean(id),
  });

  const sessionStatus = session?.status;
  useEffect(() => {
    if (!sessionStatus || sessionStatus === "COMPLETED") return;
    const t = setInterval(() => {
      setSecondsLeft((v) => (v > 0 ? v - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [sessionStatus]);

  const avgQps = Math.round((dau * reqPerUser) / 86400);
  const peakQps = avgQps * 3;
  const storageTb5Yr = ((dau * 0.2 * bytesPerReq * 365 * 5) / 1e12).toFixed(2);

  const sendTurn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgInput.trim()) return;
    setSending(true);
    try {
      await apiFetch(`/interviews/${id}/turn`, {
        method: "POST",
        body: JSON.stringify({
          message: msgInput,
          stage,
          capacityEstimate: { dau, avgQps, peakQps, storageTb5Yr },
        }),
      });
      setMsgInput("");
      void queryClient.invalidateQueries({ queryKey: ["interview-session", id] });
    } catch {
      pushToast({ title: "Failed to send response", variant: "error" });
    } finally {
      setSending(false);
    }
  };

  const finishInterview = async (nodes: Node[], edges: Edge[]) => {
    try {
      const res = await apiFetch<Scorecard>(`/interviews/${id}/complete`, {
        method: "POST",
        body: JSON.stringify({ nodes, edges }),
      });
      setScorecard(res);
      pushToast({
        title: `Interview Evaluated: ${res.overallScore}/100`,
        variant: "success",
      });
      void queryClient.invalidateQueries({ queryKey: ["interview-session", id] });
    } catch {
      pushToast({ title: "Could not finish interview", variant: "error" });
    }
  };

  if (isLoading || !session) {
    return (
      <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
        <Navbar />
        <div className="p-6 max-w-7xl mx-auto w-full">
          <Skeleton className="h-[620px]" />
        </div>
      </div>
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />
      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0d0d10] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/interview"
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-1.5 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-2">
            <Badge variant="info">{session.companyStyle}</Badge>
            <h1 className="text-sm font-semibold text-zinc-950 dark:text-white">
              {session.topic}
            </h1>
            <DifficultyBadge difficulty={session.difficulty} />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 py-1 font-mono text-xs text-amber-600 dark:text-amber-400">
            <Clock className="h-3.5 w-3.5" />
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </div>
          {STAGES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStage(st)}
              className={`hidden md:inline rounded-md px-2 py-1 font-mono text-[10px] font-semibold cursor-pointer transition-colors ${
                stage === st
                  ? "bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : "bg-zinc-100 dark:bg-zinc-900 text-zinc-500"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-3 p-3">
        {/* Left: Interviewer Chat + Capacity Estimator */}
        <div className="xl:col-span-4 flex flex-col gap-3 h-[700px]">
          <Card className="p-3.5 space-y-2.5">
            <div className="text-xs font-semibold text-zinc-950 dark:text-white flex items-center justify-between gap-2">
              <span>Capacity Estimator</span>
              <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
                {avgQps.toLocaleString()} QPS · Peak {peakQps.toLocaleString()} · {storageTb5Yr} TB
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div>
                <label className="text-zinc-500 block mb-0.5">DAU</label>
                <input
                  type="number"
                  value={dau}
                  onChange={(e) => setDau(Number(e.target.value) || 0)}
                  className="w-full rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 py-1 text-zinc-950 dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="text-zinc-500 block mb-0.5">Req/User/Day</label>
                <input
                  type="number"
                  value={reqPerUser}
                  onChange={(e) => setReqPerUser(Number(e.target.value) || 0)}
                  className="w-full rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 py-1 text-zinc-950 dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="text-zinc-500 block mb-0.5">Write Bytes</label>
                <input
                  type="number"
                  value={bytesPerReq}
                  onChange={(e) => setBytesPerReq(Number(e.target.value) || 0)}
                  className="w-full rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 py-1 text-zinc-950 dark:text-white font-mono"
                />
              </div>
            </div>
          </Card>

          <Card className="flex-1 flex flex-col p-3.5 min-h-0">
            <div className="text-xs font-semibold text-zinc-950 dark:text-white pb-2 border-b border-zinc-200 dark:border-zinc-800">
              Interviewer Dialogue ({stage})
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-2.5 text-xs">
              {session.messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl p-3 ${
                    m.role === "USER"
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 ml-6"
                      : "bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 mr-4"
                  }`}
                >
                  <div className="text-[10px] font-mono opacity-65 mb-1">
                    {m.role} · {m.stage}
                  </div>
                  <div className="whitespace-pre-wrap">{m.content}</div>
                </div>
              ))}
            </div>

            <form
              onSubmit={sendTurn}
              className="flex gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800"
            >
              <input
                value={msgInput}
                onChange={(e) => setMsgInput(e.target.value)}
                placeholder="Explain your decision or answer the follow-up..."
                className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
              />
              <Button type="submit" size="sm" disabled={sending}>
                <Send className="h-3.5 w-3.5" />
              </Button>
            </form>
          </Card>
        </div>

        {/* Right: Architecture Studio + Scorecard */}
        <div className="xl:col-span-8 space-y-3">
          {scorecard && (
            <Card className="p-5 border-emerald-300 dark:border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-950/15 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  Interview Scorecard: {scorecard.overallScore}/100
                </h2>
                <Badge>{scorecard.providerMode}</Badge>
              </div>
              <p className="text-xs text-zinc-700 dark:text-zinc-300">
                {scorecard.summary}
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 text-[11px] font-mono">
                {Object.entries(scorecard.dimensions || {}).map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-lg bg-white dark:bg-zinc-900 p-2 border border-zinc-200 dark:border-zinc-800"
                  >
                    <div className="text-zinc-500 truncate">{k}</div>
                    <div className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                      {v}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <ArchitectureStudio
            mode="HLD"
            initialTitle={session.topic}
            initialNodes={session.architectureJson?.nodes || []}
            initialEdges={session.architectureJson?.edges || []}
            problemContext={session.prompt}
            compact
            submitLabel="Finish & Generate Scorecard"
            onSubmitSolution={finishInterview}
          />
        </div>
      </div>
    </div>
  );
}
