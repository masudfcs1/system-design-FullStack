import type { Edge, Node } from "@xyflow/react";

export type UmlCodeLanguage = "typescript" | "go" | "java" | "python";

export const UML_CODE_LANGUAGES: {
  id: UmlCodeLanguage;
  label: string;
  ext: string;
}[] = [
  { id: "typescript", label: "TypeScript", ext: "ts" },
  { id: "go", label: "Go", ext: "go" },
  { id: "java", label: "Java", ext: "java" },
  { id: "python", label: "Python", ext: "py" },
];

type Visibility = "public" | "private" | "protected";

interface ParsedField {
  visibility: Visibility;
  name: string;
  type: string;
  raw: string;
}

interface ParsedParam {
  name: string;
  type: string;
}

interface ParsedMethod {
  visibility: Visibility;
  name: string;
  params: ParsedParam[];
  returnType: string;
}

interface UmlEntity {
  id: string;
  name: string;
  stereotype: string;
  fields: ParsedField[];
  methods: ParsedMethod[];
  enumValues: string[];
  extendsList: string[];
  implementsList: string[];
  composedRefs: { name: string; target: string; isCollection: boolean }[];
}

function toPascalCase(raw: string, fallback = "Entity"): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9]+/g, " ").trim();
  if (!cleaned) return fallback;
  const parts = cleaned.split(/\s+/);
  const joined = parts
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
  return /^[0-9]/.test(joined) ? `T${joined}` : joined;
}

function toCamelCase(raw: string, fallback = "field"): string {
  const pascal = toPascalCase(raw, fallback);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

function toSnakeCase(raw: string, fallback = "field"): string {
  const cleaned = raw
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `v_${cleaned}` : cleaned;
}

function parseVisibility(line: string): { visibility: Visibility; rest: string } {
  const trimmed = line.trim();
  if (trimmed.startsWith("-")) {
    return { visibility: "private", rest: trimmed.slice(1).trim() };
  }
  if (trimmed.startsWith("#")) {
    return { visibility: "protected", rest: trimmed.slice(1).trim() };
  }
  if (trimmed.startsWith("+")) {
    return { visibility: "public", rest: trimmed.slice(1).trim() };
  }
  return { visibility: "public", rest: trimmed };
}

function parseFieldLine(line: string): ParsedField | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  const { visibility, rest } = parseVisibility(trimmed);
  const colonIdx = rest.indexOf(":");
  if (colonIdx === -1) {
    const name = toCamelCase(rest, "value");
    return { visibility, name, type: "string", raw: rest };
  }
  const name = toCamelCase(rest.slice(0, colonIdx), "value");
  const type = rest.slice(colonIdx + 1).trim() || "string";
  return { visibility, name, type, raw: rest };
}

function parseParams(paramStr: string): ParsedParam[] {
  const trimmed = paramStr.trim();
  if (!trimmed) return [];
  return trimmed
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((part, idx) => {
      const colonIdx = part.indexOf(":");
      if (colonIdx === -1) {
        return { name: toCamelCase(part, `arg${idx + 1}`), type: "any" };
      }
      return {
        name: toCamelCase(part.slice(0, colonIdx), `arg${idx + 1}`),
        type: part.slice(colonIdx + 1).trim() || "any",
      };
    });
}

function parseMethodLine(line: string): ParsedMethod | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  const { visibility, rest } = parseVisibility(trimmed);
  const openParen = rest.indexOf("(");
  const closeParen = rest.indexOf(")");
  if (openParen === -1) {
    const colonIdx = rest.indexOf(":");
    const name = toCamelCase(
      colonIdx === -1 ? rest : rest.slice(0, colonIdx),
      "execute"
    );
    const returnType =
      colonIdx === -1 ? "void" : rest.slice(colonIdx + 1).trim() || "void";
    return { visibility, name, params: [], returnType };
  }
  const name = toCamelCase(rest.slice(0, openParen), "execute");
  const paramStr =
    closeParen > openParen ? rest.slice(openParen + 1, closeParen) : "";
  const afterParen = closeParen !== -1 ? rest.slice(closeParen + 1).trim() : "";
  const returnType = afterParen.startsWith(":")
    ? afterParen.slice(1).trim() || "void"
    : "void";
  return {
    visibility,
    name,
    params: parseParams(paramStr),
    returnType,
  };
}

