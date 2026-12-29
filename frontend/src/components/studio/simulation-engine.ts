import { Edge, Node } from "@xyflow/react";

export type LoadProfileId = "normal" | "peak" | "spike" | "chaos";

export interface LoadProfile {
  id: LoadProfileId;
  label: string;
  shortLabel: string;
  targetRps: number;
  description: string;
}

export const LOAD_PROFILES: LoadProfile[] = [
  {
    id: "normal",
    label: "Normal · 2.5k RPS",
    shortLabel: "Normal (2.5k)",
    targetRps: 2500,
    description: "Steady daytime production traffic",
  },
  {
    id: "peak",
    label: "Peak · 15k RPS",
    shortLabel: "Peak (15k)",
    targetRps: 15000,
    description: "High-concurrency rush-hour load",
  },
  {
    id: "spike",
    label: "Spike · 45k RPS",
    shortLabel: "Spike (45k)",
    targetRps: 45000,
    description: "Flash-sale 18x traffic surge",
  },
  {
    id: "chaos",
    label: "Chaos · Node Fault",
    shortLabel: "Chaos Fault",
    targetRps: 15000,
    description: "Peak load with simulated cache/node degradation",
  },
];

export type NodeHealth = "healthy" | "degraded" | "critical" | "idle";

export interface NodeSimMetric {
  nodeId: string;
  label: string;
  componentType: string;
  rps: number;
  capacityRps: number;
  utilizationPct: number;
  latencyMs: number;
  errorRatePct: number;
  health: NodeHealth;
  estimatedMonthlyCost: number;
  note?: string;
}

export interface EdgeSimMetric {
  edgeId: string;
  rps: number;
  health: NodeHealth;
  active: boolean;
}

export interface RunTraceLog {
  id: string;
  timestamp: string;
  level: "INFO" | "WARN" | "ERROR" | "PASS";
  source: string;
  nodeId?: string;
  message: string;
}

export interface StudioRunResult {
  mode: "HLD" | "LLD";
  profile: LoadProfile;
  timestamp: string;
  status: "HEALTHY" | "DEGRADED" | "CRITICAL";
  totalIncomingRps: number;
  effectiveThroughputRps: number;
  endToEndLatencyMs: number;
  errorRatePct: number;
  availabilityPct: number;
  estimatedMonthlyCost: number;
  activeNodes: number;
  orphanNodes: number;
  bottleneckNodeId: string | null;
  bottleneckLabel: string | null;
  nodeMetrics: Record<string, NodeSimMetric>;
  edgeMetrics: Record<string, EdgeSimMetric>;
  logs: RunTraceLog[];
  recommendations: { id: string; nodeId?: string; title: string; detail: string; severity: "error" | "warning" | "info" }[];
}

const ENTRY_TYPES = new Set([
  "client",
  "mobile-client",
  "web-client",
  "browser",
  "dns",
  "cdn",
  "edge",
  "load-balancer",
  "api-gateway",
]);

const CACHE_TYPES = new Set([
  "redis",
  "memcached",
  "cache",
  "cdn",
  "elasticache",
]);

const DB_TYPES = new Set([
  "postgresql",
  "mysql",
  "database",
  "mongodb",
  "cassandra",
  "dynamodb",
  "cockroachdb",
  "clickhouse",
  "elasticsearch",
  "opensearch",
  "sql-db",
  "nosql-db",
]);

const QUEUE_TYPES = new Set([
  "kafka",
  "rabbitmq",
  "sqs",
  "message-queue",
  "event-bus",
  "pubsub",
]);

