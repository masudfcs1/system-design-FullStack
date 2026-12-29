import type { Edge, Node } from "@xyflow/react";

function sanitizeMermaidId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_]/g, "_");
  return /^[a-zA-Z_]/.test(cleaned) ? cleaned : `n_${cleaned}`;
}

function escapeMermaidLabel(raw: string): string {
  return raw.replace(/"/g, "'").replace(/[\r\n]+/g, " ").trim();
}

export function generateMermaidDiagram(
  mode: "HLD" | "LLD",
  nodes: Node[],
  edges: Edge[]
): string {
  const activeNodes = nodes.filter(
    (n) => n.type !== "annotation" && n.type !== "group"
  );

  if (mode === "LLD") {
    const lines: string[] = ["classDiagram"];
    const idToClass = new Map<string, string>();

    activeNodes.forEach((n, idx) => {
      const d = (n.data || {}) as Record<string, unknown>;
      const rawName = String(d.label || `Entity${idx + 1}`).replace(/[^a-zA-Z0-9_]/g, "");
      const className = rawName || `Entity${idx + 1}`;
      idToClass.set(n.id, className);

      const cfg = (d.config || {}) as Record<string, unknown>;
      const stereotype = String(cfg.stereotype || "class");
      const fields = Array.isArray(cfg.fields) ? (cfg.fields as string[]) : [];
      const methods = Array.isArray(cfg.methods) ? (cfg.methods as string[]) : [];

      lines.push(`  class ${className} {`);
      if (stereotype === "interface" || stereotype === "abstract" || stereotype === "enum") {
        lines.push(`    <<${stereotype}>>`);
      }
      for (const f of fields) {
        if (f.trim()) lines.push(`    ${escapeMermaidLabel(f)}`);
      }
      for (const m of methods) {
        if (m.trim()) lines.push(`    ${escapeMermaidLabel(m)}`);
      }
      lines.push("  }");
    });

    for (const e of edges) {
      const src = idToClass.get(e.source);
      const dst = idToClass.get(e.target);
      if (!src || !dst) continue;
      const lbl = String(e.label || "").toLowerCase();
      const arrow = lbl.includes("implement")
        ? "..|>"
        : lbl.includes("inherit")
        ? "--|>"
        : lbl.includes("compos")
        ? "*--"
        : lbl.includes("aggreg")
        ? "o--"
        : "-->";
      const suffix = e.label ? ` : ${escapeMermaidLabel(String(e.label))}` : "";
      lines.push(`  ${src} ${arrow} ${dst}${suffix}`);
    }

    return lines.join("\n");
  }

  // HLD Flowchart
  const lines: string[] = ["flowchart LR"];
  const validIds = new Set<string>();

  for (const n of activeNodes) {
    const mid = sanitizeMermaidId(n.id);
    validIds.add(n.id);
    const d = (n.data || {}) as Record<string, unknown>;
    const label = escapeMermaidLabel(String(d.label || n.id));
    const ct = String(d.componentType || "").toLowerCase();
    const cfg = (d.config || {}) as Record<string, unknown>;
    const replicas = Number(cfg.replicas ?? 1);
    const suffix = replicas > 1 ? ` (${replicas}x)` : "";

    if (
      ct.includes("postgres") ||
      ct.includes("mysql") ||
      ct.includes("mongo") ||
      ct.includes("cassandra") ||
      ct.includes("dynamo") ||
      ct.includes("redis") ||
      ct.includes("db")
    ) {
      lines.push(`  ${mid}[("${label}${suffix}")]`);
    } else if (ct.includes("kafka") || ct.includes("rabbit") || ct.includes("sqs") || ct.includes("pubsub")) {
      lines.push(`  ${mid}[["${label}${suffix}"]]`);
    } else {
      lines.push(`  ${mid}["${label}${suffix}"]`);
    }
  }

  for (const e of edges) {
    if (!validIds.has(e.source) || !validIds.has(e.target)) continue;
    const src = sanitizeMermaidId(e.source);
    const dst = sanitizeMermaidId(e.target);
    const lbl = e.label ? `|"${escapeMermaidLabel(String(e.label))}"| ` : "";
    lines.push(`  ${src} -->${lbl}${dst}`);
  }

  return lines.join("\n");
}

export function generateMarkdownDesignDoc(
  title: string,
  mode: "HLD" | "LLD",
  nodes: Node[],
  edges: Edge[],
  score?: number
): string {
  const mermaid = generateMermaidDiagram(mode, nodes, edges);
  const activeNodes = nodes.filter(
    (n) => n.type !== "annotation" && n.type !== "group"
  );

  const inventory = activeNodes
    .map((n) => {
      const d = (n.data || {}) as Record<string, unknown>;
      const lbl = String(d.label || n.id);
      const ct = String(d.componentType || mode);
      return `- **${lbl}** (\`${ct}\`)`;
    })
    .join("\n");

  return [
    `# ${title} (${mode})`,
    score !== undefined ? `\n**Validation Score:** ${score}/100\n` : "",
    "## Architecture Diagram",
    "```mermaid",
    mermaid,
    "```",
    "",
    `## Component Inventory (${activeNodes.length})`,
    inventory || "- _No components_",
    "",
  ]
    .filter((line) => line !== "")
    .join("\n");
}
