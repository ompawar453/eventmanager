"use client";

import React from "react";
import {
  ArrowRight,
  CheckCircle2,
  GitCompare,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { EventPlan } from "@/types/event";
import { formatCurrencyMinor } from "@/lib/currency";
import { detectScheduleConflicts } from "@/lib/validation";
import { Badge, Card } from "@/components/ui/Primitives";

export function AuditHistoryPanel({ eventPlan }: { eventPlan: EventPlan }) {
  const { input, initialPlanSnapshot, currentPlan, agentMeta } = eventPlan;

  const initialBudgetTotal = initialPlanSnapshot.budgetBreakdown.reduce(
    (s, b) => s + b.allocatedMinor,
    0
  );
  const currentBudgetTotal = currentPlan.budgetBreakdown.reduce(
    (s, b) => s + b.allocatedMinor,
    0
  );
  const budgetDeltaMinor = currentBudgetTotal - initialBudgetTotal;

  const initialConflicts = detectScheduleConflicts(
    initialPlanSnapshot.eventDaySchedule
  ).length;
  const currentConflicts = detectScheduleConflicts(
    currentPlan.eventDaySchedule
  ).length;
  const conflictsResolved = Math.max(0, initialConflicts - currentConflicts);

  const initialTaskIds = new Set(initialPlanSnapshot.checklist.map((t) => t.id));
  const addedTasks = currentPlan.checklist.filter(
    (t) => !initialTaskIds.has(t.id)
  );

  const issues = agentMeta.finalAudit.issues;
  const resolvedCount = issues.filter((i) => i.resolved).length;
  const remainingCount = issues.length - resolvedCount;

  const scoreBefore = agentMeta.initialAudit.qualityScore;
  const scoreAfter = agentMeta.finalAudit.qualityScore;
  const scoreDelta = scoreAfter - scoreBefore;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="border-purple-500/30 bg-gradient-to-r from-purple-500/10 via-[#111827] to-amber-500/10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-purple-400" />
              <h2 className="text-base font-semibold text-white">
                Before vs After AI Audit Comparison
              </h2>
              {eventPlan.isDemo && (
                <Badge variant="amber">DEMO AUDIT DATA</Badge>
              )}
            </div>
            <p className="text-xs text-slate-300">
              Verified diff between Workhorse&apos;s initial draft and the
              post-audit corrected plan after {agentMeta.revisionCount}{" "}
              revision cycle(s).
            </p>
          </div>
          <Badge
            variant={
              agentMeta.workflowStatus === "Approved" ? "green" : "amber"
            }
            className="text-xs px-3 py-1"
          >
            Final Verdict: {agentMeta.workflowStatus}
          </Badge>
        </div>
      </Card>

      {/* Diff KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="space-y-1.5">
          <div className="text-xs text-slate-400">Audit Quality Score</div>
          <div className="flex items-center gap-2 text-xl font-bold">
            <span className="text-amber-400">{scoreBefore}</span>
            <ArrowRight className="h-4 w-4 text-slate-500" />
            <span className="text-emerald-400">{scoreAfter}/100</span>
          </div>
          <div className="text-xs text-emerald-300 font-mono">
            {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} pts improvement
          </div>
        </Card>

        <Card className="space-y-1.5">
          <div className="text-xs text-slate-400">Budget Adjustment</div>
          <div className="text-sm font-mono text-slate-200">
            {formatCurrencyMinor(initialBudgetTotal, input.currency)} →{" "}
            <span className="text-cyan-300 font-bold">
              {formatCurrencyMinor(currentBudgetTotal, input.currency)}
            </span>
          </div>
          <div className="text-xs text-slate-400">
            Net delta:{" "}
            <span className="font-mono text-slate-200">
              {budgetDeltaMinor > 0 ? "+" : ""}
              {formatCurrencyMinor(budgetDeltaMinor, input.currency)}
            </span>
          </div>
        </Card>

        <Card className="space-y-1.5">
          <div className="text-xs text-slate-400">Schedule Conflicts</div>
          <div className="flex items-center gap-2 text-xl font-bold">
            <span className="text-amber-400">{initialConflicts}</span>
            <ArrowRight className="h-4 w-4 text-slate-500" />
            <span className="text-emerald-400">{currentConflicts}</span>
          </div>
          <div className="text-xs text-slate-400">
            {conflictsResolved} conflict(s) resolved
          </div>
        </Card>

        <Card className="space-y-1.5">
          <div className="text-xs text-slate-400">Audit Issues &amp; Tasks</div>
          <div className="text-xl font-bold text-white">
            {resolvedCount} / {issues.length}{" "}
            <span className="text-xs font-normal text-slate-400">resolved</span>
          </div>
          <div className="text-xs text-cyan-300">
            +{addedTasks.length} new task(s) added · {remainingCount} remaining
          </div>
        </Card>
      </div>

      {/* Side-by-Side Budget & Summary Diff */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3 border-amber-500/25">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-amber-200">
              Original Draft (Pre-Audit)
            </h3>
            <Badge variant="amber">Score {scoreBefore}/100</Badge>
          </div>
          <p className="text-xs text-slate-400">
            {agentMeta.initialAudit.auditSummary}
          </p>
          <div className="space-y-1.5 pt-2">
            {initialPlanSnapshot.budgetBreakdown.map((cat) => (
              <div
                key={cat.id}
                className="flex justify-between text-xs rounded-lg bg-[#080B14] px-3 py-2 border border-white/[0.05]"
              >
                <span className="text-slate-300">{cat.name}</span>
                <span className="font-mono text-slate-200">
                  {formatCurrencyMinor(cat.allocatedMinor, input.currency)} (
                  {cat.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-3 border-emerald-500/25">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-emerald-200">
              Corrected Plan (Post-Audit)
            </h3>
            <Badge variant="green">Score {scoreAfter}/100</Badge>
          </div>
          <p className="text-xs text-slate-300">
            {currentPlan.revisionSummary}
          </p>
          <div className="space-y-1.5 pt-2">
            {currentPlan.budgetBreakdown.map((cat) => {
              const orig = initialPlanSnapshot.budgetBreakdown.find(
                (o) => o.name.toLowerCase() === cat.name.toLowerCase()
              );
              const diff = orig
                ? cat.allocatedMinor - orig.allocatedMinor
                : cat.allocatedMinor;
              return (
                <div
                  key={cat.id}
                  className="flex justify-between items-center text-xs rounded-lg bg-[#080B14] px-3 py-2 border border-white/[0.05]"
                >
                  <span className="text-slate-200">{cat.name}</span>
                  <div className="flex items-center gap-2 font-mono">
                    {diff !== 0 && (
                      <span
                        className={
                          diff < 0 ? "text-cyan-300" : "text-emerald-300"
                        }
                      >
                        {diff > 0 ? "+" : ""}
                        {formatCurrencyMinor(diff, input.currency)}
                      </span>
                    )}
                    <span className="text-white font-semibold">
                      {formatCurrencyMinor(cat.allocatedMinor, input.currency)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Detailed Issue Cards */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-400" />
          <h3 className="text-base font-semibold text-white">
            Issue-by-Issue Audit Breakdown ({issues.length})
          </h3>
        </div>

        {issues.map((issue) => (
          <Card key={issue.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    issue.severity === "critical"
                      ? "red"
                      : issue.severity === "high"
                        ? "amber"
                        : "cyan"
                  }
                >
                  {issue.severity}
                </Badge>
                <Badge variant="slate">{issue.affectedSection}</Badge>
                <h4 className="text-sm font-semibold text-white">
                  {issue.title}
                </h4>
              </div>
              {issue.resolved ? (
                <Badge variant="green">
                  <CheckCircle2 className="h-3 w-3" />
                  Resolved
                </Badge>
              ) : (
                <Badge variant="amber">
                  <XCircle className="h-3 w-3" />
                  Unresolved
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-[#080B14] border border-white/[0.06] p-3 space-y-1">
                <div className="font-mono uppercase text-[10px] text-red-300">
                  What Was Wrong
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {issue.whatWasWrong}
                </p>
              </div>
              <div className="rounded-xl bg-[#080B14] border border-white/[0.06] p-3 space-y-1">
                <div className="font-mono uppercase text-[10px] text-amber-300">
                  Why It Mattered
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {issue.whyItMattered}
                </p>
              </div>
              <div className="rounded-xl bg-[#080B14] border border-white/[0.06] p-3 space-y-1">
                <div className="font-mono uppercase text-[10px] text-emerald-300">
                  {issue.resolved ? "What Was Changed" : "Recommended Fix"}
                </div>
                <p className="text-slate-200 leading-relaxed">
                  {issue.whatWasChanged || issue.recommendedCorrection}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Added Tasks Highlight */}
      {addedTasks.length > 0 && (
        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-white">
            Missing Tasks Added During Revision ({addedTasks.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {addedTasks.map((t) => (
              <div
                key={t.id}
                className="rounded-xl bg-[#080B14] border border-emerald-500/20 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-emerald-200">
                    + {t.title}
                  </span>
                  <Badge variant="purple">{t.priority}</Badge>
                </div>
                <p className="text-slate-400">{t.description}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