function mapType(rawType: string, lang: UmlCodeLanguage): string {
  const t = rawType.trim();
  const lower = t.toLowerCase();
  if (!t || lower === "any" || lower === "object") {
    if (lang === "typescript") return "unknown";
    if (lang === "go") return "any";
    if (lang === "java") return "Object";
    return "Any";
  }
  if (lower === "void" || lower === "none") {
    if (lang === "python") return "None";
    if (lang === "go") return "";
    return "void";
  }
  if (lower === "string" || lower === "str") {
    if (lang === "java") return "String";
    if (lang === "python") return "str";
    return "string";
  }
  if (lower === "int" || lower === "integer" || lower === "int64" || lower === "long") {
    if (lang === "typescript") return "number";
    if (lang === "go") return "int";
    if (lang === "java") return "int";
    return "int";
  }
  if (lower === "number" || lower === "float" || lower === "float64" || lower === "double" || lower === "decimal") {
    if (lang === "typescript") return "number";
    if (lang === "go") return "float64";
    if (lang === "java") return "double";
    return "float";
  }
  if (lower === "bool" || lower === "boolean") {
    if (lang === "typescript") return "boolean";
    if (lang === "go") return "bool";
    if (lang === "java") return "boolean";
    return "bool";
  }
  return t;
}

