"use client";

import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, Flame, Layers, Plus } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { useToastStore } from "@/store/toast";

export interface AdminCourseRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  isPremium: boolean;
  isPublished: boolean;
  instructor?: { email: string; name?: string };
}

export interface AdminProblemRow {
  id: string;
  slug: string;
  title: string;
  kind: string;
  difficulty: string;
  category: string;
  xpReward: number;
  isPublished: boolean;
}

export interface AdminIncidentRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: string;
  xpReward: number;
  isPublished: boolean;
}

export function CoursesAdminTab({ courses }: { courses: AdminCourseRow[] }) {
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState("Distributed Systems");
  const [difficulty, setDifficulty] = useState("MEDIUM");
  const [description, setDescription] = useState("");
  const [isPremium, setIsPremium] = useState(false);

  const createCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/courses", {
        method: "POST",
        body: JSON.stringify({
          title,
          subtitle,
          category,
          difficulty,
          description,
          learningPath: "Staff Engineer Track",
          isPremium,
        }),
      });
      setTitle("");
      setSubtitle("");
      setDescription("");
      pushToast({ title: "Course created", variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
    } catch {
      pushToast({ title: "Failed to create course", variant: "error" });
    }
  };

  const toggleCourse = async (id: string) => {
    await apiFetch(`/admin/courses/${id}/toggle-publish`, { method: "PATCH" });
    void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <Card className="lg:col-span-4 p-5 space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Plus className="h-4 w-4 text-indigo-400" /> Create Course
        </h2>
        <form onSubmit={createCourse} className="space-y-3 text-xs">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Course Title"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
          />
          <input
            required
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Course Subtitle"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            />
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            >
              <option value="EASY">EASY</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HARD">HARD</option>
              <option value="EXPERT">EXPERT</option>
            </select>
          </div>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Course syllabus & objectives..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
          />
          <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isPremium}
              onChange={(e) => setIsPremium(e.target.checked)}
            />
            Pro / Premium Course
          </label>
          <Button type="submit" className="w-full">Publish Course</Button>
        </form>
      </Card>

      <Card className="lg:col-span-8 p-5 space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-indigo-400" />
          Courses ({courses.length})
        </h2>
        <div className="max-h-[460px] overflow-y-auto space-y-2 text-xs">
          {courses.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2.5"
            >
              <div>
                <div className="font-semibold text-white flex items-center gap-2">
                  {c.title}
                  {c.isPremium && <Badge variant="warning">PRO</Badge>}
                </div>
                <div className="text-[11px] text-slate-400">
                  {c.category} • {c.difficulty} • Instructor:{" "}
                  {c.instructor?.name || c.instructor?.email || "Staff"}
                </div>
              </div>
              <Button
                size="sm"
                variant={c.isPublished ? "secondary" : "primary"}
                onClick={() => toggleCourse(c.id)}
              >
                {c.isPublished ? "Published (Archive)" : "Archived (Publish)"}
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function ProblemsAdminTab({ problems }: { problems: AdminProblemRow[] }) {
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("HLD");
  const [category, setCategory] = useState("Scalability");
  const [diff, setDiff] = useState("MEDIUM");
  const [summary, setSummary] = useState("");
  const [editorial, setEditorial] = useState("");
  const [xpReward, setXpReward] = useState(180);

  const createProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/problems", {
        method: "POST",
        body: JSON.stringify({
          title,
          kind,
          difficulty: diff,
          category,
          summary,
          description: summary,
          editorial: editorial || "Reference editorial.",
          xpReward,
        }),
      });
      setTitle("");
      setSummary("");
      setEditorial("");
      pushToast({ title: "Problem created", variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
    } catch {
      pushToast({ title: "Failed to create problem", variant: "error" });
    }
  };

  const togglePublish = async (id: string) => {
    await apiFetch(`/admin/problems/${id}/toggle-publish`, { method: "PATCH" });
    void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <Card className="lg:col-span-4 p-5 space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Plus className="h-4 w-4 text-indigo-400" /> Create Problem Challenge
        </h2>
        <form onSubmit={createProblem} className="space-y-3 text-xs">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (e.g., Design Real-Time Leaderboard)"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-white"
            >
              <option value="HLD">HLD</option>
              <option value="LLD">LLD</option>
            </select>
            <select
              value={diff}
              onChange={(e) => setDiff(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-white"
            >
              <option value="EASY">EASY</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HARD">HARD</option>
              <option value="EXPERT">EXPERT</option>
            </select>
            <input
              type="number"
              value={xpReward}
              onChange={(e) => setXpReward(Number(e.target.value) || 150)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-white"
              placeholder="XP"
            />
          </div>
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
          />
          <textarea
            required
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Problem statement & constraints..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
          />
          <textarea
            rows={2}
            value={editorial}
            onChange={(e) => setEditorial(e.target.value)}
            placeholder="Official reference editorial..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
          />
          <Button type="submit" className="w-full">Publish Problem</Button>
        </form>
      </Card>

      <Card className="lg:col-span-8 p-5 space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Layers className="h-4 w-4 text-indigo-400" />
          Problems Catalog ({problems.length})
        </h2>
        <div className="max-h-[460px] overflow-y-auto space-y-2 text-xs">
          {problems.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2"
            >
              <div>
                <span className="font-semibold text-white">{p.title}</span>
                <span className="ml-2 text-slate-500 font-mono">
                  {p.kind} • {p.difficulty} • +{p.xpReward} XP
                </span>
              </div>
              <Button
                size="sm"
                variant={p.isPublished ? "secondary" : "primary"}
                onClick={() => togglePublish(p.id)}
              >
                {p.isPublished ? "Published (Archive)" : "Archived (Publish)"}
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function IncidentsAdminTab({ incidents }: { incidents: AdminIncidentRow[] }) {
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Database");
  const [difficulty, setDifficulty] = useState("MEDIUM");
  const [faultType, setFaultType] = useState("db_overload");
  const [baseRps, setBaseRps] = useState(4500);
  const [peakRps, setPeakRps] = useState(14000);
  const [summary, setSummary] = useState("");
  const [expectedRootCause, setExpectedRootCause] = useState("");

  const createIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/incidents", {
        method: "POST",
        body: JSON.stringify({
          title,
          category,
          difficulty,
          faultType,
          baseRps,
          peakRps,
          summary,
          scenarioContext: summary,
          expectedRootCause,
          effectiveActions: ["introduce_cache", "add_read_replica"],
          xpReward: 220,
        }),
      });
      setTitle("");
      setSummary("");
      setExpectedRootCause("");
      pushToast({ title: "Incident scenario published", variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
    } catch {
      pushToast({ title: "Failed to create incident", variant: "error" });
    }
  };

  const toggleIncident = async (id: string) => {
    await apiFetch(`/admin/incidents/${id}/toggle-publish`, { method: "PATCH" });
    void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <Card className="lg:col-span-4 p-5 space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Plus className="h-4 w-4 text-rose-400" /> Create Incident Scenario
        </h2>
        <form onSubmit={createIncident} className="space-y-3 text-xs">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Incident Title (e.g., Search Cluster Split-Brain)"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            />
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            >
              <option value="EASY">EASY</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HARD">HARD</option>
              <option value="EXPERT">EXPERT</option>
            </select>
          </div>
          <select
            value={faultType}
            onChange={(e) => setFaultType(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono"
          >
            <option value="db_overload">db_overload</option>
            <option value="cache_failure">cache_failure</option>
            <option value="kafka_lag">kafka_lag</option>
            <option value="traffic_spike">traffic_spike</option>
            <option value="ddos">ddos</option>
            <option value="memory_leak">memory_leak</option>
            <option value="cascading_failure">cascading_failure</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              value={baseRps}
              onChange={(e) => setBaseRps(Number(e.target.value))}
              placeholder="Base RPS"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            />
            <input
              type="number"
              value={peakRps}
              onChange={(e) => setPeakRps(Number(e.target.value))}
              placeholder="Peak RPS"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            />
          </div>
          <textarea
            required
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Incident symptom & outage briefing..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-white"
          />
          <input
            required
            value={expectedRootCause}
            onChange={(e) => setExpectedRootCause(e.target.value)}
            placeholder="Expected root cause rubric answer..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
          />
          <Button type="submit" variant="danger" className="w-full">
            Publish Incident Scenario
          </Button>
        </form>
      </Card>

      <Card className="lg:col-span-8 p-5 space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Flame className="h-4 w-4 text-rose-400" />
          Incident Scenarios ({incidents.length})
        </h2>
        <div className="max-h-[460px] overflow-y-auto space-y-2 text-xs">
          {incidents.map((inc) => (
            <div
              key={inc.id}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2.5"
            >
              <div>
                <span className="font-semibold text-white">{inc.title}</span>
                <span className="ml-2 text-slate-400 font-mono">
                  {inc.category} • {inc.difficulty} • +{inc.xpReward} XP
                </span>
              </div>
              <Button
                size="sm"
                variant={inc.isPublished ? "secondary" : "primary"}
                onClick={() => toggleIncident(inc.id)}
              >
                {inc.isPublished ? "Published (Archive)" : "Archived (Publish)"}
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
