import React from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Badge, Button, Card } from "@/components/ui/primitives";

const PLANS = [
  {
    name: "Starter",
    price: "$0",
    period: "forever",
    desc: "Core System Design Studio, foundational courses, and practice problems.",
    features: [
      "HLD & LLD Interactive Canvas",
      "Deterministic Architecture Validation",
      "10+ Free HLD & LLD Challenges",
      "3 Incident Simulation Labs",
      "Community Discussions & Leaderboard",
    ],
    cta: "Get Started Free",
    href: "/register",
    highlight: false,
  },
  {
    name: "Pro Engineer",
    price: "$29",
    period: "/month",
    desc: "Full access to all 15 Incident Labs, 8 courses, and AI Mock Interviews.",
    features: [
      "All 27 HLD & LLD Problems + Editorials",
      "All 15 Real-World Incident Simulations",
      "Unlimited AI Mock Interviews & Reviews",
      "All 8 Structured Courses & Certificates",
      "Unlimited Architecture Version Snapshots",
      "PNG / SVG / PDF / JSON Exports",
    ],
    cta: "Start Pro Trial",
    href: "/register",
    highlight: true,
  },
  {
    name: "Engineering Teams",
    price: "$79",
    period: "/seat/month",
    desc: "Team incident drills, private architecture libraries, and progress analytics.",
    features: [
      "Everything in Pro Engineer",
      "Shared Team Architecture Blueprints",
      "Custom Incident Scenarios & Rubrics",
      "Instructor & Admin Analytics",
      "SSO / Role-Based Access Control",
    ],
    cta: "Contact Sales / Demo",
    href: "/login",
    highlight: false,
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-16 px-4 sm:px-6 mx-auto max-w-6xl w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge variant="purple" className="mb-3">
            <Sparkles className="h-3.5 w-3.5" /> Transparent Engineering Plans
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">
            Invest in Staff-Level Systems Thinking
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Demo coupon <span className="font-mono text-indigo-400">SCALE2026</span> grants 25% off Pro plans.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((p) => (
            <Card
              key={p.name}
              className={`p-6 flex flex-col justify-between ${
                p.highlight ? "border-indigo-500/60 ring-1 ring-indigo-500/30" : ""
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white">{p.name}</h3>
                  {p.highlight && <Badge variant="purple">Most Popular</Badge>}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-white">{p.price}</span>
                  <span className="text-xs text-slate-400">{p.period}</span>
                </div>
                <p className="mt-2 text-xs text-slate-400">{p.desc}</p>
                <ul className="mt-6 space-y-2.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-slate-300">
                      <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href={p.href} className="mt-8 block">
                <Button
                  variant={p.highlight ? "primary" : "secondary"}
                  className="w-full"
                >
                  {p.cta}
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
