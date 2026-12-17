"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Compass, Layers } from "lucide-react";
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
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="info" className="mb-2">
              <Compass className="h-3.5 w-3.5" /> Guided Engineering Curriculum
            </Badge>
            <h1 className="text-3xl font-bold text-white">
              Structured Learning Paths
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Follow step-by-step tracks from System Design Fundamentals to Staff Distributed Systems.
            </p>
          </div>
          <Link href="/courses">
            <Button variant="secondary">
              <BookOpen className="h-4 w-4" /> All Courses
            </Button>
          </Link>
        </div>

        <div className="space-y-8">
          {paths.map((pathName) => {
            const trackCourses = courses.filter(
              (c) => (c.learningPath || "Core Architecture Track") === pathName
            );
            return (
              <section key={pathName} className="space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                  <Layers className="h-4 w-4 text-indigo-400" />
                  <h2 className="text-lg font-bold text-white">{pathName}</h2>
                  <Badge>{trackCourses.length} course(s)</Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {trackCourses.map((c) => (
                    <Link key={c.id} href={`/courses/${c.slug}`}>
                      <Card className="p-5 h-full flex flex-col justify-between hover:border-indigo-500/40 transition">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="purple">{c.category}</Badge>
                            <DifficultyBadge difficulty={c.difficulty} />
                          </div>
                          <h3 className="mt-3 text-base font-bold text-white">
                            {c.title}
                          </h3>
                          <p className="mt-1.5 text-xs text-slate-400">
                            {c.subtitle}
                          </p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                          <span>
                            {c.lessonCount} lessons • {c.estimatedHours}h
                          </span>
                          <span className="text-indigo-400 flex items-center gap-1">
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