function getBaseCapacityAndCost(type: string, cfg: Record<string, unknown>): {
  baseCapacity: number;
  baseLatencyMs: number;
  monthlyCost: number;
} {
  const t = type.toLowerCase();
  const replicas = Math.max(1, Number(cfg.replicas ?? 1) || 1);
  const readReplicas = Math.max(0, Number(cfg.readReplicas ?? 0) || 0);
  const hasReplication = Boolean(cfg.replication || cfg.multiAz || cfg.multiRegion);
  const hasSharding = Boolean(cfg.sharding || Number(cfg.shards ?? 0) > 1);
  const rateLimit = Number(cfg.rateLimitRps ?? 0) || 0;

  if (t.includes("client") || t.includes("browser") || t.includes("mobile")) {
    return { baseCapacity: 500000, baseLatencyMs: 6, monthlyCost: 0 };
  }
  if (t.includes("dns") || t.includes("cdn") || t.includes("waf")) {
    return { baseCapacity: 250000, baseLatencyMs: 8, monthlyCost: 140 };
  }
  if (t.includes("load-balancer") || t.includes("lb")) {
    return {
      baseCapacity: 80000 * (hasReplication ? 1.5 : 1),
      baseLatencyMs: 4,
      monthlyCost: 110 * (hasReplication ? 2 : 1),
    };
  }
  if (t.includes("gateway")) {
    const cap = rateLimit > 0 ? rateLimit * Math.max(1, replicas) : 14000 * replicas;
    return { baseCapacity: cap, baseLatencyMs: 9, monthlyCost: 160 * replicas };
  }
  if (CACHE_TYPES.has(t) || t.includes("redis") || t.includes("cache")) {
    const mult = (hasReplication ? 1.8 : 1) * (hasSharding ? 2.5 : 1) * replicas;
    return { baseCapacity: 45000 * mult, baseLatencyMs: 2.5, monthlyCost: 220 * Math.ceil(mult) };
  }
  if (QUEUE_TYPES.has(t) || t.includes("kafka") || t.includes("queue")) {
    const partitions = Math.max(1, Number(cfg.partitions ?? 6) || 6);
    return {
      baseCapacity: 12000 * Math.min(partitions, 24),
      baseLatencyMs: 6,
      monthlyCost: 340 + partitions * 12,
    };
  }
  if (DB_TYPES.has(t) || t.includes("postgres") || t.includes("sql") || t.includes("mongo") || t.includes("db")) {
    const readBoost = 1 + readReplicas * 0.85;
    const shardBoost = hasSharding ? 3.2 : 1;
    const haBoost = hasReplication ? 1.25 : 1;
    const cap = 4200 * readBoost * shardBoost * haBoost;
    const cost = 420 * (1 + readReplicas) * (hasReplication ? 1.5 : 1) * (hasSharding ? 2 : 1);
    return { baseCapacity: cap, baseLatencyMs: 14, monthlyCost: Math.round(cost) };
  }
  if (t.includes("object") || t.includes("s3") || t.includes("blob") || t.includes("storage")) {
    return { baseCapacity: 90000, baseLatencyMs: 18, monthlyCost: 95 };
  }
  if (t.includes("metric") || t.includes("log") || t.includes("trace") || t.includes("prom") || t.includes("monitor")) {
    return { baseCapacity: 120000, baseLatencyMs: 3, monthlyCost: 180 };
  }
  // App / microservice / worker / compute
  return {
    baseCapacity: 5500 * replicas,
    baseLatencyMs: 16,
    monthlyCost: 145 * replicas,
  };
}

