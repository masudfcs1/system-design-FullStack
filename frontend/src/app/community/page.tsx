"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUp, Layers, Plus, Send } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { useToastStore } from "@/store/toast";

interface Discussion {
  id: string;
  title: string;
  content: string;
  tags: string[];
  upvotes: number;
  createdAt: string;
  user: { name?: string; email: string };
  comments: { id: string; content: string; createdAt: string; user: { name?: string; email: string } }[];
}

interface PublicArch {
  id: string;
  title: string;
  description?: string;
  kind: string;
  user: { name?: string; email: string };
}

export default function CommunityPage() {
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagsText, setTagsText] = useState("Scalability, Redis");
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});

  const { data: discussions = [] } = useQuery({
    queryKey: ["discussions"],
    queryFn: () => apiFetch<Discussion[]>("/discussions"),
  });

  const { data: publicArchs = [] } = useQuery({
    queryKey: ["public-architectures"],
    queryFn: () => apiFetch<PublicArch[]>("/architectures?public=true"),
  });

  const createThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      pushToast({ title: "Sign in to post discussions", variant: "warning" });
      return;
    }
    try {
      await apiFetch("/discussions", {
        method: "POST",
        body: JSON.stringify({
          title,
          content,
          tags: tagsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      setTitle("");
      setContent("");
      pushToast({ title: "Discussion published", variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["discussions"] });
    } catch {
      pushToast({ title: "Could not publish thread", variant: "error" });
    }
  };

  const upvote = async (id: string) => {
    if (!user) {
      pushToast({ title: "Sign in to upvote", variant: "warning" });
      return;
    }
    await apiFetch(`/discussions/${id}/upvote`, { method: "POST" });
    void queryClient.invalidateQueries({ queryKey: ["discussions"] });
  };

  const addReply = async (id: string) => {
    if (!user) {
      pushToast({ title: "Sign in to reply", variant: "warning" });
      return;
    }
    const text = replyMap[id];
    if (!text?.trim()) return;
    await apiFetch(`/discussions/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({ content: text }),
    });
    setReplyMap((m) => ({ ...m, [id]: "" }));
    void queryClient.invalidateQueries({ queryKey: ["discussions"] });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <div className="pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div className="font-mono text-xs uppercase tracking-[0.12em] text-blue-600 dark:text-blue-400 font-semibold mb-1.5">
              Discussions
            </div>
            <h1 className="text-3xl font-semibold tracking-[-0.025em] text-zinc-950 dark:text-white">
              Engineering Community
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Discuss architectural trade-offs, post incident takeaways, and browse public blueprints.
            </p>
          </div>

          {/* New Thread */}
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-white mb-3 flex items-center gap-2">
              <Plus className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Start an Architecture Discussion
            </h2>
            <form onSubmit={createThread} className="space-y-3 text-xs">
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Topic title (e.g., Consistent Hashing vs Range Partitioning for Chat)"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
              />
              <textarea
                required
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share your design reasoning, bottlenecks, or question..."
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="Tags comma-separated"
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 text-zinc-700 dark:text-zinc-300 w-60 focus:border-blue-500 focus:outline-none"
                />
                <Button type="submit" size="sm">
                  Publish Thread
                </Button>
              </div>
            </form>
          </Card>

          {/* Threads */}
          <div className="space-y-4">
            {discussions.map((d) => (
              <Card key={d.id} className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
                      {d.title}
                    </h3>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      by {d.user?.name || d.user?.email} ·{" "}
                      {new Date(d.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => upvote(d.id)}
                    className="flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1 text-xs font-mono text-blue-600 dark:text-blue-400 hover:border-blue-500 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" /> {d.upvotes}
                  </button>
                </div>

                <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {d.content}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(d.tags || []).map((t) => (
                    <Badge key={t} variant="info">
                      {t}
                    </Badge>
                  ))}
                </div>

                {d.comments?.length > 0 && (
                  <div className="space-y-2 border-t border-zinc-200 dark:border-zinc-800 pt-3">
                    {d.comments.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-lg bg-zinc-50 dark:bg-zinc-900/70 p-2.5 text-xs"
                      >
                        <span className="font-semibold text-zinc-950 dark:text-white">
                          {c.user?.name || c.user?.email}:{" "}
                        </span>
                        <span className="text-zinc-600 dark:text-zinc-300">
                          {c.content}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    value={replyMap[d.id] || ""}
                    onChange={(e) =>
                      setReplyMap((m) => ({ ...m, [d.id]: e.target.value }))
                    }
                    placeholder="Write a reply..."
                    className="flex-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 text-xs text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
                  />
                  <Button size="sm" variant="outline" onClick={() => addReply(d.id)}>
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Public Solution Gallery */}
        <div className="lg:col-span-4 space-y-4">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
            <Layers className="h-4 w-4 text-zinc-500" />
            Public Solution Gallery
          </h2>
          {publicArchs.map((a) => (
            <Card key={a.id} className="p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <Badge variant="info">{a.kind}</Badge>
                <span className="text-[11px] text-zinc-500">
                  by {a.user?.name || a.user?.email}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                {a.title}
              </h3>
              {a.description && (
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  {a.description}
                </p>
              )}
            </Card>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
