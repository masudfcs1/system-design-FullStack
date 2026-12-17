import { ApiResponse } from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

const TOKEN_STORAGE_KEY = "sf_access_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function refreshSession(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) return false;
    const json = (await res.json()) as ApiResponse<{ access_token?: string }>;
    if (json.data?.access_token) {
      setStoredToken(json.data.access_token);
    }
    return true;
  } catch {
    return false;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (res.status === 401 && retryOn401 && !path.startsWith("/auth/")) {
    const refreshed = await refreshSession();
    if (refreshed) {
      return apiFetch<T>(path, options, false);
    }
    setStoredToken(null);
  }

  let body: ApiResponse<T> | null = null;
  try {
    body = (await res.json()) as ApiResponse<T>;
  } catch {
    // non-json
  }

  if (!res.ok || !body?.success) {
    const msg =
      body?.error || body?.message || `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }

  return hydratePrismaJson(body.data);
}

const PRISMA_JSON_KEYS = new Set([
  "nodes",
  "edges",
  "layers",
  "metadata",
  "validationReport",
  "currentArchitecture",
  "appliedActions",
  "currentMetrics",
  "metricsHistory",
  "logs",
  "initialArchitecture",
  "availableActions",
  "expectedSolutions",
  "evaluationRubric",
  "failureConditions",
  "simulationRules",
  "strengths",
  "improvements",
  "weaknesses",
  "recommendations",
  "dimensions",
  "businessRequirements",
  "functionalRequirements",
  "nonFunctionalRequirements",
  "expectedTraffic",
  "constraints",
  "exampleArchitecture",
  "starterTemplate",
  "codeExamples",
  "relatedConcepts",
  "companies",
  "designJson",
  "deterministicReport",
  "aiReport",
  "options",
  "answers",
  "architectureJson",
  "capacityEstimate",
  "skills",
  "learningGoals",
  "notificationPrefs",
  "tags",
  "details",
]);

function hydratePrismaJson<T>(val: T, key?: string): T {
  if (typeof val === "string" && key && PRISMA_JSON_KEYS.has(key)) {
    const trimmed = val.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        return hydratePrismaJson(JSON.parse(trimmed)) as T;
      } catch {
        return val;
      }
    }
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => hydratePrismaJson(item)) as unknown as T;
  }
  if (val && typeof val === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = hydratePrismaJson(v, k);
    }
    return out as T;
  }
  return val;
}
