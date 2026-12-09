"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Cpu,
  Download,
  Flame,
  Gauge,
  GitCompare,
  Play,
  ShieldAlert,
  Sparkles,
  Wallet,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { createDemoEventPlan } from "@/lib/demoData";
import { upsertEventPlan } from "@/lib/storage";

const WORKFLOW_NODES = [
  {
    id: "mastermind",
    name: "Mastermind",
    role: "Strategic Architect",
    color: "purple",
    accentHex: "#8B5CF6",
    borderClass: "border-purple-500/35",
    bgClass: "bg-purple-500/10",
    textClass: "text-purple-300",
    icon: Brain,
    sampleLog: "Decomposed 300-guest fest into 4 workstreams & 8 budget targets",
  },
  {
    id: "workhorse",
    name: "Workhorse",
    role: "Execution Specialist",
    color: "cyan",
    accentHex: "#06B6D4",
    borderClass: "border-cyan-500/35",
    bgClass: "bg-cyan-500/10",
    textClass: "text-cyan-300",
    icon: Cpu,
    sampleLog: "Generated run-of-show, minor-unit budget, tasks & contingencies",
  },
  {
    id: "devils_advocate",
    name: "Devil's Advocate",
    role: "Critical Risk Auditor",
    color: "amber",
    accentHex: "#F59E0B",
    borderClass: "border-amber-500/35",
    bgClass: "bg-amber-500/10",
    textClass: "text-amber-300",
    icon: ShieldAlert,
    sampleLog: "Caught ₹18K overrun & 10:30 hall overlap → triggered Revision #1",
  },
] as const;

const FEATURES = [
  {
    icon: Activity,
    title: "Live AI Agent War Room",
    description:
      "Watch Mastermind, Workhorse, and Devil's Advocate collaborate, challenge assumptions, and stream real execution milestones.",
    badge: "Real-Time SSE",
    color: "text-purple-400",
  },
  {
    icon: GitCompare,
    title: "Self-Correcting Before vs After Audit",
    description:
      "Every plan undergoes bounded audit-and-revision cycles. Inspect exact score deltas, fixed conflicts, and resolved budget overruns.",
    badge: "Zero Blind Trust",
    color: "text-amber-400",
  },
  {
    icon: Flame,
    title: "AI Disaster Simulator",
    description:
      "Stress-test against heavy rain, 20% budget cuts, +30% surprise guests, or power outages before applying any recovery plan.",
    badge: "What-If Engine",
    color: "text-red-400",
  },
  {
    icon: Wallet,
    title: "Smart Budget Rebalancer",
    description:
      "Integer minor-unit accounting with lockable categories, overrun alerts, Emergency Reserve protection, and one-click rebalancing.",
    badge: "Exact Math",
    color: "text-cyan-400",
  },
  {
    icon: Gauge,
    title: "Deterministic Readiness Score",
    description:
      "Transparent 0–100 score weighted across Budget (30), Schedule (25), Task Completion (25), and Risk Preparedness (20).",
    badge: "0–100 Index",
    color: "text-emerald-400",
  },
  {
    icon: Download,
    title: "One-Click Event Kit Export",
    description:
      "Export print-ready PDF briefs, CSV budget sheets, JSON backups, and ICS calendar timelines for your entire operations team.",
    badge: "PDF · CSV · ICS",
    color: "text-slate-300",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Describe Your Event",
    detail:
      "Pick event type, date, guest count, and total budget in INR or global currencies with instant per-guest preview.",
  },
  {
    step: "02",
    title: "Mastermind → Workhorse",
    detail:
      "Mastermind structures strategy and dependencies; Workhorse builds schedules, budgets, checklists, and contingencies.",
  },
  {
    step: "03",
    title: "Devil's Advocate Challenges",
    detail:
      "Deterministic checks + Devil's Advocate detect arithmetic overruns, double-booked halls, tight buffers, and missing safety tasks.",
  },
  {
    step: "04",
    title: "Revise, Stress-Test & Execute",
    detail:
      "Workhorse resolves issues automatically (up to 2 bounded loops). Stress-test disasters and manage execution in one command center.",
  },
];

