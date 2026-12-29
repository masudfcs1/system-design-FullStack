import React from "react";
import Link from "next/link";
import { Cpu } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.07] bg-[#04070f] py-14 text-slate-400">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-blue-600 to-cyan-500 text-white shadow-md shadow-indigo-950/60">
                <Cpu className="h-4 w-4" />
              </div>
              <div className="leading-tight">
                <span className="text-sm font-bold tracking-tight text-white">
                  SystemForge
                </span>
                <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-indigo-400">
                  Engineering Academy
                </span>
              </div>
            </Link>

            <p className="text-xs leading-relaxed text-slate-400 max-w-xs">
              Interactive System Design Engineering Academy combining HLD &amp; LLD
              studios, deterministic incident simulations, structured courses,
              and Staff-level AI mock interviews.
            </p>

            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/[0.07] px-3 py-1 text-[11px] font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              All Simulation Engines Operational
            </div>
          </div>

          <div className="lg:col-span-2 lg:col-start-6">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200">
              Engineering Studios
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <Link href="/studio" className="hover:text-white transition-colors">
                  HLD Architecture Studio
                </Link>
              </li>
              <li>
                <Link href="/lld" className="hover:text-white transition-colors">
                  LLD &amp; UML Studio
                </Link>
              </li>
              <li>
                <Link href="/incidents" className="hover:text-white transition-colors">
                  Incident Simulation Lab
                </Link>
              </li>
              <li>
                <Link href="/interview" className="hover:text-white transition-colors">
                  AI Mock Interview
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200">
              Curriculum &amp; Practice
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <Link href="/learn" className="hover:text-white transition-colors">
                  Learning Paths
                </Link>
              </li>
              <li>
                <Link href="/courses" className="hover:text-white transition-colors">
                  All Courses
                </Link>
              </li>
              <li>
                <Link href="/problems" className="hover:text-white transition-colors">
                  HLD &amp; LLD Problems
                </Link>
              </li>
              <li>
                <Link href="/leaderboard" className="hover:text-white transition-colors">
                  Global Leaderboard
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200">
              Community &amp; Account
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <Link href="/community" className="hover:text-white transition-colors">
                  Discussions
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-white transition-colors">
                  Plans &amp; Pricing
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  Demo Accounts
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-white transition-colors">
                  Learner Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.07] pt-6 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} SystemForge Engineering Academy. Built
            with Next.js &amp; Go.
          </p>
          <p className="font-mono text-[11px] tracking-wide text-slate-500">
            LEARN → ARCHITECT → VALIDATE → SIMULATE → DEBUG
          </p>
        </div>
      </div>
    </footer>
  );
}
