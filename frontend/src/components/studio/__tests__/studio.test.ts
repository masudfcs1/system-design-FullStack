import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Edge, Node } from "@xyflow/react";

import {
  getBaseCapacityAndCost,
  isReplicatedConfig,
  isShardedConfig,
  runStudioSimulation,
} from "../simulation-engine.ts";
import {
  alignSelectedNodes,
  autoLayoutGraph,
  distributeSelectedNodes,
} from "../layout-utils.ts";
import { estimateSystemCapacity } from "../capacity-estimator.ts";
import {
  generateMarkdownDesignDoc,
  generateMermaidDiagram,
} from "../mermaid-export.ts";
import { FALLBACK_COMPONENTS, validateLocally } from "../fallback-catalog.ts";

function makeNode(
  id: string,
  componentType: string,
  label: string,
  config: Record<string, unknown> = {},
  pos = { x: 0, y: 0 },
  type = "systemNode"
): Node {
  return {
    id,
    type,
    position: pos,
    data: { componentType, label, config },
  };
}

function makeEdge(id: string, source: string, target: string, label?: string): Edge {
  return { id, source, target, label };
}

describe("Config Schema Parsing (Sharding & Replication)", () => {
  it("treats sharding='None' as unsharded and real sharding strategies as sharded", () => {
    assert.equal(isShardedConfig({ sharding: "None" }), false);
    assert.equal(isShardedConfig({ sharding: "" }), false);
    assert.equal(isShardedConfig({ sharded: false }), false);
    assert.equal(isShardedConfig({ sharding: "Hash Sharding (Citus)" }), true);
    assert.equal(isShardedConfig({ sharded: true }), true);
    assert.equal(isShardedConfig({ engine: "Vitess Sharded" }), true);
    assert.equal(isShardedConfig({ shards: 5 }), true);

    const unshardedDb = getBaseCapacityAndCost("postgresql", {
      replication: true,
      readReplicas: 2,
      sharding: "None",
    });
    const shardedDb = getBaseCapacityAndCost("postgresql", {
      replication: true,
      readReplicas: 2,
      sharding: "Hash Sharding (Citus)",
    });
    assert.ok(
      shardedDb.baseCapacity > unshardedDb.baseCapacity * 3,
      "Sharded PostgreSQL should have >3x capacity of unsharded PostgreSQL"
    );
  });

  it("recognizes replication across relational, NoSQL, and storage configs", () => {
    assert.equal(isReplicatedConfig({ replication: "Single-Region" }), false);
    assert.equal(isReplicatedConfig({ replication: "Cross-Region" }), true);
    assert.equal(isReplicatedConfig({ replication: false, readReplicas: 2 }), true);
    assert.equal(isReplicatedConfig({ replicaSetSize: 3 }), true);
    assert.equal(isReplicatedConfig({ globalTables: true }), true);
  });
});

