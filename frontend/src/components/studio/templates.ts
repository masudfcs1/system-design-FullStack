import { Edge, MarkerType, Node } from "@xyflow/react";

export interface StudioTemplate {
  id: string;
  mode: "HLD" | "LLD";
  name: string;
  category: string;
  description: string;
  nodes: Node[];
  edges: Edge[];
}

const edgeDefaults = {
  type: "smoothstep",
  animated: true,
  markerEnd: { type: MarkerType.ArrowClosed, color: "#3b82f6" },
  style: { stroke: "#3b82f6", strokeWidth: 1.75 },
};

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  {
    id: "hld-scalable-web",
    mode: "HLD",
    name: "Scalable Web Stack",
    category: "Web & API",
    description: "CDN + API Gateway + Auto-scaled Go Service + Redis Cache + PostgreSQL HA",
    nodes: [
      {
        id: "t-client",
        type: "systemNode",
        position: { x: 48, y: 160 },
        data: { componentType: "client", label: "Web & Mobile Clients", icon: "MonitorSmartphone", color: "#0284c7", config: { protocol: "HTTPS" } },
      },
      {
        id: "t-gw",
        type: "systemNode",
        position: { x: 304, y: 160 },
        data: { componentType: "api-gateway", label: "API Gateway", icon: "Network", color: "#2563eb", config: { rateLimitRps: 20000, replicas: 3 } },
      },
      {
        id: "t-app",
        type: "systemNode",
        position: { x: 560, y: 160 },
        data: { componentType: "app-server", label: "Core API Service", icon: "Cpu", color: "#4f46e5", config: { replicas: 4 } },
      },
      {
        id: "t-redis",
        type: "systemNode",
        position: { x: 832, y: 80 },
        data: { componentType: "redis", label: "Redis Cluster", icon: "Flame", color: "#ea580c", config: { cacheStrategy: "Cache-Aside (Lazy)", evictionPolicy: "allkeys-lru", replication: true } },
      },
      {
        id: "t-pg",
        type: "systemNode",
        position: { x: 832, y: 240 },
        data: { componentType: "postgresql", label: "PostgreSQL HA", icon: "Database", color: "#2563eb", config: { replication: true, readReplicas: 2 } },
      },
    ],
    edges: [
      { id: "te-1", source: "t-client", target: "t-gw", label: "HTTPS", ...edgeDefaults },
      { id: "te-2", source: "t-gw", target: "t-app", label: "gRPC", ...edgeDefaults },
      { id: "te-3", source: "t-app", target: "t-redis", label: "RESP", ...edgeDefaults },
      { id: "te-4", source: "t-app", target: "t-pg", label: "SQL", ...edgeDefaults },
    ],
  },
  {
    id: "hld-event-cqrs",
    mode: "HLD",
    name: "Event-Driven CQRS",
    category: "Distributed",
    description: "API Gateway splitting synchronous reads to Redis and async writes through Kafka workers.",
    nodes: [
      {
        id: "ev-client",
        type: "systemNode",
        position: { x: 48, y: 160 },
        data: { componentType: "client", label: "Edge Clients", icon: "Globe", color: "#0284c7", config: {} },
      },
      {
        id: "ev-lb",
        type: "systemNode",
        position: { x: 288, y: 160 },
        data: { componentType: "load-balancer", label: "L7 Load Balancer", icon: "GitFork", color: "#2563eb", config: { routingPolicy: "Least Connections", replication: true } },
      },
      {
        id: "ev-cmd",
        type: "systemNode",
        position: { x: 544, y: 80 },
        data: { componentType: "app-server", label: "Command Service", icon: "Server", color: "#4f46e5", config: { replicas: 4 } },
      },
      {
        id: "ev-qry",
        type: "systemNode",
        position: { x: 544, y: 240 },
        data: { componentType: "app-server", label: "Query Service", icon: "Search", color: "#0d9488", config: { replicas: 4 } },
      },
      {
        id: "ev-kafka",
        type: "systemNode",
        position: { x: 800, y: 80 },
        data: { componentType: "kafka", label: "Kafka Event Bus", icon: "Activity", color: "#d97706", config: { partitions: 12, replicationFactor: 3 } },
      },
      {
        id: "ev-redis",
        type: "systemNode",
        position: { x: 800, y: 240 },
        data: { componentType: "redis", label: "Read Projection Cache", icon: "Flame", color: "#ea580c", config: { replication: true, memoryGb: 32 } },
      },
      {
        id: "ev-db",
        type: "systemNode",
        position: { x: 1056, y: 160 },
        data: { componentType: "postgresql", label: "Event Store DB", icon: "Database", color: "#2563eb", config: { replication: true, readReplicas: 2, sharding: "None" } },
      },
    ],
    edges: [
      { id: "eve-1", source: "ev-client", target: "ev-lb", label: "HTTPS", ...edgeDefaults },
      { id: "eve-2", source: "ev-lb", target: "ev-cmd", label: "POST", ...edgeDefaults },
      { id: "eve-3", source: "ev-lb", target: "ev-qry", label: "GET", ...edgeDefaults },
      { id: "eve-4", source: "ev-cmd", target: "ev-kafka", label: "Publish", ...edgeDefaults },
      { id: "eve-5", source: "ev-kafka", target: "ev-db", label: "Persist", ...edgeDefaults },
      { id: "eve-6", source: "ev-qry", target: "ev-redis", label: "RESP", ...edgeDefaults },
      { id: "eve-7", source: "ev-qry", target: "ev-db", label: "SQL", ...edgeDefaults },
    ],
  },
  {
    id: "hld-payment-gateway",
    mode: "HLD",
    name: "Idempotent Payment Core",
    category: "FinTech",
    description: "WAF + Gateway + Idempotency Redis + Ledger Service + Outbox Kafka + Sharded Postgres.",
    nodes: [
      {
        id: "pay-c",
        type: "systemNode",
        position: { x: 48, y: 160 },
        data: { componentType: "client", label: "Merchant SDK", icon: "MonitorSmartphone", color: "#0284c7", config: {} },
      },
      {
        id: "pay-gw",
        type: "systemNode",
        position: { x: 288, y: 160 },
        data: { componentType: "api-gateway", label: "Payment Gateway", icon: "Shield", color: "#2563eb", config: { rateLimitRps: 25000, replicas: 4 } },
      },
      {
        id: "pay-svc",
        type: "systemNode",
        position: { x: 544, y: 160 },
        data: { componentType: "app-server", label: "Ledger Engine", icon: "Lock", color: "#4f46e5", config: { replicas: 6 } },
      },
      {
        id: "pay-red",
        type: "systemNode",
        position: { x: 816, y: 64 },
        data: { componentType: "redis", label: "Idempotency Keys", icon: "Flame", color: "#ea580c", config: { replication: true } },
      },
      {
        id: "pay-db",
        type: "systemNode",
        position: { x: 816, y: 176 },
        data: { componentType: "postgresql", label: "Double-Entry Ledger", icon: "Database", color: "#2563eb", config: { replication: true, sharding: "Hash Sharding (Citus)", readReplicas: 2 } },
      },
      {
        id: "pay-q",
        type: "systemNode",
        position: { x: 816, y: 288 },
        data: { componentType: "kafka", label: "Settlement Outbox", icon: "Radio", color: "#d97706", config: { partitions: 16 } },
      },
    ],
    edges: [
      { id: "pe-1", source: "pay-c", target: "pay-gw", label: "mTLS", ...edgeDefaults },
      { id: "pe-2", source: "pay-gw", target: "pay-svc", label: "gRPC", ...edgeDefaults },
      { id: "pe-3", source: "pay-svc", target: "pay-red", label: "Lock Key", ...edgeDefaults },
      { id: "pe-4", source: "pay-svc", target: "pay-db", label: "ACID Tx", ...edgeDefaults },
      { id: "pe-5", source: "pay-svc", target: "pay-q", label: "Outbox", ...edgeDefaults },
    ],
  },
  {
    id: "lld-rate-limiter",
    mode: "LLD",
    name: "Rate Limiter Strategy",
    category: "Behavioral",
    description: "Clean Strategy pattern with RateLimitStrategy interface, TokenBucket, SlidingWindow, and Store.",
    nodes: [
      {
        id: "lld-ctrl",
        type: "umlNode",
        position: { x: 64, y: 144 },
        data: {
          componentType: "uml-class",
          label: "RateLimiterMiddleware",
          config: {
            stereotype: "class",
            fields: ["- strategy: RateLimitStrategy", "- keyExtractor: KeyFunc"],
            methods: ["+ handle(req: Request): Response"],
          },
        },
      },
      {
        id: "lld-iface",
        type: "umlNode",
        position: { x: 368, y: 144 },
        data: {
          componentType: "uml-interface",
          label: "RateLimitStrategy",
          config: {
            stereotype: "interface",
            fields: [],
            methods: ["+ allow(key: string): Decision", "+ remaining(key: string): int"],
          },
        },
      },
      {
        id: "lld-tb",
        type: "umlNode",
        position: { x: 672, y: 64 },
        data: {
          componentType: "uml-class",
          label: "TokenBucketLimiter",
          config: {
            stereotype: "class",
            fields: ["- capacity: int", "- refillRate: float64"],
            methods: ["+ allow(key: string): Decision", "+ remaining(key: string): int"],
          },
        },
      },
      {
        id: "lld-sw",
        type: "umlNode",
        position: { x: 672, y: 240 },
        data: {
          componentType: "uml-class",
          label: "SlidingWindowLimiter",
          config: {
            stereotype: "class",
            fields: ["- windowMs: int", "- maxRequests: int"],
            methods: ["+ allow(key: string): Decision", "+ remaining(key: string): int"],
          },
        },
      },
    ],
    edges: [
      { id: "le-1", source: "lld-ctrl", target: "lld-iface", label: "Uses", type: "smoothstep" },
      { id: "le-2", source: "lld-tb", target: "lld-iface", label: "Implements", type: "smoothstep" },
      { id: "le-3", source: "lld-sw", target: "lld-iface", label: "Implements", type: "smoothstep" },
    ],
  },
];
