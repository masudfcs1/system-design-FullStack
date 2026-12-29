"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Edge, Node } from "@xyflow/react";
import { FolderGit2, Plus } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { ArchitectureStudio } from "@/components/studio/ArchitectureStudio";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

interface SavedArch {
  id: string;
  title: string;
  kind: "HLD" | "LLD";
  nodes: Node[];
  edges: Edge[];
}

const STARTER_TEMPLATE: { nodes: Node[]; edges: Edge[] } = {
  nodes: [
    {
      id: "c1",
      type: "systemNode",
      position: { x: 48, y: 160 },
      data: {
        componentType: "client",
        label: "Web & Mobile Client",
        icon: "MonitorSmartphone",
        color: "#0284c7",
        config: { protocol: "HTTPS" },
      },
    },
    {
      id: "gw1",
      type: "systemNode",
      position: { x: 288, y: 160 },
      data: {
        componentType: "api-gateway",
        label: "API Gateway",
        icon: "Network",
        color: "#2563eb",
        config: { rateLimitRps: 18000, replicas: 2 },
      },
    },
    {
      id: "app1",
      type: "systemNode",
      position: { x: 528, y: 160 },
      data: {
        componentType: "app-server",
        label: "Core Go Service",
        icon: "Cpu",
        color: "#4f46e5",
        config: { replicas: 3 },
      },
    },
    {
      id: "red1",
      type: "systemNode",
      position: { x: 784, y: 80 },
      data: {
        componentType: "redis",
        label: "Redis Cache",
        icon: "Flame",
        color: "#ea580c",
        config: {
          cacheStrategy: "Cache-Aside (Lazy)",
          evictionPolicy: "allkeys-lru",
          replication: true,
        },
      },
    },
    {
      id: "db1",
      type: "systemNode",
      position: { x: 784, y: 240 },
      data: {
        componentType: "postgresql",
        label: "PostgreSQL HA",
        icon: "Database",
        color: "#2563eb",
        config: { replication: true, readReplicas: 2 },
      },
    },
  ],
  edges: [
    { id: "e1", source: "c1", target: "gw1", type: "smoothstep", animated: true, label: "HTTPS" },
    { id: "e2", source: "gw1", target: "app1", type: "smoothstep", animated: true, label: "gRPC" },
    { id: "e3", source: "app1", target: "red1", type: "smoothstep", animated: true, label: "RESP" },
    { id: "e4", source: "app1", target: "db1", type: "smoothstep", animated: true, label: "SQL" },
  ],
};

export default function HLDStudioPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState("Scalable Web Architecture");
  const [nodes, setNodes] = useState<Node[]>(STARTER_TEMPLATE.nodes);
  const [edges, setEdges] = useState<Edge[]>(STARTER_TEMPLATE.edges);

  const { data: myArchs = [] } = useQuery({
    queryKey: ["my-architectures", user?.id],
    queryFn: () => apiFetch<SavedArch[]>("/architectures"),
    enabled: Boolean(user),
  });

  const hldArchs = myArchs.filter((a) => a.kind !== "LLD");

  const loadArch = (a: SavedArch) => {
    setSelectedId(a.id);
    setTitle(a.title);
    setNodes(Array.isArray(a.nodes) ? a.nodes : []);
    setEdges(Array.isArray(a.edges) ? a.edges : []);
  };

  const newBlank = () => {
    setSelectedId(null);
    setTitle("New HLD Blueprint");
    setNodes([]);
    setEdges([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b] text-zinc-950 dark:text-zinc-50">
      <Navbar />
      <div className="px-4 py-2 bg-white dark:bg-[#0d0d10] flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 shrink-0">
            <FolderGit2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            Blueprints:
          </span>
          <button
            type="button"
            onClick={newBlank}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New Canvas
          </button>
          {hldArchs.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => loadArch(a)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium border transition-colors shrink-0 cursor-pointer ${
                selectedId === a.id
                  ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                  : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
              }`}
            >
              {a.title}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 p-2">
        <ArchitectureStudio
          mode="HLD"
          architectureId={selectedId}
          initialTitle={title}
          initialNodes={nodes}
          initialEdges={edges}
          onSaved={(id) => {
            setSelectedId(id);
            void queryClient.invalidateQueries({ queryKey: ["my-architectures"] });
          }}
        />
      </div>
    </div>
  );
}