describe("HLD Deterministic Simulation Engine", () => {
  it("conserves 100% of converged traffic across diamond-DAG topologies", () => {
    const nodes = [
      makeNode("c", "client", "Client"),
      makeNode("lb", "load-balancer", "LB", { replicas: 2 }),
      makeNode("svcA", "app-server", "Service A", { replicas: 3 }),
      makeNode("svcB", "app-server", "Service B", { replicas: 3 }),
      makeNode("db", "postgresql", "Primary DB", { replication: true, readReplicas: 2 }),
      makeNode("sink", "kafka", "CDC Sink", { partitions: 12 }),
    ];
    const edges = [
      makeEdge("e1", "c", "lb"),
      makeEdge("e2", "lb", "svcA"),
      makeEdge("e3", "lb", "svcB"),
      makeEdge("e4", "svcA", "db"),
      makeEdge("e5", "svcB", "db"),
      makeEdge("e6", "db", "sink"),
    ];

    const res = runStudioSimulation("HLD", nodes, edges, "normal", 10000);
    assert.equal(res.nodeMetrics["svcA"].rps, 5000);
    assert.equal(res.nodeMetrics["svcB"].rps, 5000);
    assert.equal(res.nodeMetrics["db"].rps, 10000, "Converging node must receive full 10k RPS");
    assert.equal(
      res.nodeMetrics["sink"].rps,
      10000,
      "Downstream node after diamond join must receive full 10k RPS"
    );
  });

  it("does not allow observability sidecars to siphon primary data-plane DB traffic", () => {
    const nodes = [
      makeNode("c", "client", "Client"),
      makeNode("app", "app-server", "Core Service", { replicas: 4 }),
      makeNode("db", "postgresql", "PostgreSQL", { replication: true, readReplicas: 2 }),
      makeNode("prom", "prometheus", "Prometheus"),
      makeNode("logs", "logging", "Loki Logs"),
    ];
    const edges = [
      makeEdge("e1", "c", "app"),
      makeEdge("e2", "app", "db"),
      makeEdge("e3", "app", "prom"),
      makeEdge("e4", "app", "logs"),
    ];

    const res = runStudioSimulation("HLD", nodes, edges, "normal", 6000);
    assert.equal(
      res.nodeMetrics["db"].rps,
      6000,
      "Database should still receive 100% of uncached data-plane RPS (6000)"
    );
    assert.ok(
      res.nodeMetrics["prom"].rps > 0 && res.nodeMetrics["prom"].rps < 2000,
      "Prometheus sidecar receives lightweight telemetry scrape load"
    );
  });

  it("offloads DB reads when paired with Redis cache and degrades under Chaos fault", () => {
    const nodes = [
      makeNode("c", "client", "Client"),
      makeNode("app", "app-server", "App", { replicas: 6 }),
      makeNode("redis", "redis", "Redis", { replication: true }),
      makeNode("db", "postgresql", "Postgres", { replication: false, readReplicas: 0, sharding: "None" }),
    ];
    const edges = [
      makeEdge("e1", "c", "app"),
      makeEdge("e2", "app", "redis"),
      makeEdge("e3", "app", "db"),
    ];

    const normalRun = runStudioSimulation("HLD", nodes, edges, "peak"); // 15k RPS
    assert.equal(normalRun.nodeMetrics["redis"].rps, 15000);
    assert.equal(normalRun.nodeMetrics["db"].rps, 2700); // 18% cache miss hits DB
    assert.equal(normalRun.nodeMetrics["db"].health, "healthy");

    const chaosRun = runStudioSimulation("HLD", nodes, edges, "chaos"); // 15k RPS + eviction storm
    assert.ok(
      chaosRun.nodeMetrics["db"].rps > 12000,
      "Chaos cache eviction sends >80% of traffic straight to DB"
    );
    assert.equal(chaosRun.nodeMetrics["db"].health, "critical");
    assert.equal(chaosRun.status, "CRITICAL");
  });
});

describe("LLD Structural & SOLID Verifier", () => {
  it("flags unimplemented interfaces as CRITICAL and passes clean Strategy UML", () => {
    const brokenNodes = [
      makeNode("iface", "uml-interface", "PaymentGateway", { stereotype: "interface", methods: ["+ charge()"] }, { x: 0, y: 0 }, "umlNode"),
    ];
    const brokenRes = runStudioSimulation("LLD", brokenNodes, [], "normal");
    assert.equal(brokenRes.status, "CRITICAL");

    const cleanNodes = [
      ...brokenNodes,
      makeNode("impl", "uml-class", "StripeGateway", { stereotype: "class", fields: ["- apiKey"], methods: ["+ charge()"] }, { x: 200, y: 0 }, "umlNode"),
    ];
    const cleanEdges = [makeEdge("e1", "impl", "iface", "Implements")];
    const cleanRes = runStudioSimulation("LLD", cleanNodes, cleanEdges, "normal");
    assert.equal(cleanRes.status, "HEALTHY");
  });
});

describe("Auto-Layout & Multi-Node Alignment", () => {
  it("orders DAG nodes monotonically Left-to-Right and Top-to-Bottom while preserving annotations", () => {
    const nodes = [
      makeNode("db", "postgresql", "DB", {}, { x: 50, y: 50 }),
      makeNode("client", "client", "Client", {}, { x: 600, y: 300 }),
      makeNode("app", "app-server", "App", {}, { x: 300, y: 100 }),
      makeNode("note", "note", "Note", {}, { x: 999, y: 888 }, "annotation"),
    ];
    const edges = [makeEdge("e1", "client", "app"), makeEdge("e2", "app", "db")];

    const lr = autoLayoutGraph(nodes, edges, "LR");
    const posLr = Object.fromEntries(lr.map((n) => [n.id, n.position]));
    assert.ok(posLr["client"].x < posLr["app"].x && posLr["app"].x < posLr["db"].x);
    assert.deepEqual(posLr["note"], { x: 999, y: 888 });

    const tb = autoLayoutGraph(nodes, edges, "TB");
    const posTb = Object.fromEntries(tb.map((n) => [n.id, n.position]));
    assert.ok(posTb["client"].y < posTb["app"].y && posTb["app"].y < posTb["db"].y);
  });

  it("aligns and distributes selected nodes accurately", () => {
    const nodes: Node[] = [
      { ...makeNode("a", "app", "A", {}, { x: 100, y: 40 }), selected: true },
      { ...makeNode("b", "app", "B", {}, { x: 160, y: 120 }), selected: true },
      { ...makeNode("c", "app", "C", {}, { x: 400, y: 200 }), selected: true },
    ];
    const alignedTop = alignSelectedNodes(nodes, "top");
    assert.ok(alignedTop.every((n) => n.position.y === 40));

    const distributedX = distributeSelectedNodes(nodes, "horizontal");
    assert.equal(distributedX[0].position.x, 100);
    assert.equal(distributedX[1].position.x, 250);
    assert.equal(distributedX[2].position.x, 400);
  });
});

