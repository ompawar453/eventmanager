"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Cpu,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Terminal,
  XCircle,
} from "lucide-react";
import {
  AgentActivity,
  AgentExecutionStatus,
  WorkflowStatus,
} from "@/types/event";
import { Badge, Button, Card } from "@/components/ui/Primitives";

interface WarRoomViewProps {
  activities: AgentActivity[];
  isRunning: boolean;
  workflowStatus?: WorkflowStatus;
  revisionCount: number;
  issuesDetectedCount: number;
  isDemo?: boolean;
  onReAudit?: () => void;
  isReAuditing?: boolean;
}

function getAgentState(
  agent: "mastermind" | "workhorse" | "devils_advocate",
  activities: AgentActivity[],
  isRunning: boolean
): {
  status: AgentExecutionStatus;
  latestAction: string;
  latestDetail: string;
  progress: number;
} {
  const own = activities.filter((a) => a.agent === agent);
  const last = own[own.length - 1];
  if (!last) {
    return {
      status: isRunning ? "idle" : "idle",
      latestAction: "Standby — awaiting handoff",
      latestDetail: "Will activate automatically in pipeline sequence.",
      progress: 0,
    };
  }

  let progress = 100;
  if (last.status === "working" || last.status === "revising") progress = 62;
  else if (last.status === "idle") progress = 0;

  return {
    status: last.status,
    latestAction: last.action,
    latestDetail: last.detail,
    progress,
  };
}

function StatusPill({ status }: { status: AgentExecutionStatus }) {
  switch (status) {
    case "working":
      return (
        <Badge variant="purple">
          <Loader2 className="h-3 w-3 animate-spin" />
          Working
        </Badge>
      );
    case "revising":
      return (
        <Badge variant="cyan">
          <RefreshCw className="h-3 w-3 animate-spin" />
          Revising
        </Badge>
      );
    case "completed":
      return (
        <Badge variant="green">
          <CheckCircle2 className="h-3 w-3" />
          Completed
        </Badge>
      );
    case "warning":
      return (
        <Badge variant="amber">
          <AlertTriangle className="h-3 w-3" />
          Flagged Issues
        </Badge>
      );
    case "error":
      return (
        <Badge variant="red">
          <XCircle className="h-3 w-3" />
          Failed
        </Badge>
      );
    default:
      return <Badge variant="slate">Standby</Badge>;
  }
}

