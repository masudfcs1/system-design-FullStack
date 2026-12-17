export type Role = "USER" | "PREMIUM_USER" | "INSTRUCTOR" | "ADMIN" | "SUPER_ADMIN";

export interface User {
  id: string;
  email: string;
  name?: string;
  role: Role;
  status: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  error?: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token?: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface InspectorField {
  key: string;
  label: string;
  type: "select" | "number" | "boolean" | "text";
  options?: string[];
  description?: string;
}

export interface ComponentDefinition {
  id: string;
  name: string;
  category: string;
  kind: "HLD" | "LLD";
  icon: string;
  color: string;
  description: string;
  responsibilities: string[];
  defaultConfig: Record<string, unknown>;
  inspectorFields: InspectorField[];
  protocols: string[];
  documentation: string;
}

export interface ValidationFinding {
  id: string;
  severity: "error" | "warning" | "info";
  category: string;
  nodeId?: string;
  title: string;
  message: string;
  recommendation: string;
}

export interface ValidationReport {
  score: number;
  passedChecks: number;
  totalChecks: number;
  status: "HEALTHY" | "NEEDS_IMPROVEMENT" | "CRITICAL_ISSUES";
  summary: string;
  findings: ValidationFinding[];
  strengths: string[];
  componentCounts: Record<string, number>;
  detectedPatterns: string[];
}

export interface AIReviewReport {
  providerMode: "OPENAI" | "GEMINI" | "DETERMINISTIC";
  modelUsed: string;
  overallAssessment: string;
  score: number;
  strengths: string[];
  weaknesses: string[];
  scalabilityConcerns: string[];
  availabilityConcerns: string[];
  consistencyConcerns: string[];
  securityConcerns: string[];
  performanceBottlenecks: string[];
  costOptimization: string[];
  recommendedImprovements: string[];
  followUpQuestions: string[];
}

export interface MetricsSnapshot {
  tick: number;
  timestamp: string;
  incomingRps: number;
  throughputRps: number;
  latencyMs: number;
  errorRatePct: number;
  dbConnectionsPct: number;
  cacheHitRatioPct: number;
  cpuPct: number;
  memoryPct: number;
  queueDepth: number;
  availabilityPct: number;
  serviceHealth: Record<string, "HEALTHY" | "DEGRADED" | "CRITICAL">;
}

export interface SimulationLog {
  tick: number;
  timestamp: string;
  level: "INFO" | "WARN" | "ERROR" | "RECOVERY";
  service: string;
  message: string;
}
