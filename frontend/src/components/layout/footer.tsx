import React from "react";
import Link from "next/link";
import { Cpu } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#060911] py-12 text-slate-400">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2 text-white font-bold">
              <Cpu className="h-5 w-5 text-indigo-400" />
              SystemForge
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              Interactive System Design Engineering Academy combining HLD & LLD
              studios, deterministic incident simulations, structured courses,
              and AI mock interviews.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Engineering Studios
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li><Link href="/studio" className="hover:text-white">HLD Architecture Studio</Link></li>
              <li><Link href="/lld" className="hover:text-white">LLD & UML Studio</Link></li>
              <li><Link href="/incidents" className="hover:text-white">Incident Simulation Lab</Link></li>
              <li><Link href="/interview" className="hover:text-white">AI Mock Interview</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Curriculum & Practice
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li><Link href="/learn" className="hover:text-white">Learning Paths</Link></li>
              <li><Link href="/courses" className="hover:text-white">All Courses (8)</Link></li>
              <li><Link href="/problems" className="hover:text-white">HLD & LLD Problems (27)</Link></li>
              <li><Link href="/leaderboard" className="hover:text-white">Global Leaderboard</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Resources & Community
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li><Link href="/community" className="hover:text-white">Architecture Discussions</Link></li>
              <li><Link href="/pricing" className="hover:text-white">Plans & Pricing</Link></li>
              <li><Link href="/login" className="hover:text-white">Demo Accounts</Link></li>
              <li><Link href="/dashboard" className="hover:text-white">Learner Dashboard</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between border-t border-slate-800/80 pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SystemForge Engineering Academy. Built with Next.js & Go.</p>
          <p className="mt-2 sm:mt-0">LEARN → PRACTICE → DESIGN → SIMULATE → DEBUG → IMPROVE</p>
        </div>
      </div>
    </footer>
  );
}
