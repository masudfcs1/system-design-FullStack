import type { Edge, Node } from "@xyflow/react";
import type { ComponentDefinition, ValidationFinding, ValidationReport } from "../../lib/types";
import { isReplicatedConfig } from "./simulation-engine.ts";

/**
 * Offline fallback catalog matching Go backend /studio/components so the
 * Studio palette always works even when the backend API is unreachable.
 */
export const FALLBACK_COMPONENTS: ComponentDefinition[] = [
  {
    id: "client",
    name: "Client",
    category: "Infrastructure",
    kind: "HLD",
    icon: "MonitorSmartphone",
    color: "#0284c7",
    description: "Web browser, mobile app, or external API consumer.",
    responsibilities: ["Consume APIs", "Local retries"],
    defaultConfig: { platform: "Web + Mobile", protocol: "HTTPS", concurrentUsers: 50000 },
    inspectorFields: [
      { key: "platform", label: "Platform", type: "select", options: ["Web Browser", "iOS / Android", "Web + Mobile"] },
      { key: "protocol", label: "Protocol", type: "select", options: ["HTTPS", "WebSocket", "gRPC"] },
    ],
    protocols: ["HTTPS"],
    documentation: "Entry point for user traffic.",
  },
  {
    id: "cdn",
    name: "CDN",
    category: "Infrastructure",
    kind: "HLD",
    icon: "Zap",
    color: "#7c3aed",
    description: "Global edge content delivery network caching assets & responses.",
    responsibilities: ["Edge caching", "DDoS protection"],
    defaultConfig: { cacheTtl: 3600, originShield: true },
    inspectorFields: [
      { key: "cacheTtl", label: "Cache TTL (sec)", type: "number" },
      { key: "originShield", label: "Origin Shield", type: "boolean" },
    ],
    protocols: ["HTTP/3"],
    documentation: "Offloads 70-95% of static and cacheable read traffic at the edge.",
  },
  {
    id: "load-balancer",
    name: "Load Balancer",
    category: "Infrastructure",
    kind: "HLD",
    icon: "GitFork",
    color: "#059669",
    description: "L4/L7 traffic distributor with active health checks.",
    responsibilities: ["Traffic distribution", "TLS termination"],
    defaultConfig: { layer: "L7 (HTTP/gRPC)", algorithm: "Least Connections", replicas: 2 },
    inspectorFields: [
      { key: "algorithm", label: "Algorithm", type: "select", options: ["Round Robin", "Least Connections", "Consistent Hashing"] },
      { key: "replicas", label: "HA Pair Replicas", type: "number" },
    ],
    protocols: ["HTTP/2", "TCP"],
    documentation: "Deploy in active-active pairs to eliminate edge SPOFs.",
  },
  {
    id: "api-gateway",
    name: "API Gateway",
    category: "Infrastructure",
    kind: "HLD",
    icon: "Network",
    color: "#2563eb",
    description: "Centralized ingress enforcing JWT auth, rate limits, and routing.",
    responsibilities: ["JWT validation", "Rate limiting"],
    defaultConfig: { rateLimitRps: 15000, authMode: "JWT + OAuth2", circuitBreaker: true, replicas: 3 },
    inspectorFields: [
      { key: "rateLimitRps", label: "Rate Limit (req/s)", type: "number" },
      { key: "replicas", label: "Gateway Nodes", type: "number" },
      { key: "circuitBreaker", label: "Circuit Breaker", type: "boolean" },
    ],
    protocols: ["HTTPS", "gRPC"],
    documentation: "Shields internal services with token bucket rate limiting.",
  },
  {
    id: "app-server",
    name: "Application Server",
    category: "Infrastructure",
    kind: "HLD",
    icon: "Cpu",
    color: "#4f46e5",
    description: "Stateless backend compute tier executing domain logic.",
    responsibilities: ["Business logic", "Orchestration"],
    defaultConfig: { runtime: "Go / Chi", replicas: 3, autoscaling: true },
    inspectorFields: [
      { key: "runtime", label: "Runtime", type: "select", options: ["Go / Chi", "Node.js", "Rust Axum", "Java Spring"] },
      { key: "replicas", label: "Replicas", type: "number" },
      { key: "autoscaling", label: "HPA Auto-Scaling", type: "boolean" },
    ],
    protocols: ["HTTP", "gRPC"],
    documentation: "Keep stateless to scale horizontally under sudden bursts.",
  },
  {
    id: "microservices",
    name: "Microservices",
    category: "Architecture",
    kind: "HLD",
    icon: "Boxes",
    color: "#7c3aed",
    description: "Independently deployable domain services with bounded contexts.",
    responsibilities: ["Domain isolation", "Independent scaling"],
    defaultConfig: { replicas: 3, communication: "gRPC + Kafka" },
    inspectorFields: [
      { key: "replicas", label: "Service Replicas", type: "number" },
      { key: "communication", label: "IPC Style", type: "select", options: ["REST", "gRPC", "gRPC + Kafka"] },
    ],
    protocols: ["gRPC"],
    documentation: "Isolate data ownership per bounded context.",
  },
  {
    id: "redis",
    name: "Redis",
    category: "Databases",
    kind: "HLD",
    icon: "Flame",
    color: "#ea580c",
    description: "In-memory store for sub-millisecond caching, rate limits, and locks.",
    responsibilities: ["Sub-ms caching", "Distributed locks"],
    defaultConfig: { cacheStrategy: "Cache-Aside (Lazy)", evictionPolicy: "allkeys-lru", replication: true, memoryGb: 16 },
    inspectorFields: [
      { key: "cacheStrategy", label: "Cache Strategy", type: "select", options: ["Cache-Aside (Lazy)", "Write-Through", "Read-Through"] },
      { key: "evictionPolicy", label: "Eviction Policy", type: "select", options: ["allkeys-lru", "allkeys-lfu", "noeviction"] },
      { key: "replication", label: "Sentinel / Cluster HA", type: "boolean" },
    ],
    protocols: ["RESP"],
    documentation: "Use single-flight coalescing to prevent cache stampedes.",
  },
  {
    id: "postgresql",
    name: "PostgreSQL",
    category: "Databases",
    kind: "HLD",
    icon: "Database",
    color: "#2563eb",
    description: "ACID relational database with MVCC, JSONB, and read replicas.",
    responsibilities: ["ACID transactions", "Relational queries"],
    defaultConfig: { replication: true, readReplicas: 2, poolSize: 100, sharding: "None" },
    inspectorFields: [
      { key: "replication", label: "Primary-Replica HA", type: "boolean" },
      { key: "readReplicas", label: "Read Replicas", type: "number" },
      { key: "sharding", label: "Partitioning Strategy", type: "select", options: ["None", "Range Partitioning", "Hash Sharding (Citus)", "Tenant Sharding"] },
    ],
    protocols: ["SQL"],
    documentation: "Pair with PgBouncer connection pooling under high concurrency.",
  },
  {
    id: "mongodb",
    name: "MongoDB",
    category: "Databases",
    kind: "HLD",
    icon: "Layers",
    color: "#16a34a",
    description: "Document store with replica sets and horizontal shard keys.",
    responsibilities: ["Document storage", "Horizontal sharding"],
    defaultConfig: { replication: true, replicaSetSize: 3, sharded: false },
    inspectorFields: [
      { key: "replicaSetSize", label: "Replica Set Members", type: "number" },
      { key: "sharded", label: "Sharded Cluster", type: "boolean" },
    ],
    protocols: ["MongoDB Wire"],
    documentation: "Pick high-cardinality shard keys to avoid hot shards.",
  },
  {
    id: "cassandra",
    name: "Cassandra",
    category: "Databases",
    kind: "HLD",
    icon: "HardDrive",
    color: "#0891b2",
    description: "Masterless wide-column store built for massive write scale.",
    responsibilities: ["Linear write throughput", "Multi-region HA"],
    defaultConfig: { replicationFactor: 3, consistencyLevel: "QUORUM", nodes: 6 },
    inspectorFields: [
      { key: "nodes", label: "Ring Nodes", type: "number" },
      { key: "consistencyLevel", label: "Consistency", type: "select", options: ["ONE", "QUORUM", "LOCAL_QUORUM"] },
    ],
    protocols: ["CQL"],
    documentation: "Design partition keys around query access patterns.",
  },
  {
    id: "kafka",
    name: "Kafka",
    category: "Messaging",
    kind: "HLD",
    icon: "Activity",
    color: "#d97706",
    description: "Distributed commit-log event streaming broker.",
    responsibilities: ["Event streaming", "Partitioned consumer groups"],
    defaultConfig: { partitions: 12, replicationFactor: 3 },
    inspectorFields: [
      { key: "partitions", label: "Topic Partitions", type: "number" },
      { key: "replicationFactor", label: "Replication Factor", type: "number" },
    ],
    protocols: ["Kafka Binary"],
    documentation: "Max consumer group parallelism matches topic partition count.",
  },
  {
    id: "object-storage",
    name: "Object Storage",
    category: "Storage",
    kind: "HLD",
    icon: "Archive",
    color: "#059669",
    description: "S3-compatible durable blob storage for media & backups.",
    responsibilities: ["11-9s durability", "Presigned uploads"],
    defaultConfig: { versioning: true, replication: "Cross-Region" },
    inspectorFields: [
      { key: "versioning", label: "Versioning", type: "boolean" },
      { key: "replication", label: "Replication", type: "select", options: ["Single-Region", "Cross-Region"] },
    ],
    protocols: ["HTTPS / S3"],
    documentation: "Offload binary uploads via presigned URLs.",
  },
  {
    id: "prometheus",
    name: "Prometheus",
    category: "Observability",
    kind: "HLD",
    icon: "Gauge",
    color: "#e11d48",
    description: "Time-series RED/USE metrics scraper and SLO alert engine.",
    responsibilities: ["Metrics scraping", "SLO alerting"],
    defaultConfig: { scrapeIntervalSec: 15, retentionDays: 15 },
    inspectorFields: [
      { key: "scrapeIntervalSec", label: "Scrape Interval (s)", type: "number" },
    ],
    protocols: ["HTTP"],
    documentation: "Track Rate, Errors, and Duration across all services.",
  },
  {
    id: "uml-class",
    name: "UML Class",
    category: "UML",
    kind: "LLD",
    icon: "BoxSelect",
    color: "#2563eb",
    description: "Concrete class with encapsulated attributes and methods.",
    responsibilities: ["Encapsulation", "Single responsibility"],
    defaultConfig: { stereotype: "class", fields: ["- id: string"], methods: ["+ execute(): void"] },
    inspectorFields: [
      { key: "stereotype", label: "Stereotype", type: "select", options: ["class", "service", "repository", "entity", "strategy"] },
    ],
    protocols: ["OOP"],
    documentation: "Keep each class focused on a single domain responsibility.",
  },
  {
    id: "uml-interface",
    name: "UML Interface",
    category: "UML",
    kind: "LLD",
    icon: "Shapes",
    color: "#7c3aed",
    description: "Behavioral contract enabling Dependency Inversion & polymorphism.",
    responsibilities: ["Contract abstraction", "Decoupling"],
    defaultConfig: { stereotype: "interface", fields: [], methods: ["+ handle(ctx): Result"] },
    inspectorFields: [
      { key: "stereotype", label: "Stereotype", type: "select", options: ["interface", "abstract"] },
    ],
    protocols: ["OOP"],
    documentation: "Program to interfaces, not concrete implementations.",
  },
  {
    id: "uml-enum",
    name: "Enum / Value Object",
    category: "UML",
    kind: "LLD",
    icon: "ListChecks",
    color: "#0d9488",
    description: "Immutable state enumeration or typed value object.",
    responsibilities: ["Type safety", "Finite states"],
    defaultConfig: { stereotype: "enum", fields: ["PENDING", "ACTIVE", "COMPLETED"], methods: [] },
    inspectorFields: [
      { key: "stereotype", label: "Stereotype", type: "select", options: ["enum", "value-object"] },
    ],
    protocols: ["OOP"],
    documentation: "Eliminates primitive obsession for domain states.",
  },
  {
    id: "uml-abstract",
    name: "Abstract Class",
    category: "UML",
    kind: "LLD",
    icon: "Layers3",
    color: "#d97706",
    description: "Shared base class with template hooks and abstract methods.",
    responsibilities: ["Template Method", "Shared invariants"],
    defaultConfig: { stereotype: "abstract", fields: ["# id: string"], methods: ["+ process(): void"] },
    inspectorFields: [
      { key: "stereotype", label: "Stereotype", type: "select", options: ["abstract", "class"] },
    ],
    protocols: ["OOP"],
    documentation: "Use when subclasses genuinely share state and invariants.",
  },
  {
    id: "uml-service",
    name: "Domain Service",
    category: "Architecture",
    kind: "LLD",
    icon: "Cpu",
    color: "#2563eb",
    description: "Stateless coordinator orchestrating domain entities and repositories.",
    responsibilities: ["Use-case orchestration", "Transaction boundary"],
    defaultConfig: { stereotype: "service", fields: ["- repo: Repository"], methods: ["+ execute(cmd: Command): Result"] },
    inspectorFields: [
      { key: "stereotype", label: "Stereotype", type: "select", options: ["service", "class", "strategy"] },
    ],
    protocols: ["OOP"],
    documentation: "Keep services thin; delegate invariant checks to domain entities.",
  },
  {
    id: "uml-repository",
    name: "Repository",
    category: "Persistence",
    kind: "LLD",
    icon: "Database",
    color: "#0891b2",
    description: "Persistence abstraction isolating storage from domain logic.",
    responsibilities: ["Aggregate lookup", "Atomic persistence"],
    defaultConfig: { stereotype: "repository", fields: [], methods: ["+ findById(id: string): Entity", "+ save(entity: Entity): void"] },
    inspectorFields: [
      { key: "stereotype", label: "Stereotype", type: "select", options: ["repository", "interface", "class"] },
    ],
    protocols: ["OOP"],
    documentation: "Model repositories as interfaces to keep domain unit tests fast.",
  },
  {
    id: "uml-controller",
    name: "Controller / Facade",
    category: "Architecture",
    kind: "LLD",
    icon: "Network",
    color: "#4f46e5",
    description: "Entry-point facade validating input DTOs and invoking domain services.",
    responsibilities: ["Input validation", "DTO mapping"],
    defaultConfig: { stereotype: "controller", fields: ["- service: DomainService"], methods: ["+ handleRequest(req: Request): Response"] },
    inspectorFields: [
      { key: "stereotype", label: "Stereotype", type: "select", options: ["controller", "service", "class"] },
    ],
    protocols: ["OOP"],
    documentation: "Keep business rules out of controllers for clean separation of concerns.",
  },
];

