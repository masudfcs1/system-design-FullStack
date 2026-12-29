"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Layers } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge, Button, Card, DifficultyBadge } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";

interface CourseItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  difficulty: string;
  estimatedHours: number;
  learningPath?: string;
  lessonCount: number;
}

export default function LearnPage() {
  const { data: courses = [] } = useQuery({
    queryKey: ["learn-courses"],
    queryFn: () => apiFetch<CourseItem[]>("/courses"),
  });

  const paths = Array.from(
    new Set(courses.map((c) => c.learningPath || "Core Architecture Track"))
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-semibold mb-2">
              Guided Curriculum
            </div>
            <h1 className="text-3xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
              Structured Learning Paths
            </h1>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              Follow step-by-step tracks from System Design Fundamentals to Staff Distributed Systems.
            </p>
          </div>
          <Link href="/courses">
            <Button variant="outline">
              <BookOpen className="h-4 w-4" /> All Courses
            </Button>
          </Link>
        </div>

        <div className="space-y-10">
          {paths.map((pathName) => {
            const trackCourses = courses.filter(
              (c) => (c.learningPath || "Core Architecture Track") === pathName
            );
            return (
              <section key={pathName} className="space-y-4">
                <div className="flex items-center gap-2.5 border-b border-zinc-200 dark:border-zinc-800 pb-2.5">
                  <Layers className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
                    {pathName}
                  </h2>
                  <Badge>{trackCourses.length} course(s)</Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {trackCourses.map((c) => (
                    <Link key={c.id} href={`/courses/${c.slug}`} className="group">
                      <Card className="p-5 h-full flex flex-col justify-between hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] text-zinc-500">
                              {c.category}
                            </span>
                            <DifficultyBadge difficulty={c.difficulty} />
                          </div>
                          <h3 className="mt-3 text-base font-semibold text-zinc-950 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                            {c.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                            {c.subtitle}
                          </p>
                        </div>
                        <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500">
                          <span>
                            {c.lessonCount} lessons · {c.estimatedHours}h
                          </span>
                          <span className="text-zinc-900 dark:text-zinc-100 font-medium flex items-center gap-1">
                            Start <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
