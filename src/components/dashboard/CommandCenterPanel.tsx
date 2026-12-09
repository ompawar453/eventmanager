"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  LifeBuoy,
  Radio,
  Timer,
} from "lucide-react";
import { EventPlan, ScheduleItem, ScheduleStatus } from "@/types/event";
import { Badge, Button, Card } from "@/components/ui/Primitives";

export function CommandCenterPanel({
  eventPlan,
  onUpdateScheduleStatus,
}: {
  eventPlan: EventPlan;
  onUpdateScheduleStatus: (scheduleId: string, status: ScheduleStatus) => void;
}) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const targetIso = `${eventPlan.input.eventDate}T${
    eventPlan.input.startTime || "09:00"
  }:00`;
  const targetMs = new Date(targetIso).getTime();
  const diffMs = Number.isNaN(targetMs) ? 0 : targetMs - nowMs;

  const days = Math.max(0, Math.floor(diffMs / 86_400_000));
  const hours = Math.max(0, Math.floor((diffMs % 86_400_000) / 3_600_000));
  const mins = Math.max(0, Math.floor((diffMs % 3_600_000) / 60_000));
  const secs = Math.max(0, Math.floor((diffMs % 60_000) / 1000));

  const schedule = eventPlan.currentPlan.eventDaySchedule
    .slice()
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const currentItem =
    schedule.find((s) => s.status === "in_progress") ||
    schedule.find((s) => s.status === "pending");
  const completedCount = schedule.filter((s) => s.status === "completed").length;
  const delayedCount = schedule.filter((s) => s.status === "delayed").length;
  const priorityTasks = eventPlan.currentPlan.checklist.filter(
    (t) => !t.completed && (t.priority === "critical" || t.priority === "high")
  );

  const cycleButton = (item: ScheduleItem, status: ScheduleStatus) => (
    <button
      type="button"
      onClick={() => onUpdateScheduleStatus(item.id, status)}
      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
        item.status === status
          ? status === "completed"
            ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-200"
            : status === "delayed"
              ? "bg-red-500/20 border-red-500/50 text-red-200"
              : status === "in_progress"
                ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-200"
                : "bg-slate-700/60 border-slate-500 text-white"
          : "bg-[#080B14] border-white/10 text-slate-400 hover:text-white"
      }`}
    >
      {status.replace("_", " ")}
    </button>
  );

  return (
    <div className="space-y-6">
      {/* Live Countdown & KPI strip */}
      <Card className="border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 via-[#111827] to-purple-500/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-cyan-400 animate-pulse" />
              <h2 className="text-base font-semibold text-white">
                Event-Day Live Command Center
              </h2>
            </div>
            <p className="text-xs text-slate-300">
              Track active run-of-show sessions, flag delays immediately, and
              access emergency contingency playbooks in one tap.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-[#080B14]/90 border border-white/10 px-4 py-3 font-mono">
            <Timer className="h-4 w-4 text-purple-400" />
            {diffMs > 0 ? (
              <div className="flex items-center gap-3 text-sm">
                <span>
                  <strong className="text-white text-lg">{days}</strong>
                  <span className="text-slate-400 text-xs ml-0.5">d</span>
                </span>
                <span>
                  <strong className="text-white text-lg">{hours}</strong>
                  <span className="text-slate-400 text-xs ml-0.5">h</span>
                </span>
                <span>
                  <strong className="text-white text-lg">{mins}</strong>
                  <span className="text-slate-400 text-xs ml-0.5">m</span>
                </span>
                <span>
                  <strong className="text-cyan-300 text-lg">{secs}</strong>
                  <span className="text-slate-400 text-xs ml-0.5">s</span>
                </span>
              </div>
            ) : (
              <span className="text-xs text-emerald-300 font-semibold">
                EVENT WINDOW ACTIVE / CONCLUDED
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* Current Spotlight + Counters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-2 border-cyan-500/25">
          <div className="text-xs font-mono uppercase text-cyan-300 mb-1">
            Active / Next Up Session
          </div>
          {currentItem ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-white">
                  {currentItem.activity}
                </h3>
                <Badge variant="cyan">
                  {currentItem.startTime} – {currentItem.endTime}
                </Badge>
              </div>
              <p className="text-xs text-slate-400">
                Owner: {currentItem.assignedRole} · Location:{" "}
                {currentItem.location}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  size="sm"
                  variant="cyan"
                  onClick={() =>
                    onUpdateScheduleStatus(currentItem.id, "in_progress")
                  }
                >
                  Mark In Progress
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    onUpdateScheduleStatus(currentItem.id, "completed")
                  }
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Mark Completed
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() =>
                    onUpdateScheduleStatus(currentItem.id, "delayed")
                  }
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Flag Delayed
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-emerald-300">
              All event-day sessions are marked completed!
            </p>
          )}
        </Card>

        <Card className="space-y-2">
          <div className="text-xs text-slate-400">Live Run-of-Show Pulse</div>
          <div className="flex justify-between text-xs pt-1">
            <span className="text-emerald-300">Completed</span>
            <span className="font-mono font-bold text-white">
              {completedCount} / {schedule.length}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-red-300">Delayed</span>
            <span className="font-mono font-bold text-white">
              {delayedCount}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-amber-300">Open Priority Tasks</span>
            <span className="font-mono font-bold text-white">
              {priorityTasks.length}
            </span>
          </div>
        </Card>
      </div>

      {/* Live Timeline Controls + Emergency Playbooks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Clock className="h-4 w-4 text-cyan-400" />
            Live Session Status Board
          </h3>
          <div className="space-y-2.5">
            {schedule.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-[#080B14] border border-white/[0.07] p-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-cyan-300">
                      {item.startTime}–{item.endTime}
                    </span>
                    <span className="font-medium text-white">
                      {item.activity}
                    </span>
                  </div>
                  <div className="text-slate-400 mt-0.5">
                    {item.assignedRole} · {item.location}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {cycleButton(item, "pending")}
                  {cycleButton(item, "in_progress")}
                  {cycleButton(item, "completed")}
                  {cycleButton(item, "delayed")}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <LifeBuoy className="h-4 w-4 text-amber-400" />
            Emergency Action Shortcuts
          </h3>
          <div className="space-y-2.5">
            {eventPlan.currentPlan.contingencyPlans.map((con) => (
              <div
                key={con.id}
                className="rounded-xl bg-[#080B14] border border-amber-500/20 p-3 text-xs space-y-1"
              >
                <div className="font-semibold text-amber-200">
                  {con.trigger}
                </div>
                <p className="text-slate-300">{con.immediateAction}</p>
                <div className="text-[11px] font-mono text-slate-500">
                  Owner: {con.ownerRole}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
