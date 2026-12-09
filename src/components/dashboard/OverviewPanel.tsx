"use client";

import React from "react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  IndianRupee,
  ShieldCheck,
  TrendingUp,
  Users,
} from "lucide-react";
import { EventPlan } from "@/types/event";
import { formatCurrencyMinor, fromMinorUnits } from "@/lib/currency";
import { runDeterministicChecks } from "@/lib/validation";
import { Badge, Card, ProgressRing } from "@/components/ui/Primitives";

const CHART_COLORS = [
  "#8B5CF6",
  "#06B6D4",
  "#22C55E",
  "#F59E0B",
  "#EC4899",
  "#3B82F6",
  "#14B8A6",
  "#A855F7",
];

export function OverviewPanel({
  eventPlan,
  onNavigate,
}: {
  eventPlan: EventPlan;
  onNavigate: (tab: string) => void;
}) {
  const { input, currentPlan, readinessScore, agentMeta } = eventPlan;
  const checks = runDeterministicChecks(currentPlan, input);
  const remainingMinor = input.totalBudgetMinor - checks.allocatedTotalMinor;
  const perGuestMinor = Math.round(
    input.totalBudgetMinor / Math.max(1, input.guestCount)
  );
  const completedTasks = currentPlan.checklist.filter((t) => t.completed).length;
  const totalTasks = currentPlan.checklist.length;
  const activeRisks = agentMeta.finalAudit.riskAssessment.length;

  const budgetChartData = currentPlan.budgetBreakdown.map((cat) => ({
    name: cat.name,
    value: fromMinorUnits(cat.allocatedMinor),
    pct: cat.percentage,
  }));

  const categoryMap = new Map<
    string,
    { category: string; completed: number; pending: number }
  >();
  for (const t of currentPlan.checklist) {
    const label = t.category.replace("_", " ");
    const cur = categoryMap.get(label) ?? {
      category: label,
      completed: 0,
      pending: 0,
    };
    if (t.completed) cur.completed += 1;
    else cur.pending += 1;
    categoryMap.set(label, cur);
  }
  const taskChartData = Array.from(categoryMap.values());

  return (
    <div className="space-y-6">
      {/* 8 KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Budget</span>
            <IndianRupee className="h-4 w-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {formatCurrencyMinor(input.totalBudgetMinor, input.currency)}
          </div>
          <div className="text-xs text-slate-400">
            {input.currency} ceiling
          </div>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Allocated Budget</span>
            <TrendingUp className="h-4 w-4 text-cyan-400" />
          </div>
          <div
            className={`text-2xl font-bold ${
              checks.overBudget ? "text-red-400" : "text-white"
            }`}
          >
            {formatCurrencyMinor(checks.allocatedTotalMinor, input.currency)}
          </div>
          <div className="text-xs text-slate-400">
            Reserve: {checks.emergencyReservePercentage}%
          </div>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Remaining Budget</span>
            <IndianRupee className="h-4 w-4 text-emerald-400" />
          </div>
          <div
            className={`text-2xl font-bold ${
              remainingMinor < 0 ? "text-red-400" : "text-emerald-300"
            }`}
          >
            {formatCurrencyMinor(remainingMinor, input.currency)}
          </div>
          <div className="text-xs text-slate-400">
            {remainingMinor < 0 ? "Overrun alert" : "Available buffer"}
          </div>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Cost Per Guest</span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {formatCurrencyMinor(perGuestMinor, input.currency)}
          </div>
          <div className="text-xs text-slate-400">
            {input.guestCount} expected guests
          </div>
        </Card>

        <Card
          className="space-y-1.5 cursor-pointer hover:border-white/20 transition-colors"
          onClick={() => onNavigate("checklist")}
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Tasks Completed</span>
            <CheckSquare className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {completedTasks} / {totalTasks}
          </div>
          <div className="text-xs text-slate-400">
            {totalTasks > 0
              ? `${Math.round((completedTasks / totalTasks) * 100)}% execution progress`
              : "No tasks"}
          </div>
        </Card>

        <Card className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Event Readiness</span>
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {readinessScore.total} / 100
          </div>
          <Badge
            variant={
              readinessScore.total >= 90
                ? "green"
                : readinessScore.total >= 75
                  ? "cyan"
                  : readinessScore.total >= 50
                    ? "amber"
                    : "red"
            }
          >
            {readinessScore.label}
          </Badge>
        </Card>

        <Card
          className="space-y-1.5 cursor-pointer hover:border-white/20 transition-colors"
          onClick={() => onNavigate("risks")}
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Detected Risks</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white">{activeRisks}</div>
          <div className="text-xs text-slate-400">
            {currentPlan.contingencyPlans.length} contingencies ready
          </div>
        </Card>

        <Card
          className="space-y-1.5 cursor-pointer hover:border-white/20 transition-colors"
          onClick={() => onNavigate("audit")}
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>AI Review Status</span>
            <CheckCircle2 className="h-4 w-4 text-purple-400" />
          </div>
          <div className="pt-1">
            <Badge
              variant={
                agentMeta.workflowStatus === "Approved"
                  ? "green"
                  : agentMeta.workflowStatus === "Needs Review"
                    ? "amber"
                    : "red"
              }
            >
              {agentMeta.workflowStatus}
            </Badge>
          </div>
          <div className="text-xs text-slate-400">
            Quality {agentMeta.finalAudit.qualityScore}/100 ·{" "}
            {agentMeta.revisionCount} rev(s)
          </div>
        </Card>
      </div>

      {/* Readiness Score Breakdown + Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Readiness Ring & Breakdown */}
        <Card className="flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Readiness Score Engine
              </h3>
              <p className="text-xs text-slate-400">
                Deterministic weighted audit (0–100)
              </p>
            </div>
            <Badge variant="slate">Live</Badge>
          </div>

          <div className="flex items-center gap-5 py-1">
            <ProgressRing
              score={readinessScore.total}
              label={readinessScore.label}
            />
            <div className="flex-1 space-y-2.5 text-xs">
              {Object.entries(readinessScore.categories).map(([key, cat]) => (
                <div key={key}>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span className="capitalize">{key}</span>
                    <span className="font-mono">
                      {cat.score}/{cat.max}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-cyan-500 rounded-full"
                      style={{ width: `${(cat.score / cat.max) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {readinessScore.improvements.length > 0 && (
            <div className="rounded-xl bg-[#080B14] border border-white/[0.07] p-3 space-y-1">
              <div className="text-[11px] font-mono uppercase text-amber-300">
                Top Score Boosters
              </div>
              {readinessScore.improvements.slice(0, 2).map((tip, i) => (
                <p key={i} className="text-xs text-slate-300">
                  • {tip}
                </p>
              ))}
            </div>
          )}
        </Card>

        {/* Budget Donut Chart */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Budget Allocation Mix
              </h3>
              <p className="text-xs text-slate-400">
                Click Budget tab to rebalance &amp; lock categories
              </p>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={budgetChartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2}
                >
                  {budgetChartData.map((_, i) => (
                    <Cell
                      key={i}
                      fill={CHART_COLORS[i % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0F172A",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#F8FAFC",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
            {currentPlan.budgetBreakdown.slice(0, 6).map((b, i) => (
              <div key={b.id} className="flex items-center gap-1.5 truncate">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                  }}
                />
                <span className="truncate">{b.name}</span>
                <span className="ml-auto font-mono text-slate-400">
                  {b.percentage}%
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Task Completion Chart */}
        <Card className="flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Task Completion by Stream
            </h3>
            <p className="text-xs text-slate-400">
              Completed vs pending tasks across teams
            </p>
          </div>
          <div className="h-56 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={taskChartData}>
                <XAxis
                  dataKey="category"
                  tick={{ fill: "#94A3B8", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#94A3B8", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0F172A",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#F8FAFC",
                  }}
                />
                <Bar
                  dataKey="completed"
                  stackId="a"
                  fill="#22C55E"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="pending"
                  stackId="a"
                  fill="#334155"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400 pt-2">
            <span>
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 mr-1.5" />
              Completed
            </span>
            <span>
              <span className="inline-block h-2 w-2 rounded-full bg-slate-600 mr-1.5" />
              Pending
            </span>
          </div>
        </Card>
      </div>

      {/* Upcoming Schedule & Risk Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-white">
                Upcoming Event-Day Milestones
              </h3>
            </div>
            <button
              onClick={() => onNavigate("schedule")}
              className="text-xs text-cyan-400 hover:underline cursor-pointer"
            >
              Full Schedule →
            </button>
          </div>
          <div className="space-y-2">
            {currentPlan.eventDaySchedule.slice(0, 4).map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#080B14]/75 border border-white/[0.06] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-slate-100 truncate">
                    {s.activity}
                  </div>
                  <div className="text-slate-400 mt-0.5">
                    {s.location} · {s.assignedRole}
                  </div>
                </div>
                <span className="font-mono text-cyan-300 shrink-0">
                  {s.startTime}–{s.endTime}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-white">
                Top Identified Risks
              </h3>
            </div>
            <button
              onClick={() => onNavigate("risks")}
              className="text-xs text-amber-400 hover:underline cursor-pointer"
            >
              Risk Center →
            </button>
          </div>
          <div className="space-y-2">
            {agentMeta.finalAudit.riskAssessment.slice(0, 4).map((r) => (
              <div
                key={r.id}
                className="rounded-xl bg-[#080B14]/75 border border-white/[0.06] px-3.5 py-2.5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-100">{r.title}</span>
                  <Badge
                    variant={
                      r.severity === "critical"
                        ? "red"
                        : r.severity === "high"
                          ? "amber"
                          : "slate"
                    }
                  >
                    {r.severity}
                  </Badge>
                </div>
                <p className="text-slate-400">{r.mitigation}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