export function WarRoomView({
  activities,
  isRunning,
  workflowStatus,
  revisionCount,
  issuesDetectedCount,
  isDemo,
  onReAudit,
  isReAuditing,
}: WarRoomViewProps) {
  const mastermindState = getAgentState("mastermind", activities, isRunning);
  const workhorseState = getAgentState("workhorse", activities, isRunning);
  const advocateState = getAgentState("devils_advocate", activities, isRunning);

  const cards = [
    {
      key: "mastermind" as const,
      name: "Mastermind",
      role: "Strategic Planner & Orchestrator",
      icon: Brain,
      border: "border-purple-500/40",
      glow: "from-purple-500/15 to-transparent",
      barColor: "bg-purple-500",
      iconBg: "bg-purple-500/15 text-purple-300",
      state: mastermindState,
      metricLabel: "Pipeline Role",
      metricValue: "Decompose & Assign",
    },
    {
      key: "workhorse" as const,
      name: "Workhorse",
      role: "Execution & Revision Specialist",
      icon: Cpu,
      border: "border-cyan-500/40",
      glow: "from-cyan-500/15 to-transparent",
      barColor: "bg-cyan-500",
      iconBg: "bg-cyan-500/15 text-cyan-300",
      state: workhorseState,
      metricLabel: "Revision Cycles",
      metricValue: `${revisionCount} / 2`,
    },
    {
      key: "devils_advocate" as const,
      name: "Devil's Advocate",
      role: "Critical Auditor & Risk Analyst",
      icon: ShieldAlert,
      border: "border-amber-500/40",
      glow: "from-amber-500/15 to-transparent",
      barColor: "bg-amber-500",
      iconBg: "bg-amber-500/15 text-amber-300",
      state: advocateState,
      metricLabel: "Issues Detected",
      metricValue: String(issuesDetectedCount),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header status bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-lg font-semibold text-white">
            AI Agent War Room
          </h2>
          {isDemo && (
            <Badge variant="amber">PRECOMPUTED DEMO TRACE</Badge>
          )}
          {isRunning ? (
            <Badge variant="cyan">
              <Loader2 className="h-3 w-3 animate-spin" />
              Live Pipeline Executing
            </Badge>
          ) : workflowStatus ? (
            <Badge
              variant={
                workflowStatus === "Approved"
                  ? "green"
                  : workflowStatus === "Needs Review"
                    ? "amber"
                    : "red"
              }
            >
              Workflow Status: {workflowStatus}
            </Badge>
          ) : null}
        </div>

        {onReAudit && !isRunning && (
          <Button
            size="sm"
            variant="secondary"
            onClick={onReAudit}
            disabled={isReAuditing}
          >
            {isReAuditing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 text-amber-400" />
            )}
            Re-run Devil&apos;s Advocate Audit
          </Button>
        )}
      </div>

      {/* Three Agent Cards with Animated Directional Connectors */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 relative">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          const active =
            card.state.status === "working" || card.state.status === "revising";

          return (
            <motion.div
              key={card.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08 }}
              className="relative"
            >
              <Card
                className={`h-full flex flex-col justify-between bg-gradient-to-b ${card.glow} ${
                  active ? card.border : "border-white/10"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.iconBg} border border-white/10`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-white">
                          {card.name}
                        </h3>
                        <p className="text-xs text-slate-400">{card.role}</p>
                      </div>
                    </div>
                    <StatusPill status={card.state.status} />
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1.5">
                      <span>Execution Progress</span>
                      <span>{card.state.progress}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${card.barColor} transition-all duration-500`}
                        style={{ width: `${card.state.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Latest Action */}
                  <div className="mt-4 rounded-xl bg-[#080B14]/80 border border-white/[0.07] p-3 space-y-1">
                    <div className="text-xs font-medium text-slate-100">
                      {card.state.latestAction}
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {card.state.latestDetail}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs">
                  <span className="text-slate-400">{card.metricLabel}</span>
                  <span className="font-mono font-semibold text-slate-200">
                    {card.metricValue}
                  </span>
                </div>
              </Card>

              {/* Animated directional connector on desktop */}
              {idx < 2 && (
                <div
                  aria-hidden="true"
                  className="hidden lg:flex items-center justify-center absolute -right-4 top-1/2 -translate-y-1/2 z-20 h-7 w-7 rounded-full bg-[#111827] border border-white/20 shadow"
                >
                  <ArrowRight
                    className={`h-3.5 w-3.5 ${
                      active ? "text-cyan-400 animate-pulse" : "text-slate-400"
                    }`}
                  />
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Feedback Loop Indicator */}
      <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200/90">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-3.5 w-3.5 text-amber-400" />
          <span>
            Self-Correction Loop: Devil&apos;s Advocate routes critical/high
            findings back to Workhorse (bounded at max 2 revision cycles).
          </span>
        </div>
        <span className="font-mono text-amber-300">
          Revisions executed: {revisionCount}
        </span>
      </div>

      {/* Chronological Activity Feed */}
      <Card>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-white">
              Chronological Agent Execution Log
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {activities.length} event(s)
          </span>
        </div>

        {activities.length === 0 ? (
          <p className="text-sm text-slate-400 py-4 text-center">
            No execution activity recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {activities.map((act) => {
              const badgeColor =
                act.agent === "mastermind"
                  ? "purple"
                  : act.agent === "workhorse"
                    ? "cyan"
                    : act.agent === "devils_advocate"
                      ? "amber"
                      : "green";

              const agentDisplay =
                act.agent === "mastermind"
                  ? "Mastermind"
                  : act.agent === "workhorse"
                    ? "Workhorse"
                    : act.agent === "devils_advocate"
                      ? "Devil's Advocate"
                      : "Orchestrator";

              return (
                <div
                  key={act.id}
                  className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 rounded-xl bg-[#080B14]/70 border border-white/[0.06] p-3.5"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={badgeColor}>{agentDisplay}</Badge>
                      {typeof act.revisionCycle === "number" && (
                        <span className="text-[11px] font-mono text-slate-400">
                          Cycle #{act.revisionCycle}
                        </span>
                      )}
                      <span className="text-sm font-medium text-slate-100">
                        {act.action}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {act.detail}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 shrink-0">
                    {new Date(act.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
