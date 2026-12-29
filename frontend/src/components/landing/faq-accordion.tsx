"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";

export interface FaqItem {
  q: string;
  a: string;
}

const DEFAULT_FAQS: FaqItem[] = [
  {
    q: "How does deterministic architecture validation work?",
    a: "Every diagram you draw in the HLD Studio is analyzed by our Go rules engine for single points of failure (SPOFs), missing caching tiers, unbalanced ingress, direct client-to-database coupling, and missing observability—with optional Gemini or OpenAI deep architectural review when configured.",
  },
  {
    q: "Are the Incident Simulation Lab outages truly real-time?",
    a: "Yes. Our deterministic simulation engine recalculates throughput, p95 latency, error rate, database connection saturation, cache hit ratio, queue depth, and structured service logs on every tick and remediation action you apply.",
  },
  {
    q: "Can I explore the full platform immediately with demo accounts?",
    a: "Absolutely. Head to the Log In page to sign in with one click as a Student, Instructor, Admin, or Super Admin—no credit card or lengthy onboarding required.",
  },
  {
    q: "How is SystemForge different from static system design blogs or videos?",
    a: "Reading diagrams passively rarely builds debugging muscle. SystemForge combines interactive visual architecture editing, live failure injection, automated SPOF validation, UML modeling, and timed Staff-level mock interviews in one unified workspace.",
  },
];

export function FaqAccordion({ items = DEFAULT_FAQS }: { items?: FaqItem[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.q}
            className={`rounded-2xl border transition-colors ${
              isOpen
                ? "border-indigo-500/35 bg-[#0d1529]/95"
                : "border-white/[0.08] bg-[#0a1020]/70 hover:border-white/[0.14]"
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
            >
              <span className="text-sm font-semibold text-white">
                {item.q}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-indigo-400" : ""
                }`}
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-4 pt-0 text-xs sm:text-[13px] leading-relaxed text-slate-400">
                    {item.a}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
