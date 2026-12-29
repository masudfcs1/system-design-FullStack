"use client";

import React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Badge({
  variant = "default",
  className,
  children,
}: {
  variant?: "default" | "success" | "warning" | "danger" | "info" | "purple";
  className?: string;
  children: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    default:
      "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800/90 dark:text-zinc-300 dark:border-zinc-700/80",
    success:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30",
    warning:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30",
    danger:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30",
    info:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30",
    purple:
      "bg-zinc-100 text-zinc-800 border-zinc-200 dark:bg-zinc-800/90 dark:text-zinc-200 dark:border-zinc-700",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const d = difficulty?.toUpperCase() || "MEDIUM";
  const map: Record<string, "success" | "warning" | "danger" | "info"> = {
    EASY: "success",
    MEDIUM: "warning",
    HARD: "danger",
    EXPERT: "info",
  };
  return <Badge variant={map[d] || "default"}>{d}</Badge>;
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg";
}) {
  const variants: Record<string, string> = {
    primary:
      "bg-zinc-950 hover:bg-zinc-800 text-white border border-zinc-900 dark:bg-zinc-100 dark:hover:bg-zinc-200 dark:text-zinc-950 dark:border-zinc-200 shadow-2xs",
    secondary:
      "bg-zinc-100 hover:bg-zinc-200/80 text-zinc-900 border border-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-100 dark:border-zinc-700",
    outline:
      "bg-white hover:bg-zinc-50 text-zinc-800 border border-zinc-200 dark:bg-transparent dark:hover:bg-zinc-800/70 dark:text-zinc-200 dark:border-zinc-800",
    ghost:
      "bg-transparent hover:bg-zinc-100 text-zinc-600 hover:text-zinc-950 dark:hover:bg-zinc-800/70 dark:text-zinc-400 dark:hover:text-zinc-100 border border-transparent",
    danger:
      "bg-rose-600 hover:bg-rose-500 text-white border border-rose-600 dark:border-rose-500/50",
  };
  const sizes: Record<string, string> = {
    sm: "h-8 px-3 text-xs",
    md: "h-9 px-4 text-xs sm:text-sm",
    lg: "h-11 px-6 text-sm",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-zinc-200/80 dark:bg-zinc-800/70",
        className
      )}
    />
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/30 p-10">
      <div className="mb-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 text-zinc-500 dark:text-zinc-400">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-100">{title}</h3>
      <p className="mt-1 max-w-md text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
