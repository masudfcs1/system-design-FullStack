"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, KeyRound, Lock, Plus, ShieldCheck } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { useToastStore } from "@/store/toast";

interface PermissionItem {
  id: string;
  key: string;
  description: string;
}

interface RBACMatrixPayload {
  roles: string[];
  permissions: PermissionItem[];
  matrix: Record<string, string[]>;
  roleCounts: Record<string, number>;
}

export function RbacManagementTab() {
  const currentUser = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const queryClient = useQueryClient();

  const [newKey, setNewKey] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [savingRole, setSavingRole] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["admin-rbac"],
    queryFn: () => apiFetch<RBACMatrixPayload>("/admin/rbac"),
  });

  const togglePermission = async (role: string, permKey: string) => {
    if (!data) return;
    const current = new Set(data.matrix[role] || []);
    if (current.has(permKey)) current.delete(permKey);
    else current.add(permKey);

    setSavingRole(role);
    try {
      await apiFetch(`/admin/rbac/roles/${role}/permissions`, {
        method: "PUT",
        body: JSON.stringify({ permissionKeys: Array.from(current) }),
      });
      pushToast({
        title: `Updated ${role} permissions`,
        description: `${permKey} ${current.has(permKey) ? "granted" : "revoked"}`,
        variant: "success",
      });
      void queryClient.invalidateQueries({ queryKey: ["admin-rbac"] });
    } catch (err) {
      pushToast({
        title: "Permission update blocked",
        description: err instanceof Error ? err.message : "Forbidden",
        variant: "error",
      });
    } finally {
      setSavingRole(null);
    }
  };

  const createPermission = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/rbac/permissions", {
        method: "POST",
        body: JSON.stringify({ key: newKey, description: newDesc }),
      });
      setNewKey("");
      setNewDesc("");
      pushToast({ title: "Permission registered in RBAC matrix", variant: "success" });
      void queryClient.invalidateQueries({ queryKey: ["admin-rbac"] });
    } catch (err) {
      pushToast({
        title: "Failed to create permission",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  if (!data) return null;

  const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";

  return (
    <div className="space-y-6">
      {/* Role Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
        {data.roles.map((r) => {
          const locked = (r === "ADMIN" || r === "SUPER_ADMIN") && !isSuperAdmin;
          return (
            <div key={r} className="p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <Badge
                  variant={
                    r === "SUPER_ADMIN"
                      ? "danger"
                      : r === "ADMIN"
                      ? "info"
                      : r === "INSTRUCTOR"
                      ? "success"
                      : r === "PREMIUM_USER"
                      ? "warning"
                      : "default"
                  }
                >
                  {r}
                </Badge>
                {locked && <Lock className="h-3.5 w-3.5 text-zinc-400" />}
              </div>
              <div className="text-lg font-semibold font-mono text-zinc-950 dark:text-white tabular-nums">
                {data.roleCounts[r] ?? 0} users
              </div>
              <div className="text-[11px] text-zinc-500">
                {(data.matrix[r] || []).length} permissions
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Permission Matrix */}
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-white flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Role-Based Access Control (RBAC) Matrix
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Toggle capabilities per role in PostgreSQL. Modifying ADMIN or SUPER_ADMIN grants requires SUPER_ADMIN clearance.
            </p>
          </div>
          {!isSuperAdmin && (
            <Badge variant="warning">ADMIN Mode (SUPER_ADMIN rows locked)</Badge>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 text-zinc-500 font-mono uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Permission Key</th>
                <th className="py-3 px-4">Description</th>
                {data.roles.map((r) => (
                  <th key={r} className="py-3 px-3 text-center">
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {data.permissions.map((perm) => (
                <tr
                  key={perm.id}
                  className="hover:bg-zinc-50/80 dark:hover:bg-zinc-900/40 transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-blue-600 dark:text-blue-400 font-semibold">
                    {perm.key}
                  </td>
                  <td className="py-3 px-4 text-zinc-600 dark:text-zinc-400 max-w-xs">
                    {perm.description}
                  </td>
                  {data.roles.map((r) => {
                    const checked = (data.matrix[r] || []).includes(perm.key);
                    const locked =
                      (r === "ADMIN" || r === "SUPER_ADMIN") && !isSuperAdmin;
                    return (
                      <td key={r} className="py-3 px-3 text-center">
                        <button
                          type="button"
                          disabled={locked || savingRole === r}
                          onClick={() => togglePermission(r, perm.key)}
                          title={
                            locked
                              ? "SUPER_ADMIN required"
                              : `Toggle ${perm.key} for ${r}`
                          }
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            checked
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:text-emerald-400"
                              : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-400 hover:border-zinc-400 dark:hover:border-zinc-500"
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create New Permission */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-zinc-950 dark:text-white mb-3 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-zinc-500" />
          Register Custom RBAC Permission
        </h3>
        <form onSubmit={createPermission} className="flex flex-wrap gap-3 text-xs">
          <input
            required
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder="e.g. billing:refund"
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-zinc-950 dark:text-white font-mono w-52 focus:border-blue-500 focus:outline-none"
          />
          <input
            required
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Human-readable permission description..."
            className="flex-1 min-w-[240px] rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-zinc-950 dark:text-white focus:border-blue-500 focus:outline-none"
          />
          <Button type="submit" size="sm">
            <Plus className="h-3.5 w-3.5" /> Add Permission
          </Button>
        </form>
      </Card>
    </div>
  );
}