function buildEntities(nodes: Node[], edges: Edge[]): UmlEntity[] {
  const umlNodes = nodes.filter(
    (n) => n.type === "umlNode" || String(n.data?.componentType || "").startsWith("uml-")
  );
  const idToName = new Map<string, string>();
  const usedNames = new Set<string>();

  for (const n of umlNodes) {
    const base = toPascalCase(String(n.data?.label || "Class"), "Class");
    let unique = base;
    let suffix = 2;
    while (usedNames.has(unique)) {
      unique = `${base}${suffix++}`;
    }
    usedNames.add(unique);
    idToName.set(n.id, unique);
  }

  const entities = new Map<string, UmlEntity>();
  for (const n of umlNodes) {
    const cfg = (n.data?.config || {}) as Record<string, unknown>;
    const stereotype = String(cfg.stereotype || "class").toLowerCase();
    const rawFields = Array.isArray(cfg.fields) ? (cfg.fields as string[]) : [];
    const rawMethods = Array.isArray(cfg.methods) ? (cfg.methods as string[]) : [];

    const enumValues =
      stereotype === "enum"
        ? rawFields
            .map((f) =>
              f
                .replace(/^[+\-#]\s*/, "")
                .replace(/[^a-zA-Z0-9_]+/g, "_")
                .toUpperCase()
            )
            .filter(Boolean)
        : [];

    const fields =
      stereotype === "enum"
        ? []
        : rawFields.map(parseFieldLine).filter((f): f is ParsedField => f !== null);
    const methods = rawMethods
      .map(parseMethodLine)
      .filter((m): m is ParsedMethod => m !== null);

    entities.set(n.id, {
      id: n.id,
      name: idToName.get(n.id) || "Entity",
      stereotype,
      fields,
      methods,
      enumValues,
      extendsList: [],
      implementsList: [],
      composedRefs: [],
    });
  }

  for (const edge of edges) {
    const src = entities.get(edge.source);
    const tgt = entities.get(edge.target);
    if (!src || !tgt) continue;

    const lbl = String(edge.label || "association").toLowerCase();
    if (lbl.includes("implement") || lbl.includes("realize")) {
      if (!src.implementsList.includes(tgt.name)) {
        src.implementsList.push(tgt.name);
      }
    } else if (lbl.includes("inherit") || lbl.includes("extend")) {
      if (!src.extendsList.includes(tgt.name)) {
        src.extendsList.push(tgt.name);
      }
    } else {
      const refName = toCamelCase(tgt.name, "ref");
      const alreadyHasField = src.fields.some(
        (f) => f.type.toLowerCase().includes(tgt.name.toLowerCase()) || f.name === refName
      );
      if (!alreadyHasField && !src.composedRefs.some((r) => r.target === tgt.name)) {
        src.composedRefs.push({
          name: refName,
          target: tgt.name,
          isCollection: lbl.includes("aggregat") || lbl.includes("many") || lbl.includes("1..*"),
        });
      }
    }
  }

  // Order: enums -> interfaces -> abstract classes -> concrete classes
  const rank = (s: string) =>
    s === "enum" ? 0 : s === "interface" ? 1 : s === "abstract" ? 2 : 3;

  return Array.from(entities.values()).sort((a, b) => rank(a.stereotype) - rank(b.stereotype));
}

function generateTypeScript(entities: UmlEntity[]): string {
  const blocks: string[] = [
    "// Generated from SystemForge LLD Studio UML Canvas",
  ];

  for (const e of entities) {
    if (e.stereotype === "enum") {
      const vals = e.enumValues.length ? e.enumValues : ["PENDING", "ACTIVE"];
      blocks.push(
        `export enum ${e.name} {\n${vals.map((v) => `  ${v} = "${v}",`).join("\n")}\n}`
      );
      continue;
    }

    if (e.stereotype === "interface") {
      const ext = e.extendsList.length ? ` extends ${e.extendsList.join(", ")}` : "";
      const members: string[] = [];
      for (const f of e.fields) {
        members.push(`  ${f.name}: ${mapType(f.type, "typescript")};`);
      }
      for (const m of e.methods) {
        const params = m.params
          .map((p) => `${p.name}: ${mapType(p.type, "typescript")}`)
          .join(", ");
        members.push(`  ${m.name}(${params}): ${mapType(m.returnType, "typescript")};`);
      }
      blocks.push(`export interface ${e.name}${ext} {\n${members.join("\n") || "  // contract methods"}\n}`);
      continue;
    }

    const isAbstract = e.stereotype === "abstract";
    const ext = e.extendsList.length ? ` extends ${e.extendsList[0]}` : "";
    const impl = e.implementsList.length ? ` implements ${e.implementsList.join(", ")}` : "";
    const lines: string[] = [];

    for (const f of e.fields) {
      lines.push(`  ${f.visibility} ${f.name}: ${mapType(f.type, "typescript")};`);
    }
    for (const r of e.composedRefs) {
      const refType = r.isCollection ? `${r.target}[]` : r.target;
      lines.push(`  private ${r.name}: ${refType};`);
    }

    const ctorParams = [
      ...e.fields.map((f) => `${f.name}: ${mapType(f.type, "typescript")}`),
      ...e.composedRefs.map(
        (r) => `${r.name}: ${r.isCollection ? `${r.target}[]` : r.target}`
      ),
    ];
    if (ctorParams.length > 0) {
      lines.push("");
      lines.push(`  constructor(${ctorParams.join(", ")}) {`);
      if (e.extendsList.length) lines.push("    super();");
      for (const f of e.fields) lines.push(`    this.${f.name} = ${f.name};`);
      for (const r of e.composedRefs) lines.push(`    this.${r.name} = ${r.name};`);
      lines.push("  }");
    }

    for (const m of e.methods) {
      const params = m.params
        .map((p) => `${p.name}: ${mapType(p.type, "typescript")}`)
        .join(", ");
      const ret = mapType(m.returnType, "typescript");
      lines.push("");
      if (isAbstract) {
        lines.push(`  ${m.visibility} abstract ${m.name}(${params}): ${ret};`);
      } else {
        lines.push(`  ${m.visibility} ${m.name}(${params}): ${ret} {`);
        lines.push(`    throw new Error("Method ${e.name}.${m.name} not implemented.");`);
        lines.push("  }");
      }
    }

    blocks.push(
      `export ${isAbstract ? "abstract " : ""}class ${e.name}${ext}${impl} {\n${lines.join("\n") || "  // attributes & methods"}\n}`
    );
  }

  return blocks.join("\n\n");
}

function generateGo(entities: UmlEntity[]): string {
  const blocks: string[] = [
    "// Generated from SystemForge LLD Studio UML Canvas",
    "package lld",
  ];

  for (const e of entities) {
    if (e.stereotype === "enum") {
      const vals = e.enumValues.length ? e.enumValues : ["PENDING", "ACTIVE"];
      blocks.push(
        `type ${e.name} string\n\nconst (\n${vals
          .map((v) => `\t${e.name}${toPascalCase(v.toLowerCase())} ${e.name} = "${v}"`)
          .join("\n")}\n)`
      );
      continue;
    }

    if (e.stereotype === "interface") {
      const lines: string[] = [];
      for (const ext of e.extendsList) lines.push(`\t${ext}`);
      for (const m of e.methods) {
        const methodName = toPascalCase(m.name);
        const params = m.params
          .map((p) => `${p.name} ${mapType(p.type, "go")}`)
          .join(", ");
        const ret = mapType(m.returnType, "go");
        lines.push(`\t${methodName}(${params})${ret ? ` ${ret}` : ""}`);
      }
      blocks.push(`type ${e.name} interface {\n${lines.join("\n") || "\t// contract methods"}\n}`);
      continue;
    }

    const structLines: string[] = [];
    for (const ext of e.extendsList) structLines.push(`\t${ext}`);
    for (const f of e.fields) {
      const fieldName = f.visibility === "public" ? toPascalCase(f.name) : f.name;
      structLines.push(`\t${fieldName} ${mapType(f.type, "go")}`);
    }
    for (const r of e.composedRefs) {
      const refType = r.isCollection ? `[]*${r.target}` : `*${r.target}`;
      structLines.push(`\t${r.name} ${refType}`);
    }

    const parts: string[] = [];
    if (e.implementsList.length) {
      parts.push(`// Implements: ${e.implementsList.join(", ")}`);
    }
    parts.push(`type ${e.name} struct {\n${structLines.join("\n")}\n}`);

    const recv = e.name.charAt(0).toLowerCase();
    for (const m of e.methods) {
      const methodName = m.visibility === "public" ? toPascalCase(m.name) : m.name;
      const params = m.params
        .map((p) => `${p.name} ${mapType(p.type, "go")}`)
        .join(", ");
      const ret = mapType(m.returnType, "go");
      parts.push(
        `func (${recv} *${e.name}) ${methodName}(${params})${ret ? ` ${ret}` : ""} {\n\tpanic("not implemented")\n}`
      );
    }

    blocks.push(parts.join("\n\n"));
  }

  return blocks.join("\n\n");
}

function generateJava(entities: UmlEntity[]): string {
  const blocks: string[] = [
    "// Generated from SystemForge LLD Studio UML Canvas",
    "import java.util.*;",
  ];

  for (const e of entities) {
    if (e.stereotype === "enum") {
      const vals = e.enumValues.length ? e.enumValues : ["PENDING", "ACTIVE"];
      blocks.push(`public enum ${e.name} {\n    ${vals.join(", ")}\n}`);
      continue;
    }

    if (e.stereotype === "interface") {
      const ext = e.extendsList.length ? ` extends ${e.extendsList.join(", ")}` : "";
      const methods = e.methods.map((m) => {
        const params = m.params
          .map((p) => `${mapType(p.type, "java")} ${p.name}`)
          .join(", ");
        return `    ${mapType(m.returnType, "java")} ${m.name}(${params});`;
      });
      blocks.push(`public interface ${e.name}${ext} {\n${methods.join("\n") || "    // contract methods"}\n}`);
      continue;
    }

    const isAbstract = e.stereotype === "abstract";
    const ext = e.extendsList.length ? ` extends ${e.extendsList[0]}` : "";
    const impl = e.implementsList.length ? ` implements ${e.implementsList.join(", ")}` : "";
    const lines: string[] = [];

    for (const f of e.fields) {
      lines.push(`    ${f.visibility} ${mapType(f.type, "java")} ${f.name};`);
    }
    for (const r of e.composedRefs) {
      const refType = r.isCollection ? `List<${r.target}>` : r.target;
      lines.push(`    private ${refType} ${r.name};`);
    }

    for (const m of e.methods) {
      const params = m.params
        .map((p) => `${mapType(p.type, "java")} ${p.name}`)
        .join(", ");
      const ret = mapType(m.returnType, "java");
      lines.push("");
      if (isAbstract) {
        lines.push(`    ${m.visibility} abstract ${ret} ${m.name}(${params});`);
      } else {
        lines.push(`    ${m.visibility} ${ret} ${m.name}(${params}) {`);
        lines.push(`        throw new UnsupportedOperationException("${e.name}.${m.name}");`);
        lines.push("    }");
      }
    }

    blocks.push(
      `public ${isAbstract ? "abstract " : ""}class ${e.name}${ext}${impl} {\n${lines.join("\n") || "    // attributes & methods"}\n}`
    );
  }

  return blocks.join("\n\n");
}

function generatePython(entities: UmlEntity[]): string {
  const blocks: string[] = [
    "# Generated from SystemForge LLD Studio UML Canvas",
    "from abc import ABC, abstractmethod\nfrom enum import Enum\nfrom typing import Any, List",
  ];

  for (const e of entities) {
    if (e.stereotype === "enum") {
      const vals = e.enumValues.length ? e.enumValues : ["PENDING", "ACTIVE"];
      blocks.push(
        `class ${e.name}(Enum):\n${vals.map((v) => `    ${v} = "${v}"`).join("\n")}`
      );
      continue;
    }

    const isInterfaceOrAbstract =
      e.stereotype === "interface" || e.stereotype === "abstract";
    const bases = [
      ...e.extendsList,
      ...e.implementsList,
      ...(isInterfaceOrAbstract ? ["ABC"] : []),
    ];
    const baseClause = bases.length ? `(${bases.join(", ")})` : "";
    const lines: string[] = [];

    if (!isInterfaceOrAbstract) {
      const initArgs = [
        ...e.fields.map((f) => `${toSnakeCase(f.name)}: ${mapType(f.type, "python")}`),
        ...e.composedRefs.map(
          (r) => `${toSnakeCase(r.name)}: ${r.isCollection ? `List[${r.target}]` : r.target}`
        ),
      ];
      if (initArgs.length > 0) {
        lines.push(`    def __init__(self, ${initArgs.join(", ")}) -> None:`);
        for (const f of e.fields) {
          const prefix =
            f.visibility === "private" ? "__" : f.visibility === "protected" ? "_" : "";
          const sn = toSnakeCase(f.name);
          lines.push(`        self.${prefix}${sn} = ${sn}`);
        }
        for (const r of e.composedRefs) {
          const sn = toSnakeCase(r.name);
          lines.push(`        self._${sn} = ${sn}`);
        }
      }
    }

    for (const m of e.methods) {
      const prefix =
        m.visibility === "private" ? "__" : m.visibility === "protected" ? "_" : "";
      const methodName = `${prefix}${toSnakeCase(m.name)}`;
      const params = m.params
        .map((p) => `${toSnakeCase(p.name)}: ${mapType(p.type, "python")}`)
        .join(", ");
      const selfParams = params ? `self, ${params}` : "self";
      const ret = mapType(m.returnType, "python");

      if (lines.length > 0) lines.push("");
      if (isInterfaceOrAbstract) {
        lines.push("    @abstractmethod");
      }
      lines.push(`    def ${methodName}(${selfParams}) -> ${ret}:`);
      lines.push(
        isInterfaceOrAbstract
          ? "        ..."
          : `        raise NotImplementedError("${e.name}.${methodName}")`
      );
    }

    blocks.push(
      `class ${e.name}${baseClause}:\n${lines.join("\n") || "    pass"}`
    );
  }

  return blocks.join("\n\n");
}

export function generateCodeFromUml(
  nodes: Node[],
  edges: Edge[],
  language: UmlCodeLanguage
): string {
  const entities = buildEntities(nodes, edges);
  if (entities.length === 0) {
    const commentPrefix = language === "python" ? "#" : "//";
    return `${commentPrefix} Add UML classes, interfaces, or enums on the canvas to generate ${language} code.`;
  }

  switch (language) {
    case "typescript":
      return generateTypeScript(entities);
    case "go":
      return generateGo(entities);
    case "java":
      return generateJava(entities);
    case "python":
      return generatePython(entities);
  }
}
