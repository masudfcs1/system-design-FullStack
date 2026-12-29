"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, Users } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { useToastStore } from "@/store/toast";

interface InstructorCourse {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  enrollments?: unknown[];
  sections?: { lessons?: unknown[] }[];
}

const inputCls =
  "w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none";

export default function InstructorPage() {
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState("Distributed Systems");
  const [difficulty, setDifficulty] = useState("MEDIUM");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const isAllowed =
    user && ["INSTRUCTOR", "ADMIN", "SUPER_ADMIN"].includes(user.role);

  const { data: courses = [] } = useQuery({
    queryKey: ["instructor-courses"],
    queryFn: () => apiFetch<InstructorCourse[]>("/courses/instructor/mine"),
    enabled: Boolean(isAllowed),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await apiFetch("/courses", {
        method: "POST",
        body: JSON.stringify({
          title,
          subtitle,
          category,
          difficulty,
          description,
          learningPath: "Staff Engineer Track",
        }),
      });
      setTitle("");
      setSubtitle("");
      setDescription("");
      pushToast({ title: "Course created and published", variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["instructor-courses"] });
    } catch (err) {
      pushToast({
        title: "Creation failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 sm:px-6 py-10 space-y-8">
        <div className="pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <Badge variant="success" className="mb-2">
            Instructor Studio
          </Badge>
          <h1 className="text-3xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
            Course Authoring &amp; Analytics
          </h1>
        </div>

        {!isAllowed ? (
          <Card className="p-6 text-sm text-zinc-600 dark:text-zinc-300">
            Requires <span className="font-mono text-blue-600 dark:text-blue-400">INSTRUCTOR</span> role. Sign in with the Demo Instructor account on{" "}
            <Link href="/login" className="text-blue-600 dark:text-blue-400 underline">
              Login
            </Link>
            .
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5 p-6">
              <h2 className="text-base font-semibold text-zinc-950 dark:text-white mb-4 flex items-center gap-2">
                <Plus className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Create New Course
              </h2>
              <form onSubmit={handleCreate} className="space-y-3 text-xs">
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Course Title"
                  className={inputCls}
                />
                <input
                  required
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Subtitle"
                  className={inputCls}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Category"
                    className={inputCls}
                  />
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className={inputCls}
                  >
                    <option value="EASY">EASY</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HARD">HARD</option>
                    <option value="EXPERT">EXPERT</option>
                  </select>
                </div>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Course syllabus & objectives..."
                  className={inputCls}
                />
                <Button type="submit" className="w-full" disabled={creating}>
                  {creating ? "Publishing..." : "Publish Course"}
                </Button>
              </form>
            </Card>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
                Your Published Courses ({courses.length})
              </h2>
              {courses.map((c) => {
                const lessons = (c.sections || []).reduce(
                  (acc, s) => acc + (s.lessons?.length || 0),
                  0
                );
                return (
                  <Card
                    key={c.id}
                    className="p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-zinc-500" />
                        <Link
                          href={`/courses/${c.slug}`}
                          className="font-semibold text-zinc-950 dark:text-white hover:text-blue-600 dark:hover:text-blue-400"
                        >
                          {c.title}
                        </Link>
                      </div>
                      <p className="text-xs text-zinc-500 mt-1">
                        {c.category} · {c.difficulty} · {lessons} lessons
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 font-mono">
                      <Users className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      {c.enrollments?.length || 0} students
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