describe("Capacity Estimator, Mermaid Exporter & Offline Fallback", () => {
  it("computes QPS, Peak QPS, Storage TB, and Cache RAM accurately", () => {
    const est = estimateSystemCapacity({
      dau: 8_640_000,
      requestsPerUserPerDay: 10, // 86,400,000 req/day => 1,000 avg RPS
      readToWriteRatio: 9, // 900 read RPS, 100 write RPS
      avgPayloadKb: 2,
      peakMultiplier: 4,
      retentionYears: 2,
    });
    assert.equal(est.avgTotalRps, 1000);
    assert.equal(est.avgWriteRps, 100);
    assert.equal(est.avgReadRps, 900);
    assert.equal(est.peakTotalRps, 4000);
    assert.ok(est.totalStorageTb > 0);
    assert.ok(est.recommendedCacheGb > 0);
  });

  it("generates valid Mermaid syntax for HLD flowcharts and LLD class diagrams", () => {
    const hldNodes = [
      makeNode("c-1", "client", "Web Client"),
      makeNode("db-1", "postgresql", "Postgres Primary", { replicas: 2 }),
    ];
    const hldEdges = [makeEdge("e1", "c-1", "db-1", "HTTPS")];
    const mermaidHld = generateMermaidDiagram("HLD", hldNodes, hldEdges);
    assert.ok(mermaidHld.startsWith("flowchart LR"));
    assert.ok(mermaidHld.includes('c_1["Web Client"]'));
    assert.ok(mermaidHld.includes('db_1[("Postgres Primary (2x)")]'));

    const doc = generateMarkdownDesignDoc("Checkout Blueprint", "HLD", hldNodes, hldEdges, 92);
    assert.ok(doc.includes("# Checkout Blueprint (HLD)"));
    assert.ok(doc.includes("**Validation Score:** 92/100"));

    const lldNodes = [
      makeNode("u1", "uml-interface", "CacheStore", { stereotype: "interface", methods: ["+ get(k): string"] }, { x: 0, y: 0 }, "umlNode"),
      makeNode("u2", "uml-class", "RedisStore", { stereotype: "class", fields: ["- ttl: int"], methods: ["+ get(k): string"] }, { x: 0, y: 0 }, "umlNode"),
    ];
    const lldEdges = [makeEdge("le1", "u2", "u1", "Implements")];
    const mermaidLld = generateMermaidDiagram("LLD", lldNodes, lldEdges);
    assert.ok(mermaidLld.startsWith("classDiagram"));
    assert.ok(mermaidLld.includes("<<interface>>"));
    assert.ok(mermaidLld.includes("RedisStore ..|> CacheStore"));
  });

  it("provides complete HLD + LLD fallback catalog and offline local validation", () => {
    assert.ok(FALLBACK_COMPONENTS.some((c) => c.kind === "HLD"));
    assert.ok(FALLBACK_COMPONENTS.some((c) => c.kind === "LLD"));

    const report = validateLocally(
      "HLD",
      [
        makeNode("gw", "api-gateway", "Gateway"),
        makeNode("red", "redis", "Redis"),
        makeNode("db", "postgresql", "Postgres", { replication: false, readReplicas: 0 }),
      ],
      [makeEdge("e1", "gw", "red"), makeEdge("e2", "gw", "db")]
    );
    assert.ok(
      report.findings.some((f) => f.category === "SPOF"),
      "Offline validator should detect un-replicated Postgres SPOF"
    );
  });
});