export function LandingPage() {
  const router = useRouter();

  const handleLaunchDemo = () => {
    const demoPlan = createDemoEventPlan();
    upsertEventPlan(demoPlan);
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-[#080B14] text-[#F8FAFC] relative overflow-x-hidden">
      {/* Subtle radial atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-grid-pattern opacity-40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[440px] w-[760px] rounded-full bg-purple-600/12 blur-[120px]"
      />

      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#080B14]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <BrandLogo />
          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-300">
            <a
              href="#features"
              className="hover:text-white transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-white transition-colors"
            >
              How It Works
            </a>
            <a
              href="#sample-preview"
              className="hover:text-white transition-colors"
            >
              Live Demo Preview
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleLaunchDemo}
              className="hidden sm:inline-flex"
            >
              <Play className="h-3.5 w-3.5 text-cyan-400" />
              Try Live Demo
            </Button>
            <Link href="/create">
              <Button size="sm">
                Start Planning
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pt-14 pb-16 sm:px-6 lg:px-8 lg:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="purple" className="mb-5 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" />
              Autonomous Multi-Agent Event Architecture
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-slate-50 sm:text-5xl lg:text-6xl leading-[1.08]">
              Your Event. Three AI Minds.{" "}
              <span className="bg-gradient-to-r from-purple-400 via-cyan-300 to-amber-300 bg-clip-text text-transparent">
                One Perfect Plan.
              </span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
              Let three specialized AI agents plan, challenge and optimize your
              event before anything goes wrong.
            </p>
            <p className="mt-3 text-xs sm:text-sm font-mono text-slate-400 max-w-2xl mx-auto">
              Other AI event planners generate plans. EventVerse AI generates,
              challenges, corrects and stress-tests them before your event
              begins.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link href="/create" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto px-7">
                  Start Planning
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Button
                variant="secondary"
                size="lg"
                onClick={handleLaunchDemo}
                className="w-full sm:w-auto px-7"
              >
                <Play className="h-4 w-4 text-cyan-400" />
                Try Live Demo (No API Key)
              </Button>
            </div>
          </div>

          {/* Animated 3-Agent Pipeline Visualization */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mt-14 glass-card rounded-3xl p-5 sm:p-7 border border-white/10"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
                  Self-Correcting Multi-Agent Pipeline
                </span>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                Mastermind → Workhorse → Devil&apos;s Advocate ↺ Verified Plan
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 relative">
              {WORKFLOW_NODES.map((node, index) => {
                const Icon = node.icon;
                return (
                  <motion.div
                    key={node.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.12 * index, duration: 0.45 }}
                    className={`relative rounded-2xl border ${node.borderClass} bg-[#0B101D] p-5 flex flex-col justify-between`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-xl ${node.bgClass} ${node.textClass}`}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {node.name}
                            </div>
                            <div className="text-xs text-slate-400">
                              {node.role}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                          Agent 0{index + 1}
                        </span>
                      </div>
                      <p className="mt-4 text-xs leading-relaxed text-slate-300 font-mono bg-[#111827]/80 rounded-xl p-3 border border-white/[0.06]">
                        {node.sampleLog}
                      </p>
                    </div>

                    {index < 2 && (
                      <div className="hidden lg:flex items-center justify-center absolute -right-4 top-1/2 -translate-y-1/2 z-10 h-7 w-7 rounded-full bg-[#111827] border border-white/15 text-slate-300">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>
                  Bounded revision loop (max 2 cycles) + deterministic arithmetic
                  &amp; schedule conflict checks guarantee verifiable outputs.
                </span>
              </div>
              <span className="font-mono text-emerald-300">
                Status: Approved / Needs Review
              </span>
            </div>
          </motion.div>
        </section>

        {/* Features */}
        <section
          id="features"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 border-t border-white/[0.06]"
        >
          <div className="max-w-2xl">
            <Badge variant="cyan" className="mb-3">
              Built for Real-World Operations
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Every safeguard an event lead actually needs
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-400">
              Not a single-prompt chatbot wrapper — an end-to-end engineering
              platform for budgets, timelines, risk, and contingency recovery.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <Card
                  key={f.title}
                  className="hover:border-white/20 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.05] border border-white/[0.08]">
                        <Icon className={`h-5 w-5 ${f.color}`} />
                      </div>
                      <Badge variant="slate">{f.badge}</Badge>
                    </div>
                    <h3 className="text-base font-semibold text-slate-50">
                      {f.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                      {f.description}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 border-t border-white/[0.06]"
        >
          <div className="max-w-2xl mb-10">
            <Badge variant="amber" className="mb-3">
              How It Works
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              From raw idea to stress-tested blueprint
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HOW_IT_WORKS.map((item) => (
              <Card key={item.step} className="relative">
                <div className="text-xs font-mono text-purple-400 mb-2">
                  STEP {item.step}
                </div>
                <h3 className="text-base font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  {item.detail}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Sample Event Preview */}
        <section
          id="sample-preview"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 border-t border-white/[0.06]"
        >
          <Card className="p-6 sm:p-8 border-purple-500/25">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="amber">SAMPLE DEMO DATA</Badge>
                  <Badge variant="purple">College Technology Fest</Badge>
                  <Badge variant="green">Verified Score: 94/100</Badge>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white">
                  TechNova 2026 — Pune, India
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  300 attendees · ₹2,00,000 budget · 8-hour run-of-show. Watch
                  how Devil&apos;s Advocate caught a ₹18,000 budget overrun, a
                  double-booked Stage Coordinator at 10:30 AM, and missing backup
                  power &amp; first-aid tasks — then forced Workhorse to fix
                  every gap before event day.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="rounded-xl bg-[#080B14] border border-white/10 p-3">
                    <div className="text-xs text-slate-400">
                      Initial Audit Score
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-lg font-bold text-amber-400">
                        58/100
                      </span>
                      <AlertTriangle className="h-4 w-4 text-amber-400" />
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#080B14] border border-white/10 p-3">
                    <div className="text-xs text-slate-400">
                      Post-Revision Score
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-lg font-bold text-emerald-400">
                        94/100
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#080B14] border border-white/10 p-3">
                    <div className="text-xs text-slate-400">
                      Emergency Reserve
                    </div>
                    <div className="mt-1 text-lg font-bold text-cyan-300">
                      ₹14,000 (7%)
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 shrink-0">
                <Button size="lg" variant="cyan" onClick={handleLaunchDemo}>
                  <Play className="h-4 w-4" />
                  Launch TechNova 2026 Demo
                </Button>
                <Link href="/create">
                  <Button size="lg" variant="secondary" className="w-full">
                    Plan Your Own Event
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.07] bg-[#06080F] py-8">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-200">EventVerse AI</span>
            <span>·</span>
            <span>Plan. Predict. Perfect.</span>
          </div>
          <p>
            AI-generated budgets are planning estimates, not verified vendor
            quotations.
          </p>
        </div>
      </footer>
    </div>
  );
}