function nowTimeStr(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

export function runStudioSimulation(
  mode: "HLD" | "LLD",
  nodes: Node[],
  edges: Edge[],
  profileId: LoadProfileId = "normal"
): StudioRunResult {
  const profile = LOAD_PROFILES.find((p) => p.id === profileId) || LOAD_PROFILES[0];
  const ts = nowTimeStr();

  if (mode === "LLD") {
    return runLldExecution(nodes, edges, profile, ts);
  }

  // Filter out visual-only nodes (annotations, groups)
  const activeGraphNodes = nodes.filter(
    (n) => n.type !== "annotation" && n.type !== "group"
  );

  const logs: RunTraceLog[] = [];
  const recommendations: StudioRunResult["recommendations"] = [];
  const nodeMetrics: Record<string, NodeSimMetric> = {};
  const edgeMetrics: Record<string, EdgeSimMetric> = {};

  if (activeGraphNodes.length === 0) {
    return {
      mode: "HLD",
      profile,
      timestamp: ts,
      status: "DEGRADED",
      totalIncomingRps: 0,
      effectiveThroughputRps: 0,
      endToEndLatencyMs: 0,
      errorRatePct: 0,
      availabilityPct: 100,
      estimatedMonthlyCost: 0,
      activeNodes: 0,
      orphanNodes: 0,
      bottleneckNodeId: null,
      bottleneckLabel: null,
      nodeMetrics,
      edgeMetrics,
      logs: [
        {
          id: "empty-1",
          timestamp: ts,
          level: "WARN",
          source: "runner",
          message: "Canvas has no system components. Add nodes or load a template to run.",
        },
      ],
      recommendations: [
        {
          id: "rec-empty",
          title: "Empty Topology",
          detail: "Drag components from the left palette or open Templates to get started.",
          severity: "info",
        },
      ],
    };
  }

  const nodeMap = new Map<string, Node>(activeGraphNodes.map((n) => [n.id, n]));
  const outgoing = new Map<string, Edge[]>();
  const inDegree = new Map<string, number>();

  for (const n of activeGraphNodes) {
    outgoing.set(n.id, []);
    inDegree.set(n.id, 0);
  }
  for (const e of edges) {
    if (nodeMap.has(e.source) && nodeMap.has(e.target)) {
      outgoing.get(e.source)!.push(e);
      inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
    }
  }

  // Pick entry nodes: clients/zero-in-degree nodes
  let entryIds = activeGraphNodes
    .filter((n) => {
      const t = String(n.data?.componentType || "").toLowerCase();
      return ENTRY_TYPES.has(t) && (inDegree.get(n.id) || 0) === 0;
    })
    .map((n) => n.id);

  if (entryIds.length === 0) {
    entryIds = activeGraphNodes
      .filter((n) => (inDegree.get(n.id) || 0) === 0)
      .map((n) => n.id);
  }
  if (entryIds.length === 0) {
    entryIds = [activeGraphNodes[0].id];
  }

  logs.push({
    id: "start",
    timestamp: ts,
    level: "INFO",
    source: "simulator",
    message: `Starting ${profile.label} run from ${entryIds.length} entry point(s) across ${activeGraphNodes.length} components.`,
  });

  // Propagate traffic with bounded BFS (prevents infinite loops on cycles)
  const rpsAtNode = new Map<string, number>();
  const visitedDepth = new Map<string, number>();
  const queue: { id: string; rps: number; depth: number }[] = [];

  const rpsPerEntry = profile.targetRps / entryIds.length;
  for (const id of entryIds) {
    rpsAtNode.set(id, rpsPerEntry);
    visitedDepth.set(id, 0);
    queue.push({ id, rps: rpsPerEntry, depth: 0 });
  }

  let hasCycleWarning = false;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.depth > 14) {
      hasCycleWarning = true;
      continue;
    }

    const outEdges = outgoing.get(cur.id) || [];
    if (outEdges.length === 0) continue;

    // Check if sibling targets include a cache + database -> cache offloads DB traffic!
    const cacheTargets = outEdges.filter((e) => {
      const targetNode = nodeMap.get(e.target);
      const t = String(targetNode?.data?.componentType || "").toLowerCase();
      return CACHE_TYPES.has(t) || t.includes("redis") || t.includes("cache");
    });
    const dbTargets = outEdges.filter((e) => {
      const targetNode = nodeMap.get(e.target);
      const t = String(targetNode?.data?.componentType || "").toLowerCase();
      return DB_TYPES.has(t) || t.includes("postgres") || t.includes("sql") || t.includes("db");
    });

    const hasCacheBypass = cacheTargets.length > 0 && dbTargets.length > 0;
    const cacheHitRatio = profile.id === "chaos" ? 0.15 : 0.82;

    for (const edge of outEdges) {
      const targetNode = nodeMap.get(edge.target);
      if (!targetNode) continue;
      const targetType = String(targetNode.data?.componentType || "").toLowerCase();

      let edgeRps = cur.rps / outEdges.length;

      if (hasCacheBypass) {
        if (CACHE_TYPES.has(targetType) || targetType.includes("redis") || targetType.includes("cache")) {
          edgeRps = cur.rps / cacheTargets.length;
        } else if (DB_TYPES.has(targetType) || targetType.includes("postgres") || targetType.includes("sql") || targetType.includes("db")) {
          // Only cache misses + writes hit DB
          edgeRps = (cur.rps * (1 - cacheHitRatio)) / dbTargets.length;
        } else {
          edgeRps = cur.rps / Math.max(1, outEdges.length - cacheTargets.length);
        }
      } else if (outEdges.length === 1) {
        edgeRps = cur.rps;
      }

      const prevEdge = edgeMetrics[edge.id];
      const nextEdgeRps = Math.round((prevEdge?.rps || 0) + edgeRps);
      edgeMetrics[edge.id] = {
        edgeId: edge.id,
        rps: nextEdgeRps,
        health: "healthy",
        active: nextEdgeRps > 0,
      };

      const prevTargetRps = rpsAtNode.get(edge.target) || 0;
      const nextTargetRps = prevTargetRps + edgeRps;
      rpsAtNode.set(edge.target, nextTargetRps);

      const prevDepth = visitedDepth.get(edge.target);
      if (prevDepth === undefined || cur.depth + 1 < prevDepth) {
        visitedDepth.set(edge.target, cur.depth + 1);
        queue.push({ id: edge.target, rps: edgeRps, depth: cur.depth + 1 });
      }
    }
  }

  if (hasCycleWarning) {
    logs.push({
      id: "cycle-warn",
      timestamp: ts,
      level: "WARN",
      source: "graph",
      message: "Detected cyclic request loop — capped hop propagation at depth 14.",
    });
  }

  // Evaluate each node's utilization, latency, errors, and cost
  let totalCost = 0;
  let maxUtil = 0;
  let bottleneckNodeId: string | null = null;
  let bottleneckLabel: string | null = null;
  let worstErrorRate = 0;
  let pathLatencySum = 0;
  let activeCount = 0;
  let orphanCount = 0;

  for (const n of activeGraphNodes) {
    const d = (n.data || {}) as Record<string, unknown>;
    const label = String(d.label || n.id);
    const compType = String(d.componentType || "app-server");
    const cfg = (d.config || {}) as Record<string, unknown>;
    const { baseCapacity, baseLatencyMs, monthlyCost } = getBaseCapacityAndCost(compType, cfg);
    totalCost += monthlyCost;

    const incoming = Math.round(rpsAtNode.get(n.id) || 0);
    if (incoming === 0) {
      orphanCount++;
      nodeMetrics[n.id] = {
        nodeId: n.id,
        label,
        componentType: compType,
        rps: 0,
        capacityRps: Math.round(baseCapacity),
        utilizationPct: 0,
        latencyMs: 0,
        errorRatePct: 0,
        health: "idle",
        estimatedMonthlyCost: monthlyCost,
        note: "Not connected to active traffic path",
      };
      continue;
    }

    activeCount++;
    // Chaos mode injects severe stress on single-instance caches or primary DBs
    let effectiveCap = baseCapacity;
    let chaosNote: string | undefined;
    const isChaosTarget =
      profile.id === "chaos" &&
      (compType.toLowerCase().includes("redis") ||
        compType.toLowerCase().includes("cache") ||
        (DB_TYPES.has(compType.toLowerCase()) && !cfg.replication));

    if (isChaosTarget) {
      effectiveCap = baseCapacity * 0.35;
      chaosNote = "Chaos fault active: degraded throughput & cache eviction";
    }

    const util = Math.min(180, Math.round((incoming / Math.max(1, effectiveCap)) * 100));
    let latency = baseLatencyMs;
    let errRate = 0.02;
    let health: NodeHealth = "healthy";

    if (util > 100) {
      health = "critical";
      latency = Math.round(baseLatencyMs * (4 + (util - 100) * 0.18));
      errRate = Math.min(48, Number(((util - 95) * 0.45).toFixed(2)));
    } else if (util > 75) {
      health = "degraded";
      latency = Math.round(baseLatencyMs * (1.8 + (util - 75) * 0.08));
      errRate = Number(((util - 75) * 0.12).toFixed(2));
    } else {
      latency = Math.round(baseLatencyMs * (1 + util * 0.004));
    }

    if (util > maxUtil) {
      maxUtil = util;
      bottleneckNodeId = n.id;
      bottleneckLabel = label;
    }
    if (errRate > worstErrorRate) worstErrorRate = errRate;
    pathLatencySum += latency;

    nodeMetrics[n.id] = {
      nodeId: n.id,
      label,
      componentType: compType,
      rps: incoming,
      capacityRps: Math.round(effectiveCap),
      utilizationPct: util,
      latencyMs: latency,
      errorRatePct: errRate,
      health,
      estimatedMonthlyCost: monthlyCost,
      note: chaosNote,
    };

    if (health === "critical") {
      logs.push({
        id: `crit-${n.id}`,
        timestamp: ts,
        level: "ERROR",
        source: label,
        nodeId: n.id,
        message: `Saturated at ${util}% (${incoming.toLocaleString()} / ${Math.round(effectiveCap).toLocaleString()} RPS) · p95 ${latency}ms · ${errRate}% errors.`,
      });
      recommendations.push({
        id: `fix-${n.id}`,
        nodeId: n.id,
        title: `Scale or offload ${label}`,
        detail: DB_TYPES.has(compType.toLowerCase())
          ? "Add a Redis cache tier in front or increase Read Replicas / enable Sharding in Inspector."
          : "Increase replicas or add a load balancer / async queue buffer to absorb traffic.",
        severity: "error",
      });
    } else if (health === "degraded") {
      logs.push({
        id: `warn-${n.id}`,
        timestamp: ts,
        level: "WARN",
        source: label,
        nodeId: n.id,
        message: `High utilization (${util}%) · p95 elevated to ${latency}ms.`,
      });
      recommendations.push({
        id: `warn-fix-${n.id}`,
        nodeId: n.id,
        title: `Headroom tightening on ${label}`,
        detail: "Consider adding +1 replica or enabling multi-AZ failover before peak load.",
        severity: "warning",
      });
    }
  }

  // Update edge health based on target node health
  for (const e of edges) {
    const em = edgeMetrics[e.id];
    const targetMetric = nodeMetrics[e.target];
    if (em && targetMetric) {
      em.health = targetMetric.health;
    } else if (!em) {
      edgeMetrics[e.id] = { edgeId: e.id, rps: 0, health: "idle", active: false };
    }
  }

  if (orphanCount > 0) {
    logs.push({
      id: "orphans",
      timestamp: ts,
      level: "WARN",
      source: "topology",
      message: `${orphanCount} component(s) are disconnected from the active request path.`,
    });
  }

  // Compute realistic end-to-end latency (scaled by average depth so parallel branches don't double-count)
  const maxDepth = Math.max(1, ...Array.from(visitedDepth.values()));
  const avgNodeLatency = activeCount > 0 ? pathLatencySum / activeCount : 0;
  const endToEndLatencyMs = Math.round(avgNodeLatency * Math.min(maxDepth + 1, activeCount));
  const effectiveThroughputRps = Math.round(profile.targetRps * (1 - worstErrorRate / 100));
  const availabilityPct = Number(Math.max(50, 100 - worstErrorRate).toFixed(2));

  const status: StudioRunResult["status"] =
    worstErrorRate >= 5 || maxUtil > 100
      ? "CRITICAL"
      : worstErrorRate >= 0.5 || maxUtil > 75 || orphanCount > 0
      ? "DEGRADED"
      : "HEALTHY";

  logs.push({
    id: "summary",
    timestamp: ts,
    level: status === "HEALTHY" ? "PASS" : status === "DEGRADED" ? "WARN" : "ERROR",
    source: "summary",
    message: `Run finished (${status}) · Throughput ${effectiveThroughputRps.toLocaleString()} RPS · End-to-end p95 ${endToEndLatencyMs}ms · Availability ${availabilityPct}%.`,
  });

  return {
    mode: "HLD",
    profile,
    timestamp: ts,
    status,
    totalIncomingRps: profile.targetRps,
    effectiveThroughputRps,
    endToEndLatencyMs,
    errorRatePct: worstErrorRate,
    availabilityPct,
    estimatedMonthlyCost: totalCost,
    activeNodes: activeCount,
    orphanNodes: orphanCount,
    bottleneckNodeId,
    bottleneckLabel,
    nodeMetrics,
    edgeMetrics,
    logs,
    recommendations,
  };
}