/**
 * Local deterministic validation fallback when Go /studio/validate is offline.
 */
export function validateLocally(
  mode: "HLD" | "LLD",
  nodes: Node[],
  edges: Edge[]
): ValidationReport {
  const active = nodes.filter((n) => n.type !== "annotation" && n.type !== "group");
  const findings: ValidationFinding[] = [];
  const strengths: string[] = [];
  const counts: Record<string, number> = {};
  const patterns: string[] = [];

  if (active.length === 0) {
    return {
      score: 0,
      passedChecks: 0,
      totalChecks: mode === "LLD" ? 4 : 6,
      status: "CRITICAL_ISSUES",
      summary: "Canvas is empty. Add components to validate architecture.",
      findings: [],
      strengths: [],
      componentCounts: {},
      detectedPatterns: [],
    };
  }

  const deg = new Map<string, number>();
  for (const e of edges) {
    deg.set(e.source, (deg.get(e.source) || 0) + 1);
    deg.set(e.target, (deg.get(e.target) || 0) + 1);
  }

  if (mode === "LLD") {
    let classes = 0;
    let interfaces = 0;
    let orphans = 0;
    for (const n of active) {
      const d = (n.data || {}) as Record<string, unknown>;
      const ct = String(d.componentType || "uml-class").toLowerCase();
      const st = String((d.config as Record<string, unknown>)?.stereotype || "").toLowerCase();
      counts[ct] = (counts[ct] || 0) + 1;
      if (ct.includes("interface") || st === "interface" || st === "abstract") interfaces++;
      else classes++;
      if ((deg.get(n.id) || 0) === 0 && active.length > 1) {
        orphans++;
        findings.push({
          id: `lld-orphan-${n.id}`,
          severity: "warning",
          category: "PATTERN",
          nodeId: n.id,
          title: "Disconnected UML Entity",
          message: "Entity has no UML relationship edges.",
          recommendation: "Connect via Implements, Inheritance, or Composition.",
        });
      }
    }
    let passed = 0;
    if (classes >= 2) passed++;
    if (interfaces >= 1) {
      passed++;
      patterns.push("Dependency Inversion");
    }
    if (edges.length > 0) passed++;
    if (orphans === 0) passed++;
    const score = Math.round((passed / 4) * 100);
    return {
      score,
      passedChecks: passed,
      totalChecks: 4,
      status: score >= 75 ? "HEALTHY" : score >= 50 ? "NEEDS_IMPROVEMENT" : "CRITICAL_ISSUES",
      summary: `Offline LLD check: ${passed}/4 structural & SOLID checks passed.`,
      findings,
      strengths,
      componentCounts: counts,
      detectedPatterns: patterns,
    };
  }

  let hasGateway = false;
  let hasCache = false;
  let hasDb = false;
  let hasHaDb = false;
  let orphans = 0;

  for (const n of active) {
    const d = (n.data || {}) as Record<string, unknown>;
    const ct = String(d.componentType || "").toLowerCase();
    const cfg = (d.config || {}) as Record<string, unknown>;
    counts[ct] = (counts[ct] || 0) + 1;
    if (ct.includes("gateway") || ct.includes("load-balancer")) hasGateway = true;
    if (ct.includes("redis") || ct.includes("cache") || ct.includes("cdn")) hasCache = true;
    if (ct.includes("postgres") || ct.includes("mysql") || ct.includes("mongo") || ct.includes("cassandra") || ct.includes("dynamo")) {
      hasDb = true;
      if (isReplicatedConfig(cfg) || ct.includes("cassandra") || ct.includes("dynamo")) hasHaDb = true;
      else {
        findings.push({
          id: `spof-db-${n.id}`,
          severity: "error",
          category: "SPOF",
          nodeId: n.id,
          title: "Database Single Point of Failure",
          message: "Primary database lacks replication or read replicas.",
          recommendation: "Enable replication or add read replicas in Inspector.",
        });
      }
    }
    if ((deg.get(n.id) || 0) === 0 && active.length > 1) {
      orphans++;
      findings.push({
        id: `orphan-${n.id}`,
        severity: "warning",
        category: "PATTERN",
        nodeId: n.id,
        title: "Disconnected Component",
        message: "Component has no connected request/data edges.",
        recommendation: "Wire into topology or remove.",
      });
    }
  }

  let passed = 0;
  const total = 5;
  if (hasGateway) {
    passed++;
    patterns.push("Edge Gateway");
  }
  if (hasCache) {
    passed++;
    patterns.push("Caching Tier");
  }
  if (!hasDb || hasHaDb) passed++;
  if (edges.length > 0) passed++;
  if (orphans === 0) passed++;

  const score = Math.max(15, Math.round((passed / total) * 100) - findings.filter((f) => f.severity === "error").length * 10);
  return {
    score,
    passedChecks: passed,
    totalChecks: total,
    status: score >= 80 ? "HEALTHY" : score >= 55 ? "NEEDS_IMPROVEMENT" : "CRITICAL_ISSUES",
    summary: `Local rules check: ${passed}/${total} reliability checks passed.`,
    findings,
    strengths,
    componentCounts: counts,
    detectedPatterns: patterns,
  };
}
