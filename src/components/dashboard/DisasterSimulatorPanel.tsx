"use client";

import React, { useState } from "react";
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  CloudRain,
  Clock,
  DollarSign,
  Flame,
  Loader2,
  ShieldAlert,
  Users,
  ZapOff,
} from "lucide-react";
import {
  DisasterPresetId,
  DisasterScenario,
  DisasterSimulationResult,
  EventPlan,
} from "@/types/event";
import {
  buildDemoDisasterSimulation,
  DISASTER_PRESETS,
} from "@/lib/demoData";
import { formatCurrencyMinor } from "@/lib/currency";
import { Badge, Button, Card } from "@/components/ui/Primitives";

const PRESET_ICONS: Record<DisasterPresetId, React.ElementType> = {
  heavy_rain: CloudRain,
  vendor_cancellation: AlertOctagon,
  budget_cut_20: DollarSign,
  guests_plus_30: Users,
  power_failure: ZapOff,
  venue_unavailable: ShieldAlert,
  catering_shortage: Flame,
  delayed_2_hours: Clock,
  custom: Flame,
};

export function DisasterSimulatorPanel({
  eventPlan,
  onApplyRecoveryPlan,
}: {
  eventPlan: EventPlan;
  onApplyRecoveryPlan: (sim: DisasterSimulationResult) => void;
}) {
  const [selectedPreset, setSelectedPreset] =
    useState<DisasterPresetId>("heavy_rain");
  const [customDescription, setCustomDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [simulation, setSimulation] =
    useState<DisasterSimulationResult | null>(null);
  const [appliedSimId, setAppliedSimId] = useState<string | null>(null);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const runSimulation = async (forceLiveAI = false) => {
    setError(null);
    setAppliedBanner(null);

    const presetMeta = DISASTER_PRESETS.find((p) => p.id === selectedPreset);
    const scenario: DisasterScenario =
      selectedPreset === "custom"
        ? {
            presetId: "custom",
            title: customDescription.trim().slice(0, 60) || "Custom Emergency",
            customDescription: customDescription.trim(),
          }
        : {
            presetId: selectedPreset,
            title: presetMeta?.title || "Emergency Scenario",
          };

    if (selectedPreset === "custom" && !customDescription.trim()) {
      setError("Describe your custom emergency scenario before running simulation.");
      return;
    }

    // Demo mode runs precomputed deterministic recovery cleanly without requiring an API key
    if (eventPlan.isDemo && !forceLiveAI) {
      const demoSim = buildDemoDisasterSimulation(eventPlan, scenario);
      setSimulation(demoSim);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/events/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventPlan, scenario }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to execute disaster simulation.");
      } else {
        setSimulation(data.simulation);
      }
    } catch {
      setError("Network error communicating with Disaster Simulator.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmApply = () => {
    if (!simulation || appliedSimId === simulation.id) return;
    onApplyRecoveryPlan(simulation);
    setAppliedSimId(simulation.id);
    setAppliedBanner(
      `Applied recovery plan for "${simulation.scenario.title}" to your active budget, schedule, and checklist.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-red-500/30 bg-gradient-to-r from-red-500/10 via-[#111827] to-amber-500/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-red-400" />
              <h2 className="text-base font-semibold text-white">
                AI Disaster Simulator — &ldquo;What If?&rdquo; Stress-Test Engine
              </h2>
              {eventPlan.isDemo && (
                <Badge variant="amber">DEMO READY (NO API KEY NEEDED)</Badge>
              )}
            </div>
            <p className="text-xs text-slate-300">
              Simulate crises safely in a sandbox. Your live event plan will
              NEVER be altered unless you explicitly click Apply Recovery Plan.
            </p>
          </div>
        </div>
      </Card>

      {/* Preset Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {DISASTER_PRESETS.map((preset) => {
          const Icon = PRESET_ICONS[preset.id];
          const active = selectedPreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setSelectedPreset(preset.id)}
              className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                active
                  ? "border-red-500/60 bg-red-500/10 shadow-md shadow-red-950/30"
                  : "border-white/10 bg-[#111827]/80 hover:border-white/25"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-red-400" : "text-slate-400"
                  }`}
                />
                <Badge
                  variant={
                    preset.severityHint === "critical"
                      ? "red"
                      : preset.severityHint === "high"
                        ? "amber"
                        : "cyan"
                  }
                >
                  {preset.severityHint}
                </Badge>
              </div>
              <div className="text-sm font-semibold text-white">
                {preset.title}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                {preset.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Custom Scenario + Run Action */}
      <Card className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1">
            <label className="block text-xs text-slate-400 mb-1.5">
              Or enter a Custom Emergency Scenario
            </label>
            <input
              type="text"
              value={customDescription}
              onFocus={() => setSelectedPreset("custom")}
              onChange={(e) => {
                setSelectedPreset("custom");
                setCustomDescription(e.target.value);
              }}
              placeholder="e.g. Main keynote speaker flight cancelled 3 hours before doors open"
              className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-slate-100 focus:outline-none focus:border-red-500"
            />
          </div>
          <div className="flex items-end gap-2 pt-4 md:pt-5">
            <Button
              variant="danger"
              size="md"
              onClick={() => runSimulation(false)}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Flame className="h-4 w-4" />
              )}
              {loading ? "Simulating Impact..." : "Run Disaster Simulation"}
            </Button>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl p-3">
            {error}
          </p>
        )}

        {appliedBanner && (
          <div className="flex items-center gap-2 text-xs text-emerald-200 bg-emerald-500/15 border border-emerald-500/30 rounded-xl p-3">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{appliedBanner}</span>
          </div>
        )}
      </Card>

      {/* Simulation Output Comparison */}
      {simulation && (
        <div className="space-y-5">
          <Card className="border-amber-500/35 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      simulation.riskSeverity === "critical" ? "red" : "amber"
                    }
                  >
                    Severity: {simulation.riskSeverity.toUpperCase()}
                  </Badge>
                  {simulation.isDemo && (
                    <Badge variant="slate">Demo Simulation</Badge>
                  )}
                  <h3 className="text-base font-semibold text-white">
                    Simulation Report: {simulation.scenario.title}
                  </h3>
                </div>
                <p className="text-xs text-slate-400">
                  Previewing impact without modifying your saved event plan.
                </p>
              </div>

              <Button
                size="md"
                variant="cyan"
                disabled={appliedSimId === simulation.id}
                onClick={handleConfirmApply}
              >
                <CheckCircle2 className="h-4 w-4" />
                {appliedSimId === simulation.id
                  ? "Recovery Plan Applied"
                  : "Apply Recovery Plan"}
              </Button>
            </div>

            {/* Original vs Simulated Comparison Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl bg-[#080B14] border border-white/10 p-4">
                <div className="text-xs text-slate-400">
                  Estimated Financial Impact
                </div>
                <div className="text-xl font-bold text-red-300 mt-1">
                  +
                  {formatCurrencyMinor(
                    simulation.estimatedAdditionalCostMinor,
                    eventPlan.input.currency
                  )}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Target vs Simulated:{" "}
                  {formatCurrencyMinor(
                    simulation.summaryComparison.simulatedRequiredMinor,
                    eventPlan.input.currency
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-[#080B14] border border-white/10 p-4">
                <div className="text-xs text-slate-400">
                  Readiness Score Impact
                </div>
                <div className="flex items-center gap-2 text-xl font-bold mt-1">
                  <span className="text-slate-300">
                    {simulation.originalReadinessScore}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-500" />
                  <span
                    className={
                      simulation.updatedReadinessScore >= 75
                        ? "text-cyan-300"
                        : "text-amber-300"
                    }
                  >
                    {simulation.updatedReadinessScore}/100
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Post-recovery projected score
                </div>
              </div>

              <div className="rounded-xl bg-[#080B14] border border-white/10 p-4">
                <div className="text-xs text-slate-400">Schedule Impact</div>
                <div className="text-sm font-medium text-white mt-1">
                  {simulation.summaryComparison.simulatedScheduleShifts}{" "}
                  session(s) adjusted
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {simulation.scheduleImpact}
                </p>
              </div>
            </div>

            {/* Affected & Recovery Details */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-3">
                <h4 className="text-xs font-mono uppercase tracking-wider text-red-300">
                  Affected Operations &amp; Risks
                </h4>
                <ul className="space-y-2 text-xs text-slate-200">
                  {simulation.affectedSummary.map((item, i) => (
                    <li
                      key={i}
                      className="rounded-xl bg-[#080B14] border border-red-500/20 p-3"
                    >
                      • {item}
                    </li>
                  ))}
                </ul>

                <h4 className="text-xs font-mono uppercase tracking-wider text-amber-300 pt-2">
                  Alternative Arrangements
                </h4>
                <ul className="space-y-2 text-xs text-slate-300">
                  {simulation.alternativeArrangements.map((alt, i) => (
                    <li
                      key={i}
                      className="rounded-xl bg-[#080B14] border border-white/[0.06] p-3"
                    >
                      • {alt}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-mono uppercase tracking-wider text-emerald-300">
                  Recommended Recovery Action Plan
                </h4>
                <ol className="space-y-2 text-xs text-slate-200">
                  {simulation.recoveryActionPlan.map((step, i) => (
                    <li
                      key={i}
                      className="flex gap-2.5 rounded-xl bg-[#080B14] border border-emerald-500/20 p-3"
                    >
                      <span className="font-mono text-emerald-400 font-semibold">
                        0{i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>

                {simulation.newEmergencyTasks.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-cyan-300">
                      Emergency Tasks Queued on Apply (
                      {simulation.newEmergencyTasks.length})
                    </h4>
                    {simulation.newEmergencyTasks.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl bg-[#080B14] border border-cyan-500/20 p-3 text-xs"
                      >
                        <div className="font-medium text-white">{t.title}</div>
                        <div className="text-slate-400 mt-0.5">
                          {t.description} · Owner: {t.assignedRole}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
