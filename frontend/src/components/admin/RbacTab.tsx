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
      {/* Role Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {data.roles.map((r) => {
          const locked = (r === "ADMIN" || r === "SUPER_ADMIN") && !isSuperAdmin;
          return (
            <Card key={r} className="p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <Badge
                  variant={
                    r === "SUPER_ADMIN"
                      ? "danger"
                      : r === "ADMIN"
                      ? "purple"
                      : r === "INSTRUCTOR"
                      ? "info"
                      : r === "PREMIUM_USER"
                      ? "warning"
                      : "default"
                  }
                >
                  {r}
                </Badge>
                {locked && <Lock className="h-3.5 w-3.5 text-slate-500" />}
              </div>
              <div className="text-xl font-bold font-mono text-white">
                {data.roleCounts[r] ?? 0} users
              </div>
              <div className="text-[11px] text-slate-400">
                {(data.matrix[r] || []).length} active permissions
              </div>
            </Card>
          );
        })}
      </div>

      {/* Interactive Permission Matrix */}
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-indigo-400" />
              Role-Based Access Control (RBAC) Matrix
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Toggle capabilities per role in PostgreSQL. Modifying ADMIN or SUPER_ADMIN grants requires SUPER_ADMIN clearance.
            </p>
          </div>
          {!isSuperAdmin && (
            <Badge variant="warning">ADMIN Mode (SUPER_ADMIN rows locked)</Badge>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-900/80 text-slate-400 uppercase text-[11px]">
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
            <tbody className="divide-y divide-slate-800/70">
              {data.permissions.map((perm) => (
                <tr key={perm.id} className="hover:bg-slate-900/40">
                  <td className="py-3 px-4 font-mono text-indigo-300 font-semibold">
                    {perm.key}
                  </td>
                  <td className="py-3 px-4 text-slate-400 max-w-xs">
                    {perm.description}
                  </td>
                  {data.roles.map((r) => {
                    const checked = (data.matrix[r] || []).includes(perm.key);
                    const locked =
                      (r === "ADMIN" || r === "SUPER_ADMIN") && !isSuperAdmin;
                    return (
                      <td key={r} className="py-3 px-3 text-center">
                        <button
                          disabled={locked || savingRole === r}
                          onClick={() => togglePermission(r, perm.key)}
                          title={
                            locked
                              ? "SUPER_ADMIN required"
                              : `Toggle ${perm.key} for ${r}`
                          }
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            checked
                              ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
                              : "border-slate-700 bg-slate-900 text-slate-600 hover:border-slate-500"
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
        <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-indigo-400" />
          Register Custom RBAC Permission
        </h3>
        <form onSubmit={createPermission} className="flex flex-wrap gap-3 text-xs">
          <input
            required
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder="e.g. billing:refund"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono w-52"
          />
          <input
            required
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Human-readable permission description..."
            className="flex-1 min-w-[240px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
          />
          <Button type="submit" size="sm">
            <Plus className="h-3.5 w-3.5" /> Add Permission
          </Button>
        </form>
      </Card>
    </div>
  );
}
