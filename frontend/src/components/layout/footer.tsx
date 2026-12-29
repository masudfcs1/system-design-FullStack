"use client";

import React from "react";
import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useThemeStore } from "@/store/theme";

export function Footer() {
  const { theme, setTheme } = useThemeStore();

  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#09090b] py-14 text-zinc-600 dark:text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="group inline-flex">
              <BrandLogo />
            </Link>

            <p className="text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400 max-w-xs">
              Hands-on system design academy combining visual HLD &amp; LLD
              studios, deterministic incident simulations, structured courses,
              and Staff-level mock interviews.
            </p>

            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 px-3 py-1 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              All simulation engines operational
            </div>
          </div>

          <div className="lg:col-span-2 lg:col-start-6">
            <h4 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
              Studios
            </h4>
            <ul className="mt-3.5 space-y-2.5 text-[13px]">
              <li>
                <Link
                  href="/studio"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  HLD Architecture Studio
                </Link>
              </li>
              <li>
                <Link
                  href="/lld"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  LLD &amp; UML Studio
                </Link>
              </li>
              <li>
                <Link
                  href="/incidents"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  Incident Simulation Lab
                </Link>
              </li>
              <li>
                <Link
                  href="/interview"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  AI Mock Interview
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
              Curriculum
            </h4>
            <ul className="mt-3.5 space-y-2.5 text-[13px]">
              <li>
                <Link
                  href="/learn"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  Learning Paths
                </Link>
              </li>
              <li>
                <Link
                  href="/courses"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  Courses
                </Link>
              </li>
              <li>
                <Link
                  href="/problems"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  HLD &amp; LLD Problems
                </Link>
              </li>
              <li>
                <Link
                  href="/leaderboard"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  Global Leaderboard
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h4 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
              Account
            </h4>
            <ul className="mt-3.5 space-y-2.5 text-[13px]">
              <li>
                <Link
                  href="/community"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  Discussions
                </Link>
              </li>
              <li>
                <Link
                  href="/pricing"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  Plans &amp; Pricing
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  Demo Accounts
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  Learner Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-zinc-200 dark:border-zinc-800/80 pt-6 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} SystemForge. Built with Next.js &amp; Go.</p>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
              DESIGN · SIMULATE · DEBUG
            </span>
            <div className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-0.5">
              <button
                type="button"
                onClick={() => setTheme("light")}
                aria-label="Light theme"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  theme === "light"
                    ? "bg-white text-zinc-950 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                }`}
              >
                <Sun className="h-3 w-3" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                aria-label="Dark theme"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  theme === "dark"
                    ? "bg-zinc-800 text-zinc-100 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                }`}
              >
                <Moon className="h-3 w-3" />
                Dark
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
