"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Edge, Node } from "@xyflow/react";
import { FolderGit2, Plus } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { ArchitectureStudio } from "@/components/studio/ArchitectureStudio";
import { Button } from "@/components/ui/primitives";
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
      position: { x: 60, y: 170 },
      data: { componentType: "client", label: "Web & Mobile Client", icon: "MonitorSmartphone", color: "#38bdf8", config: { protocol: "HTTPS" } },
    },
    {
      id: "gw1",
      type: "systemNode",
      position: { x: 290, y: 170 },
      data: { componentType: "api-gateway", label: "API Gateway", icon: "Network", color: "#818cf8", config: { rateLimitRps: 5000, replicas: 2 } },
    },
    {
      id: "app1",
      type: "systemNode",
      position: { x: 520, y: 170 },
      data: { componentType: "app-server", label: "Core Go Service", icon: "Cpu", color: "#6366f1", config: { replicas: 3 } },
    },
    {
      id: "red1",
      type: "systemNode",
      position: { x: 760, y: 70 },
      data: { componentType: "redis", label: "Redis Cache", icon: "Flame", color: "#ef4444", config: { cacheStrategy: "Cache-Aside (Lazy)", evictionPolicy: "allkeys-lru", replication: true } },
    },
    {
      id: "db1",
      type: "systemNode",
      position: { x: 760, y: 260 },
      data: { componentType: "postgresql", label: "PostgreSQL HA", icon: "Database", color: "#3b82f6", config: { replication: true, readReplicas: 2 } },
    },
  ],
  edges: [
    { id: "e1", source: "c1", target: "gw1", animated: true, label: "HTTPS" },
    { id: "e2", source: "gw1", target: "app1", animated: true, label: "gRPC" },
    { id: "e3", source: "app1", target: "red1", animated: true, label: "RESP" },
    { id: "e4", source: "app1", target: "db1", animated: true, label: "SQL" },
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
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="px-3 py-2 bg-[#070b14] flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5 shrink-0">
            <FolderGit2 className="h-3.5 w-3.5 text-indigo-400" />
            Blueprints:
          </span>
          <Button variant="ghost" size="sm" onClick={newBlank}>
            <Plus className="h-3.5 w-3.5" /> New Canvas
          </Button>
          {hldArchs.map((a) => (
            <button
              key={a.id}
              onClick={() => loadArch(a)}
              className={`rounded-lg px-2.5 py-1 text-xs border transition shrink-0 cursor-pointer ${
                selectedId === a.id
                  ? "border-indigo-500/60 bg-indigo-500/15 text-indigo-200"
                  : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700"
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
