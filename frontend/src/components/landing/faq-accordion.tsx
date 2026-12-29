"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";

export interface FaqItem {
  q: string;
  a: string;
}

const DEFAULT_FAQS: FaqItem[] = [
  {
    q: "How does deterministic architecture validation work?",
    a: "Every diagram you build in the HLD Studio is checked by our Go rules engine for single points of failure, missing caching tiers, unbalanced ingress, direct client-to-database edges, and missing observability—with optional Gemini or OpenAI architectural review when configured.",
  },
  {
    q: "Are the Incident Simulation Lab outages truly real-time?",
    a: "Yes. Our deterministic simulation engine recalculates throughput, p95 latency, error rate, database connection saturation, cache hit ratio, queue depth, and structured logs every time you tick or deploy a remediation.",
  },
  {
    q: "Can I explore the full platform immediately with demo accounts?",
    a: "Yes. Visit the Log In page to sign in with one click as a Student, Instructor, Admin, or Super Admin—no credit card or lengthy setup required.",
  },
  {
    q: "How is SystemForge different from static blogs or video courses?",
    a: "Reading diagrams passively rarely builds debugging intuition. SystemForge unites interactive diagramming, live failure injection, automated SPOF checks, UML modeling, and timed Staff-level mock interviews in one environment.",
  },
];

export function FaqAccordion({ items = DEFAULT_FAQS }: { items?: FaqItem[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border-y border-zinc-200 dark:border-zinc-800">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 py-4.5 text-left cursor-pointer group"
            >
              <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {item.q}
              </span>
              <Plus
                className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                  isOpen ? "rotate-45 text-zinc-900 dark:text-zinc-100" : ""
                }`}
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <p className="pb-5 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400 pr-6">
                    {item.a}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
