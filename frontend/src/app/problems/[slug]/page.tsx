"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Edge, Node } from "@xyflow/react";
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Eye,
  History,
  Lightbulb,
  MessageSquare,
  StickyNote,
} from "lucide-react";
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
import { AIReviewReport, ValidationReport } from "@/lib/types";
import { useAuthStore } from "@/store/auth";
import { useToastStore } from "@/store/toast";

interface ProblemHint {
  id: string;
  level: number;
  title: string;
  content: string;
  penaltyPct: number;
}

interface SubmissionItem {
  id: string;
  score: number;
  status: string;
  hintsUsed: number;
  xpEarned: number;
  createdAt: string;
  designJson?: { nodes?: Node[]; edges?: Edge[] };
  deterministicReport?: ValidationReport;
  aiReport?: AIReviewReport;
}

interface ProblemDetailPayload {
  problem: {
    id: string;
    slug: string;
    title: string;
    kind: "HLD" | "LLD";
    difficulty: string;
    category: string;
    description: string;
    businessRequirements: string[];
    functionalRequirements: string[];
    nonFunctionalRequirements: string[];
    expectedTraffic: Record<string, string>;
    constraints: string[];
    relatedConcepts: string[];
    editorial: string;
    xpReward: number;
    starterTemplate: { nodes?: Node[]; edges?: Edge[] };
    exampleArchitecture: { nodes?: Node[]; edges?: Edge[] };
    hints: ProblemHint[];
  };
  submissions: SubmissionItem[];
  note: string;
  bookmarked: boolean;
}

