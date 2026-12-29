"use client";

import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Bot, CreditCard, LifeBuoy, Megaphone, Save, Tag } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { useToastStore } from "@/store/toast";

export interface AIConfigRow {
  id: string;
  key: string;
  provider: string;
  modelName: string;
  systemPrompt: string;
  dailyLimitPerUsr: number;
  isEnabled: boolean;
}

export interface AIUsageRow {
  id: string;
  provider: string;
  modelName: string;
  feature: string;
  promptTokens: number;
  outputTokens: number;
  costCents: number;
  status: string;
  createdAt: string;
}

const inputCls =
  "w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none";

export function AIManagementTab({
  configs,
  usageLogs,
}: {
  configs: AIConfigRow[];
  usageLogs: AIUsageRow[];
}) {
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();
  const [edits, setEdits] = useState<Record<string, AIConfigRow>>({});

  const getRow = (cfg: AIConfigRow) => edits[cfg.key] || cfg;

  const setField = (cfg: AIConfigRow, patch: Partial<AIConfigRow>) => {
    setEdits((prev) => ({
      ...prev,
      [cfg.key]: { ...getRow(cfg), ...patch },
    }));
  };

  const saveConfig = async (cfg: AIConfigRow) => {
    const row = getRow(cfg);
    try {
      await apiFetch(`/admin/ai-configs/${cfg.key}`, {
        method: "PUT",
        body: JSON.stringify({
          provider: row.provider,
          modelName: row.modelName,
          systemPrompt: row.systemPrompt,
          dailyLimitPerUsr: row.dailyLimitPerUsr,
          isEnabled: row.isEnabled,
        }),
      });
      pushToast({ title: `Saved AI config: ${cfg.key}`, variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
    } catch {
      pushToast({ title: "Failed to save AI config", variant: "error" });
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <div className="xl:col-span-7 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
          <Bot className="h-4 w-4 text-zinc-500" />
          AI Models, Prompts &amp; Usage Limits
        </h2>
        {configs.map((cfg) => {
          const row = getRow(cfg);
          return (
            <Card key={cfg.id} className="p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-blue-600 dark:text-blue-400 text-sm">
                  {cfg.key}
                </span>
                <label className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={row.isEnabled}
                    onChange={(e) => setField(cfg, { isEnabled: e.target.checked })}
                  />
                  Enabled
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="text-zinc-500 block mb-1">Provider</label>
                  <select
                    value={row.provider}
                    onChange={(e) => setField(cfg, { provider: e.target.value })}
                    className={inputCls}
                  >
                    <option value="DETERMINISTIC">DETERMINISTIC</option>
                    <option value="OPENAI">OPENAI</option>
                    <option value="GEMINI">GEMINI</option>
                  </select>
                </div>
                <div>
                  <label className="text-zinc-500 block mb-1">Model Name</label>
                  <input
                    value={row.modelName}
                    onChange={(e) => setField(cfg, { modelName: e.target.value })}
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className="text-zinc-500 block mb-1">Daily Limit/User</label>
                  <input
                    type="number"
                    value={row.dailyLimitPerUsr}
                    onChange={(e) =>
                      setField(cfg, { dailyLimitPerUsr: Number(e.target.value) || 10 })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className="text-zinc-500 block mb-1">System Prompt</label>
                <textarea
                  rows={2}
                  value={row.systemPrompt}
                  onChange={(e) => setField(cfg, { systemPrompt: e.target.value })}
                  className={inputCls}
                />
              </div>
              <Button size="sm" onClick={() => saveConfig(cfg)}>
                <Save className="h-3.5 w-3.5" /> Save Configuration
              </Button>
            </Card>
          );
        })}
      </div>

      <Card className="xl:col-span-5 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
          AI Usage &amp; Cost Telemetry
        </h2>
        {usageLogs.length === 0 ? (
          <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            No external OpenAI/Gemini calls logged yet. Platform is safely operating in transparent Deterministic Analyzer mode unless API keys are configured.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 max-h-[420px] overflow-y-auto text-xs">
            {usageLogs.map((l) => (
              <div
                key={l.id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-mono text-zinc-900 dark:text-zinc-100">
                    {l.provider} · {l.modelName}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {l.feature} · {l.promptTokens + l.outputTokens} tokens
                  </div>
                </div>
                <Badge variant={l.status === "SUCCESS" ? "success" : "danger"}>
                  {l.status}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export function PlatformManagementTab({
  coupons,
  announcements,
  tickets,
  payments,
}: {
  coupons: { id: string; code: string; discountPct: number; usedCount: number; maxUses: number; isActive: boolean }[];
  announcements: { id: string; title: string; message: string; severity: string; isActive: boolean }[];
  tickets: { id: string; subject: string; message: string; status: string; priority: string; adminNote?: string; user?: { email: string } }[];
  payments: { id: string; amountCents: number; currency: string; status: string; description: string; createdAt: string; user?: { email: string } }[];
}) {
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [couponCode, setCouponCode] = useState("");
  const [couponPct, setCouponPct] = useState(20);
  const [annTitle, setAnnTitle] = useState("");
  const [annMsg, setAnnMsg] = useState("");
  const [ticketNotes, setTicketNotes] = useState<Record<string, string>>({});

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/admin/coupons", {
      method: "POST",
      body: JSON.stringify({ code: couponCode, discountPct: couponPct, maxUses: 200 }),
    });
    setCouponCode("");
    pushToast({ title: "Coupon created", variant: "success" });
    void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
  };

  const toggleCoupon = async (id: string) => {
    await apiFetch(`/admin/coupons/${id}/toggle`, { method: "PATCH" });
    void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
  };

  const createAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/admin/announcements", {
      method: "POST",
      body: JSON.stringify({ title: annTitle, message: annMsg, severity: "INFO" }),
    });
    setAnnTitle("");
    setAnnMsg("");
    pushToast({ title: "Announcement published", variant: "success" });
    void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
  };

  const toggleAnnouncement = async (id: string) => {
    await apiFetch(`/admin/announcements/${id}/toggle`, { method: "PATCH" });
    void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
  };

  const updateTicket = async (id: string, status: string) => {
    await apiFetch(`/admin/tickets/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status, adminNote: ticketNotes[id] || "" }),
    });
    pushToast({ title: `Ticket marked ${status}`, variant: "success" });
    void queryClient.invalidateQueries({ queryKey: ["admin-content"] });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
            <Tag className="h-4 w-4 text-zinc-500" /> Coupons &amp; Promotions
          </h2>
          <form onSubmit={createCoupon} className="flex gap-2 text-xs">
            <input
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="COUPON25"
              className={`${inputCls} flex-1 uppercase font-mono`}
            />
            <input
              type="number"
              value={couponPct}
              onChange={(e) => setCouponPct(Number(e.target.value))}
              className="w-20 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-950 dark:text-white"
            />
            <Button type="submit" size="sm">
              Create
            </Button>
          </form>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between py-2.5 font-mono"
              >
                <div>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">
                    {c.code}
                  </span>{" "}
                  <span className="text-zinc-500">
                    ({c.discountPct}% OFF · {c.usedCount}/{c.maxUses})
                  </span>
                </div>
                <Button
                  size="sm"
                  variant={c.isActive ? "secondary" : "outline"}
                  onClick={() => toggleCoupon(c.id)}
                >
                  {c.isActive ? "Active" : "Paused"}
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-amber-500" /> Global Announcements
          </h2>
          <form onSubmit={createAnnouncement} className="space-y-2 text-xs">
            <input
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Announcement title"
              className={inputCls}
            />
            <input
              required
              value={annMsg}
              onChange={(e) => setAnnMsg(e.target.value)}
              placeholder="Message shown on learner dashboards..."
              className={inputCls}
            />
            <Button type="submit" size="sm">
              Publish Announcement
            </Button>
          </form>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-2 py-2.5"
              >
                <div>
                  <div className="font-semibold text-zinc-950 dark:text-white">
                    {a.title}
                  </div>
                  <p className="text-zinc-500 text-[11px]">{a.message}</p>
                </div>
                <Button
                  size="sm"
                  variant={a.isActive ? "secondary" : "outline"}
                  onClick={() => toggleAnnouncement(a.id)}
                >
                  {a.isActive ? "Live" : "Hidden"}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
            <LifeBuoy className="h-4 w-4 text-blue-600 dark:text-blue-400" /> Support Tickets ({tickets.length})
          </h2>
          <div className="space-y-3 text-xs">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-zinc-950 dark:text-white">
                    {t.subject}
                  </span>
                  <Badge
                    variant={
                      t.status === "RESOLVED"
                        ? "success"
                        : t.status === "IN_PROGRESS"
                        ? "warning"
                        : "info"
                    }
                  >
                    {t.status}
                  </Badge>
                </div>
                <p className="text-zinc-600 dark:text-zinc-400">{t.message}</p>
                <div className="text-[10px] text-zinc-500">From: {t.user?.email}</div>
                <div className="flex gap-2">
                  <input
                    value={ticketNotes[t.id] ?? t.adminNote ?? ""}
                    onChange={(e) =>
                      setTicketNotes((n) => ({ ...n, [t.id]: e.target.value }))
                    }
                    placeholder="Admin resolution note..."
                    className={`${inputCls} flex-1`}
                  />
                  <select
                    value={t.status}
                    onChange={(e) => updateTicket(t.id, e.target.value)}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2 py-1 text-xs text-zinc-900 dark:text-zinc-100"
                  >
                    {["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> Recent Payments &amp; Billing
          </h2>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
            {payments.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between py-2.5"
              >
                <div>
                  <div className="font-semibold text-zinc-950 dark:text-white">
                    {p.description}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {p.user?.email} · {new Date(p.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="text-right font-mono">
                  <div className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    ${(p.amountCents / 100).toFixed(2)}
                  </div>
                  <div className="text-[10px] text-zinc-500">{p.status}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
