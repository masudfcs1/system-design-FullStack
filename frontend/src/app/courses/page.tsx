"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Clock, Search, Star } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  Badge,
  Card,
  DifficultyBadge,
  Skeleton,
} from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";

interface CourseRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  difficulty: string;
  estimatedHours: number;
  isPremium: boolean;
  instructorName: string;
  lessonCount: number;
  rating: number;
  enrollment?: { progressPct: number } | null;
}

export default function CoursesPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");

  const { data: courses = [], isLoading } = useQuery({
    queryKey: ["courses-catalog"],
    queryFn: () => apiFetch<CourseRow[]>("/courses"),
  });

  const categories = useMemo(() => {
    const s = new Set(["ALL"]);
    courses.forEach((c) => s.add(c.category));
    return Array.from(s);
  }, [courses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (category !== "ALL" && c.category !== category) return false;
      if (q && !`${c.title} ${c.subtitle} ${c.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [courses, search, category]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-white">
            System Design Courses
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            8 comprehensive engineering courses with 56+ lessons and 32+ interactive quizzes.
          </p>
        </div>

        <Card className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses..."
              className="w-full rounded-lg border border-slate-800 bg-slate-950 pl-9 pr-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "ALL" ? "All Categories" : c}
              </option>
            ))}
          </select>
        </Card>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-56" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((c) => (
              <Link key={c.id} href={`/courses/${c.slug}`}>
                <Card className="p-5 h-full flex flex-col justify-between hover:border-indigo-500/40 transition">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="purple">{c.category}</Badge>
                      <div className="flex items-center gap-1.5">
                        {c.isPremium && <Badge variant="warning">PRO</Badge>}
                        <DifficultyBadge difficulty={c.difficulty} />
                      </div>
                    </div>
                    <h3 className="mt-3 text-base font-bold text-white">{c.title}</h3>
                    <p className="mt-1.5 text-xs text-slate-400">{c.subtitle}</p>
                  </div>

                  <div className="mt-5 space-y-3">
                    {c.enrollment && (
                      <div>
                        <div className="flex justify-between text-[11px] text-emerald-300 mb-1">
                          <span>Enrolled</span>
                          <span>{Math.round(c.enrollment.progressPct)}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-emerald-500"
                            style={{ width: `${c.enrollment.progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5" /> {c.lessonCount} lessons
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {c.estimatedHours}h
                      </span>
                      <span className="flex items-center gap-1 text-amber-300">
                        <Star className="h-3.5 w-3.5 fill-amber-300" />{" "}
                        {c.rating.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