function runLldExecution(
  nodes: Node[],
  edges: Edge[],
  profile: LoadProfile,
  ts: string
): StudioRunResult {
  const umlNodes = nodes.filter((n) => n.type !== "annotation" && n.type !== "group");
  const nodeMetrics: Record<string, NodeSimMetric> = {};
  const edgeMetrics: Record<string, EdgeSimMetric> = {};
  const logs: RunTraceLog[] = [];
  const recommendations: StudioRunResult["recommendations"] = [];

  let issues = 0;
  let criticals = 0;

  logs.push({
    id: "lld-start",
    timestamp: ts,
    level: "INFO",
    source: "uml-verifier",
    message: `Analyzing ${umlNodes.length} UML entities and ${edges.length} relationships for SOLID & contract integrity.`,
  });

  const connectedIds = new Set<string>();
  for (const e of edges) {
    connectedIds.add(e.source);
    connectedIds.add(e.target);
    edgeMetrics[e.id] = { edgeId: e.id, rps: 1, health: "healthy", active: true };
  }

  for (const n of umlNodes) {
    const d = (n.data || {}) as Record<string, unknown>;
    const label = String(d.label || n.id);
    const cfg = (d.config || {}) as Record<string, unknown>;
    const stereotype = String(cfg.stereotype || "class");
    const fields = Array.isArray(cfg.fields) ? cfg.fields : [];
    const methods = Array.isArray(cfg.methods) ? cfg.methods : [];

    let health: NodeHealth = "healthy";
    let note = `${methods.length} methods · ${fields.length} fields`;

    if (methods.length > 7 || fields.length > 8) {
      health = "degraded";
      issues++;
      note = "SRP Warning: God-class complexity";
      logs.push({
        id: `srp-${n.id}`,
        timestamp: ts,
        level: "WARN",
        source: label,
        nodeId: n.id,
        message: `High responsibility count (${fields.length} fields, ${methods.length} methods). Consider decomposing.`,
      });
      recommendations.push({
        id: `rec-srp-${n.id}`,
        nodeId: n.id,
        title: `Decompose ${label} (SRP)`,
        detail: "Extract cohesive helper classes or strategy interfaces to keep classes focused.",
        severity: "warning",
      });
    }

    if (!connectedIds.has(n.id) && umlNodes.length > 1) {
      health = "degraded";
      issues++;
      note = "Isolated entity (no UML edges)";
      logs.push({
        id: `iso-${n.id}`,
        timestamp: ts,
        level: "WARN",
        source: label,
        nodeId: n.id,
        message: "No association, composition, or implements relationship linked.",
      });
    }

    if (stereotype === "interface") {
      const hasImpl = edges.some((e) => e.target === n.id || e.source === n.id);
      if (!hasImpl) {
        health = "critical";
        criticals++;
        note = "Unimplemented interface";
        logs.push({
          id: `iface-${n.id}`,
          timestamp: ts,
          level: "ERROR",
          source: label,
          nodeId: n.id,
          message: "Interface has no implementing concrete class on canvas.",
        });
        recommendations.push({
          id: `rec-iface-${n.id}`,
          nodeId: n.id,
          title: `Implement ${label}`,
          detail: "Connect a concrete class using an 'Implements' edge.",
          severity: "error",
        });
      }
    }

    nodeMetrics[n.id] = {
      nodeId: n.id,
      label,
      componentType: stereotype,
      rps: methods.length,
      capacityRps: 10,
      utilizationPct: Math.min(100, (fields.length + methods.length) * 10),
      latencyMs: 1,
      errorRatePct: health === "critical" ? 100 : 0,
      health,
      estimatedMonthlyCost: 0,
      note,
    };
  }

  const status: StudioRunResult["status"] =
    criticals > 0 ? "CRITICAL" : issues > 0 ? "DEGRADED" : "HEALTHY";

  logs.push({
    id: "lld-done",
    timestamp: ts,
    level: status === "HEALTHY" ? "PASS" : status === "DEGRADED" ? "WARN" : "ERROR",
    source: "uml-verifier",
    message: `LLD verification complete (${status}) — ${umlNodes.length} classes checked, ${criticals} contract errors, ${issues} SOLID warnings.`,
  });

  return {
    mode: "LLD",
    profile,
    timestamp: ts,
    status,
    totalIncomingRps: umlNodes.length,
    effectiveThroughputRps: umlNodes.length - criticals,
    endToEndLatencyMs: 0,
    errorRatePct: criticals > 0 ? Math.round((criticals / Math.max(1, umlNodes.length)) * 100) : 0,
    availabilityPct: 100,
    estimatedMonthlyCost: 0,
    activeNodes: umlNodes.length,
    orphanNodes: umlNodes.filter((n) => !connectedIds.has(n.id)).length,
    bottleneckNodeId: null,
    bottleneckLabel: null,
    nodeMetrics,
    edgeMetrics,
    logs,
    recommendations,
  };
}