export default function ProblemWorkspacePage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || "";
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [leftTab, setLeftTab] = useState<
    "description" | "hints" | "editorial" | "submissions" | "notes"
  >("description");
  const [revealedHints, setRevealedHints] = useState<number>(0);
  const [noteText, setNoteText] = useState<string>("");
  const [noteInit, setNoteInit] = useState(false);
  const [canvasOverride, setCanvasOverride] = useState<{
    nodes: Node[];
    edges: Edge[];
  } | null>(null);
  const [lastResult, setLastResult] = useState<{
    score: number;
    status: string;
    report: ValidationReport;
    ai?: AIReviewReport;
  } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["problem-detail", slug],
    queryFn: async () => {
      const res = await apiFetch<ProblemDetailPayload>(`/problems/${slug}`);
      if (!noteInit) {
        setNoteText(res.note || "");
        setNoteInit(true);
      }
      return res;
    },
    enabled: Boolean(slug),
  });

  const handleToggleBookmark = async () => {
    if (!user) {
      pushToast({ title: "Sign in to bookmark problems", variant: "warning" });
      return;
    }
    try {
      const res = await apiFetch<{ bookmarked: boolean }>(
        `/problems/${slug}/bookmark`,
        { method: "POST" }
      );
      pushToast({
        title: res.bookmarked ? "Added to bookmarks" : "Removed bookmark",
        variant: "info",
      });
      void queryClient.invalidateQueries({ queryKey: ["problem-detail", slug] });
    } catch {
      pushToast({ title: "Bookmark failed", variant: "error" });
    }
  };

  const handleSaveNote = async () => {
    if (!user) {
      pushToast({ title: "Sign in to save personal notes", variant: "warning" });
      return;
    }
    try {
      await apiFetch(`/problems/${slug}/note`, {
        method: "PUT",
        body: JSON.stringify({ content: noteText }),
      });
      pushToast({ title: "Personal notes saved", variant: "success" });
    } catch {
      pushToast({ title: "Could not save note", variant: "error" });
    }
  };

  const handleSubmitDesign = async (nodes: Node[], edges: Edge[]) => {
    if (!user) {
      pushToast({
        title: "Sign in required",
        description: "Sign in (or use Demo Student) to submit and earn XP.",
        variant: "warning",
      });
      return;
    }
    try {
      const res = await apiFetch<{
        submission: SubmissionItem;
        deterministicReport: ValidationReport;
        aiReport?: AIReviewReport;
      }>(`/problems/${slug}/submit`, {
        method: "POST",
        body: JSON.stringify({
          nodes,
          edges,
          notes: noteText,
          hintsUsed: revealedHints,
          runAiReview: true,
        }),
      });
      setLastResult({
        score: res.submission.score,
        status: res.submission.status,
        report: res.deterministicReport,
        ai: res.aiReport,
      });
      setLeftTab("submissions");
      void queryClient.invalidateQueries({ queryKey: ["problem-detail", slug] });
      pushToast({
        title: `Submission ${res.submission.status} (${res.submission.score}/100)`,
        description:
          res.submission.xpEarned > 0
            ? `Earned +${res.submission.xpEarned} XP!`
            : "Review findings to raise your score above 65.",
        variant: res.submission.status === "ACCEPTED" ? "success" : "warning",
      });
    } catch (err) {
      pushToast({
        title: "Submission failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const p = data?.problem;

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />

      {isLoading || !p ? (
        <div className="p-6 max-w-7xl mx-auto w-full space-y-4">
          <Skeleton className="h-12" />
          <Skeleton className="h-[600px]" />
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-3 p-3">
          {/* Left Problem Workspace (4 cols) */}
          <Card className="xl:col-span-4 flex flex-col h-[700px] overflow-hidden">
            <div className="border-b border-zinc-200 dark:border-zinc-800 p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Link
                  href="/problems"
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-1.5 text-zinc-500 hover:text-zinc-950 dark:hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
                <h1 className="truncate text-sm font-semibold text-zinc-950 dark:text-white">
                  {p.title}
                </h1>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <DifficultyBadge difficulty={p.difficulty} />
                <button
                  type="button"
                  onClick={handleToggleBookmark}
                  className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-amber-500 cursor-pointer"
                  title="Bookmark"
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${
                      data?.bookmarked ? "fill-amber-500 text-amber-500" : ""
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-5 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-medium">
              {[
                { id: "description", label: "Brief", icon: <BookOpen className="h-3 w-3" /> },
                { id: "hints", label: `Hints (${revealedHints}/${p.hints?.length || 0})`, icon: <Lightbulb className="h-3 w-3" /> },
                { id: "editorial", label: "Solution", icon: <Eye className="h-3 w-3" /> },
                { id: "submissions", label: `Subs (${data?.submissions?.length || 0})`, icon: <History className="h-3 w-3" /> },
                { id: "notes", label: "Notes", icon: <StickyNote className="h-3 w-3" /> },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeftTab(t.id as typeof leftTab)}
                  className={`flex items-center justify-center gap-1 py-2.5 border-b-2 cursor-pointer transition-colors ${
                    leftTab === t.id
                      ? "border-blue-600 dark:border-blue-500 text-zinc-950 dark:text-white bg-zinc-50 dark:bg-zinc-900/50"
                      : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  {t.icon}
                  <span className="truncate">{t.label}</span>
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
              {leftTab === "description" && (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="info">{p.category}</Badge>
                    <Badge>+{p.xpReward} XP</Badge>
                    {(p.relatedConcepts || []).map((c) => (
                      <Badge key={c}>{c}</Badge>
                    ))}
                  </div>
                  <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed text-[13px]">
                    {p.description}
                  </p>

                  {p.functionalRequirements?.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-zinc-950 dark:text-white mb-1.5">
                        Functional Requirements
                      </h3>
                      <ul className="list-disc pl-4 space-y-1 text-zinc-600 dark:text-zinc-300">
                        {p.functionalRequirements.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {p.nonFunctionalRequirements?.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-zinc-950 dark:text-white mb-1.5">
                        Non-Functional Requirements
                      </h3>
                      <ul className="list-disc pl-4 space-y-1 text-zinc-600 dark:text-zinc-300">
                        {p.nonFunctionalRequirements.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {p.expectedTraffic && Object.keys(p.expectedTraffic).length > 0 && (
                    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3">
                      <h3 className="font-semibold text-zinc-950 dark:text-white mb-2">
                        Expected Traffic &amp; Scale
                      </h3>
                      <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                        {Object.entries(p.expectedTraffic).map(([k, v]) => (
                          <div
                            key={k}
                            className="rounded border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2"
                          >
                            <span className="text-zinc-500 block">{k}</span>
                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                              {String(v)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {p.constraints?.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-zinc-950 dark:text-white mb-1.5">
                        Constraints
                      </h3>
                      <ul className="list-disc pl-4 space-y-1 text-amber-700 dark:text-amber-300">
                        {p.constraints.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}

              {leftTab === "hints" && (
                <div className="space-y-3">
                  <div className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-3 text-[11px] text-amber-800 dark:text-amber-200">
                    Hints unlock progressively. Each revealed hint deducts 5 points from the final score.
                  </div>
                  {(p.hints || []).map((h, idx) => {
                    const unlocked = idx < revealedHints;
                    return (
                      <div
                        key={h.id}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-zinc-950 dark:text-white">
                            Hint {h.level}: {h.title}
                          </span>
                          {!unlocked && idx === revealedHints && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setRevealedHints((v) => v + 1)}
                            >
                              Reveal (-{h.penaltyPct} pts)
                            </Button>
                          )}
                        </div>
                        {unlocked ? (
                          <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
                            {h.content}
                          </p>
                        ) : (
                          <p className="text-zinc-400 italic">
                            Locked — reveal previous hints first.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {leftTab === "editorial" && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-4 whitespace-pre-wrap text-zinc-700 dark:text-zinc-200 leading-relaxed">
                    {p.editorial}
                  </div>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      if (p.exampleArchitecture?.nodes) {
                        setCanvasOverride({
                          nodes: p.exampleArchitecture.nodes,
                          edges: p.exampleArchitecture.edges || [],
                        });
                        pushToast({
                          title: "Loaded reference architecture onto canvas",
                          variant: "info",
                        });
                      }
                    }}
                  >
                    Load Official Reference Architecture into Canvas
                  </Button>
                </div>
              )}

              {leftTab === "submissions" && (
                <div className="space-y-3">
                  {lastResult && (
                    <div className="rounded-xl border border-blue-200 dark:border-blue-500/35 bg-blue-50/70 dark:bg-blue-500/10 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-950 dark:text-white">
                          Latest Evaluation: {lastResult.score}/100
                        </span>
                        <Badge
                          variant={
                            lastResult.status === "ACCEPTED" ? "success" : "warning"
                          }
                        >
                          {lastResult.status}
                        </Badge>
                      </div>
                      <p className="text-zinc-700 dark:text-zinc-300">
                        {lastResult.report.summary}
                      </p>
                      {lastResult.ai && (
                        <p className="text-[11px] text-blue-700 dark:text-blue-300">
                          {lastResult.ai.providerMode}: {lastResult.ai.overallAssessment}
                        </p>
                      )}
                    </div>
                  )}

                  {(data?.submissions || []).length === 0 ? (
                    <p className="text-zinc-500">
                      No submissions yet. Design your solution on the canvas and click Submit.
                    </p>
                  ) : (
                    data.submissions.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3 flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2
                              className={`h-3.5 w-3.5 ${
                                s.status === "ACCEPTED"
                                  ? "text-emerald-500"
                                  : "text-amber-500"
                              }`}
                            />
                            <span className="font-semibold text-zinc-950 dark:text-white">
                              Score {s.score}/100 ({s.status})
                            </span>
                          </div>
                          <div className="text-[10px] text-zinc-500 mt-0.5">
                            {new Date(s.createdAt).toLocaleString()} · Hints used: {s.hintsUsed}
                          </div>
                        </div>
                        {s.designJson?.nodes && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setCanvasOverride({
                                nodes: s.designJson?.nodes || [],
                                edges: s.designJson?.edges || [],
                              })
                            }
                          >
                            Load
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {leftTab === "notes" && (
                <div className="space-y-3">
                  <textarea
                    rows={12}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Write capacity estimates, shard key notes, or trade-off reminders..."
                    className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                  />
                  <Button onClick={handleSaveNote} className="w-full">
                    Save Notes
                  </Button>
                  <Link
                    href="/community"
                    className="flex items-center justify-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 hover:underline pt-2"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Discuss solutions with community
                  </Link>
                </div>
              )}
            </div>
          </Card>

          {/* Right Embedded Studio Canvas (8 cols) */}
          <div className="xl:col-span-8">
            <ArchitectureStudio
              mode={p.kind}
              initialTitle={p.title}
              initialNodes={
                canvasOverride?.nodes || p.starterTemplate?.nodes || []
              }
              initialEdges={
                canvasOverride?.edges || p.starterTemplate?.edges || []
              }
              problemContext={p.description}
              compact
              submitLabel="Submit & Grade"
              onSubmitSolution={handleSubmitDesign}
            />
          </div>
        </div>
      )}
    </div>
  );
}
