"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Award,
  Bookmark,
  CheckCircle2,
  Circle,
  PlayCircle,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import {
  Badge,
  Button,
  Card,
  DifficultyBadge,
  Skeleton,
} from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { useToastStore } from "@/store/toast";

interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface QuizItem {
  id: string;
  title: string;
  passingScore: number;
  questions: QuizQuestion[];
}

interface LessonItem {
  id: string;
  title: string;
  type: string;
  durationMin: number;
  content: string;
  quizzes?: QuizItem[];
}

interface CourseSection {
  id: string;
  title: string;
  lessons: LessonItem[];
}

interface CourseDetailPayload {
  course: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    category: string;
    difficulty: string;
    estimatedHours: number;
    sections: CourseSection[];
  };
  enrollment?: {
    progressPct: number;
    lastLessonId?: string;
    certificateId?: string;
  } | null;
  lessonProgress: Record<
    string,
    { completed: boolean; bookmarked: boolean; notes?: string }
  >;
}

export default function CoursePlayerPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || "";
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<{
    score: number;
    passed: boolean;
  } | null>(null);
  const [lessonNote, setLessonNote] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["course-detail", slug],
    queryFn: () => apiFetch<CourseDetailPayload>(`/courses/${slug}`),
    enabled: Boolean(slug),
  });

  const allLessons = useMemo(
    () => data?.course?.sections?.flatMap((s) => s.lessons) || [],
    [data?.course?.sections]
  );

  useEffect(() => {
    if (!activeLessonId && allLessons.length > 0) {
      const resumeId = data?.enrollment?.lastLessonId;
      const found = allLessons.find((l) => l.id === resumeId) || allLessons[0];
      setActiveLessonId(found.id);
    }
  }, [activeLessonId, allLessons, data?.enrollment?.lastLessonId]);

  const currentLesson =
    allLessons.find((l) => l.id === activeLessonId) || allLessons[0];
  const currentLessonId = currentLesson?.id;
  const savedNoteForCurrent = currentLessonId
    ? data?.lessonProgress?.[currentLessonId]?.notes || ""
    : "";

  useEffect(() => {
    setLessonNote(savedNoteForCurrent);
    setQuizResult(null);
    setAnswers({});
  }, [currentLessonId, savedNoteForCurrent]);

  const handleEnroll = async () => {
    if (!user) {
      pushToast({ title: "Sign in to enroll", variant: "warning" });
      return;
    }
    try {
      await apiFetch(`/courses/${slug}/enroll`, { method: "POST" });
      pushToast({ title: "Enrolled in course!", variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["course-detail", slug] });
    } catch (err) {
      pushToast({
        title: "Enroll failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const updateProgress = async (patch: {
    completed?: boolean;
    bookmarked?: boolean;
    notes?: string;
  }) => {
    if (!user || !currentLesson) {
      pushToast({ title: "Sign in to save learning progress", variant: "warning" });
      return;
    }
    try {
      if (!data?.enrollment) {
        await apiFetch(`/courses/${slug}/enroll`, { method: "POST" });
      }
      await apiFetch(`/courses/lessons/${currentLesson.id}/progress`, {
        method: "PUT",
        body: JSON.stringify(patch),
      });
      pushToast({ title: "Progress saved", variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["course-detail", slug] });
    } catch (err) {
      pushToast({
        title: "Could not save progress",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const submitQuiz = async (quizId: string) => {
    if (!user) {
      pushToast({ title: "Sign in to submit quiz", variant: "warning" });
      return;
    }
    try {
      const res = await apiFetch<{
        attempt: { score: number; passed: boolean };
      }>(`/courses/quizzes/${quizId}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers }),
      });
      setQuizResult({ score: res.attempt.score, passed: res.attempt.passed });
      pushToast({
        title: `Quiz Score: ${res.attempt.score}%`,
        variant: res.attempt.passed ? "success" : "warning",
      });
    } catch {
      pushToast({ title: "Quiz submission failed", variant: "error" });
    }
  };

  if (isLoading || !data) {
    return (
      <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
        <Navbar />
        <div className="p-6 max-w-7xl mx-auto w-full space-y-4">
          <Skeleton className="h-16" />
          <Skeleton className="h-[520px]" />
        </div>
      </div>
    );
  }

  const { course, enrollment, lessonProgress } = data;
  const activeProg = currentLesson ? lessonProgress[currentLesson.id] : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <Link
              href="/courses"
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-semibold text-zinc-950 dark:text-white">
                  {course.title}
                </h1>
                <DifficultyBadge difficulty={course.difficulty} />
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{course.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {enrollment ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <span>Progress: {Math.round(enrollment.progressPct)}%</span>
                {enrollment.certificateId && (
                  <span className="flex items-center gap-1 font-mono text-amber-600 dark:text-amber-300">
                    <Award className="h-3.5 w-3.5" /> {enrollment.certificateId}
                  </span>
                )}
              </div>
            ) : (
              <Button onClick={handleEnroll}>Enroll Now</Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Curriculum Sidebar */}
          <Card className="lg:col-span-4 p-4 space-y-4 h-fit">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Course Curriculum
            </h2>
            {course.sections.map((sec) => (
              <div key={sec.id} className="space-y-1">
                <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 px-1 py-1">
                  {sec.title}
                </div>
                {sec.lessons.map((l) => {
                  const done = lessonProgress[l.id]?.completed;
                  const active = currentLesson?.id === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setActiveLessonId(l.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition cursor-pointer ${
                        active
                          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-medium"
                          : "hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 opacity-40 shrink-0" />
                        )}
                        <span className="truncate">{l.title}</span>
                      </div>
                      <span className="text-[10px] font-mono opacity-60 shrink-0">
                        {l.durationMin}m
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </Card>

          {/* Lesson Content + Quiz + Notes */}
          <div className="lg:col-span-8 space-y-5">
            {currentLesson && (
              <Card className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
                  <div>
                    <Badge variant="info">{currentLesson.type}</Badge>
                    <h2 className="mt-2 text-xl font-semibold text-zinc-950 dark:text-white">
                      {currentLesson.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateProgress({ bookmarked: !activeProg?.bookmarked })
                      }
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${
                          activeProg?.bookmarked ? "fill-amber-500 text-amber-500" : ""
                        }`}
                      />
                      Bookmark
                    </Button>
                    <Button
                      size="sm"
                      variant={activeProg?.completed ? "secondary" : "primary"}
                      onClick={() =>
                        updateProgress({ completed: !activeProg?.completed })
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {activeProg?.completed ? "Completed" : "Mark Complete"}
                    </Button>
                  </div>
                </div>

                {currentLesson.type === "VIDEO" && (
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 p-8 flex flex-col items-center justify-center text-center">
                    <PlayCircle className="h-11 w-11 text-blue-600 dark:text-blue-400 mb-2" />
                    <p className="text-sm font-semibold text-zinc-950 dark:text-white">
                      Interactive Architecture Walkthrough ({currentLesson.durationMin} min)
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">
                      Video stream &amp; synchronized architecture notes ready.
                    </p>
                  </div>
                )}

                <div className="text-sm max-w-none whitespace-pre-wrap text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {currentLesson.content}
                </div>

                {/* Quizzes */}
                {(currentLesson.quizzes || []).map((quiz) => (
                  <div
                    key={quiz.id}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                        {quiz.title}
                      </h3>
                      <Badge>Pass: {quiz.passingScore}%</Badge>
                    </div>

                    {quiz.questions.map((q, qIdx) => (
                      <div key={q.id} className="space-y-2">
                        <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {qIdx + 1}. {q.prompt}
                        </p>
                        <div className="space-y-1.5">
                          {(q.options || []).map((opt, optIdx) => {
                            const selected = answers[q.id] === optIdx;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() =>
                                  setAnswers((a) => ({ ...a, [q.id]: optIdx }))
                                }
                                className={`w-full text-left rounded-lg border px-3 py-2 text-xs transition cursor-pointer ${
                                  selected
                                    ? "border-blue-600 bg-blue-50 text-blue-950 dark:border-blue-500 dark:bg-blue-500/15 dark:text-white font-medium"
                                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {quizResult && (
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 rounded p-2">
                            Explanation: {q.explanation}
                          </p>
                        )}
                      </div>
                    ))}

                    <div className="flex items-center justify-between">
                      <Button size="sm" onClick={() => submitQuiz(quiz.id)}>
                        Grade Quiz
                      </Button>
                      {quizResult && (
                        <Badge variant={quizResult.passed ? "success" : "warning"}>
                          Score: {quizResult.score}% ({quizResult.passed ? "PASSED" : "TRY AGAIN"})
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}

                {/* Lesson Notes */}
                <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-2">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
                    Personal Lesson Notes
                  </label>
                  <textarea
                    rows={3}
                    value={lessonNote}
                    onChange={(e) => setLessonNote(e.target.value)}
                    placeholder="Capture key takeaways from this lesson..."
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-2.5 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateProgress({ notes: lessonNote })}
                  >
                    Save Notes
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
