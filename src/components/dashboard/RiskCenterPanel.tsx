"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  LifeBuoy,
  Package,
  ShieldAlert,
} from "lucide-react";
import { EventPlan } from "@/types/event";
import { formatCurrencyMinor } from "@/lib/currency";
import { runDeterministicChecks } from "@/lib/validation";
import { Badge, Card } from "@/components/ui/Primitives";

export function RiskCenterPanel({ eventPlan }: { eventPlan: EventPlan }) {
  const { input, currentPlan, agentMeta } = eventPlan;
  const checks = runDeterministicChecks(currentPlan, input);

  return (
    <div className="space-y-6">
      {/* Deterministic Safeguard Summary */}
      <Card
        className={
          checks.passed
            ? "border-emerald-500/30 bg-emerald-500/[0.06]"
            : "border-amber-500/35 bg-amber-500/[0.08]"
        }
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            {checks.passed ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            )}
            <div>
              <h3 className="text-sm font-semibold text-white">
                Deterministic Safety &amp; Arithmetic Verification
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {checks.passed
                  ? "All programmatic budget, schedule overlap, and contingency minimums pass."
                  : `${checks.findings.length} programmatic finding(s) require attention.`}
              </p>
            </div>
          </div>
          <Badge variant={checks.passed ? "green" : "amber"}>
            Reserve: {checks.emergencyReservePercentage}%
          </Badge>
        </div>

        {checks.findings.length > 0 && (
          <ul className="mt-3 space-y-1.5 text-xs text-amber-200 list-disc pl-5">
            {checks.findings.map((f, idx) => (
              <li key={idx}>{f}</li>
            ))}
          </ul>
        )}
      </Card>

      {/* Risk Matrix */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-400" />
          <h3 className="text-base font-semibold text-white">
            Proactive Risk Assessment ({agentMeta.finalAudit.riskAssessment.length})
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {agentMeta.finalAudit.riskAssessment.map((risk) => (
            <Card key={risk.id} className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-white">
                    {risk.title}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Category: {risk.category} · Likelihood: {risk.likelihood}
                  </div>
                </div>
                <Badge
                  variant={
                    risk.severity === "critical"
                      ? "red"
                      : risk.severity === "high"
                        ? "amber"
                        : "cyan"
                  }
                >
                  {risk.severity}
                </Badge>
              </div>
              <div className="rounded-xl bg-[#080B14] border border-white/[0.06] p-3 text-xs space-y-1.5">
                <div>
                  <span className="text-slate-400">Impact: </span>
                  <span className="text-slate-200">{risk.impact}</span>
                </div>
                <div>
                  <span className="text-emerald-400 font-medium">
                    Mitigation:{" "}
                  </span>
                  <span className="text-slate-200">{risk.mitigation}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Contingency Playbooks */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <LifeBuoy className="h-4 w-4 text-cyan-400" />
          <h3 className="text-base font-semibold text-white">
            Contingency Playbooks ({currentPlan.contingencyPlans.length})
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentPlan.contingencyPlans.map((con) => (
            <Card key={con.id} className="space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={
                      con.severity === "critical"
                        ? "red"
                        : con.severity === "high"
                          ? "amber"
                          : "slate"
                    }
                  >
                    {con.severity}
                  </Badge>
                  <span className="text-[11px] font-mono text-slate-400">
                    Owner: {con.ownerRole}
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-white">
                  {con.trigger}
                </h4>
                <p className="text-xs text-slate-300">
                  <strong className="text-cyan-300">Immediate Action:</strong>{" "}
                  {con.immediateAction}
                </p>
                <p className="text-xs text-slate-400">
                  <strong className="text-slate-200">Fallback:</strong>{" "}
                  {con.fallbackPlan}
                </p>
              </div>
              <div className="pt-2 border-t border-white/[0.07] text-xs font-mono text-slate-300 flex justify-between">
                <span>Buffer Estimate</span>
                <span>
                  {formatCurrencyMinor(con.estimatedBufferMinor, input.currency)}
                </span>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Resource Requirements & Unresolved Assumptions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-purple-400" />
            <h3 className="text-sm font-semibold text-white">
              Critical Resource Checklist
            </h3>
          </div>
          <div className="space-y-2">
            {currentPlan.resourceRequirements.map((res) => (
              <div
                key={res.id}
                className="flex items-start justify-between gap-3 rounded-xl bg-[#080B14] border border-white/[0.06] p-3 text-xs"
              >
                <div>
                  <div className="font-medium text-white">{res.item}</div>
                  <div className="text-slate-400 mt-0.5">{res.notes}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-cyan-300">{res.quantity}</div>
                  <div className="text-[11px] text-slate-500">
                    {res.assignedRole}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-white">
            Planning &amp; Unresolved Assumptions
          </h3>
          <p className="text-xs text-slate-400">
            Verify these operational assumptions with your venue and vendors
            before locking deposits.
          </p>
          <ul className="space-y-2 text-xs text-slate-300">
            {[
              ...agentMeta.finalAudit.unresolvedAssumptions,
              ...currentPlan.assumptions,
            ]
              .slice(0, 6)
              .map((a, idx) => (
                <li
                  key={idx}
                  className="rounded-xl bg-[#080B14] border border-white/[0.06] p-3"
                >
                  • {a}
                </li>
              ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
