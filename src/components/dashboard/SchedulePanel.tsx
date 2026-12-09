"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit3,
  MapPin,
  Plus,
  Trash2,
  UserCheck,
  Wrench,
} from "lucide-react";
import {
  EventPlan,
  PriorityLevel,
  ScheduleConflict,
  ScheduleItem,
} from "@/types/event";
import {
  detectScheduleConflicts,
  parseTimeToMinutes,
} from "@/lib/validation";
import { Badge, Button, Card } from "@/components/ui/Primitives";

export function SchedulePanel({
  eventPlan,
  onUpdateSchedules,
}: {
  eventPlan: EventPlan;
  onUpdateSchedules: (
    preEventTimeline: ScheduleItem[],
    eventDaySchedule: ScheduleItem[]
  ) => void;
}) {
  const [phase, setPhase] = useState<"event_day" | "pre_event">("event_day");
  const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [activity, setActivity] = useState("");
  const [dateLabel, setDateLabel] = useState("Event Day");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:00");
  const [assignedRole, setAssignedRole] = useState("Coordinator");
  const [location, setLocation] = useState("Main Hall");
  const [priority, setPriority] = useState<PriorityLevel>("high");
  const [notes, setNotes] = useState("");

  const preEvent = eventPlan.currentPlan.preEventTimeline;
  const eventDay = eventPlan.currentPlan.eventDaySchedule;
  const activeList = (phase === "event_day" ? eventDay : preEvent)
    .slice()
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const conflicts = detectScheduleConflicts(eventDay);
  const conflictItemIds = new Set<string>();
  conflicts.forEach((c) => {
    conflictItemIds.add(c.itemAId);
    if (c.itemBId) conflictItemIds.add(c.itemBId);
  });

  const resetForm = () => {
    setActivity("");
    setDateLabel(phase === "event_day" ? "Event Day" : "T-7 Days");
    setStartTime("10:00");
    setEndTime("11:00");
    setAssignedRole("Coordinator");
    setLocation("Main Hall");
    setPriority("high");
    setNotes("");
    setEditingItem(null);
    setShowAddForm(false);
  };

  const openEdit = (item: ScheduleItem) => {
    setEditingItem(item);
    setActivity(item.activity);
    setDateLabel(item.dateLabel);
    setStartTime(item.startTime);
    setEndTime(item.endTime);
    setAssignedRole(item.assignedRole);
    setLocation(item.location);
    setPriority(item.priority);
    setNotes(item.notes || "");
    setShowAddForm(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activity.trim()) return;
    const sMin = parseTimeToMinutes(startTime) ?? 600;
    const eMin = parseTimeToMinutes(endTime) ?? 660;
    const durationMinutes = Math.max(15, eMin - sMin);

    const newItem: ScheduleItem = {
      id: editingItem?.id || `${phase}-${Date.now()}`,
      phase,
      dateLabel: dateLabel.trim() || (phase === "event_day" ? "Event Day" : "T-7 Days"),
      startTime,
      endTime,
      activity: activity.trim(),
      durationMinutes,
      assignedRole: assignedRole.trim() || "Coordinator",
      location: location.trim() || "Main Venue",
      dependencies: editingItem?.dependencies || [],
      priority,
      status: editingItem?.status || "pending",
      notes: notes.trim() || undefined,
    };

    if (phase === "event_day") {
      const next = editingItem
        ? eventDay.map((i) => (i.id === editingItem.id ? newItem : i))
        : [...eventDay, newItem];
      onUpdateSchedules(preEvent, next);
    } else {
      const next = editingItem
        ? preEvent.map((i) => (i.id === editingItem.id ? newItem : i))
        : [...preEvent, newItem];
      onUpdateSchedules(next, eventDay);
    }
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (phase === "event_day") {
      onUpdateSchedules(
        preEvent,
        eventDay.filter((i) => i.id !== id)
      );
    } else {
      onUpdateSchedules(
        preEvent.filter((i) => i.id !== id),
        eventDay
      );
    }
  };

  const applyConflictFix = (conflict: ScheduleConflict) => {
    if (!conflict.suggestedNewStartTime || !conflict.suggestedNewEndTime) return;
    const targetId = conflict.itemBId || conflict.itemAId;
    const sMin = parseTimeToMinutes(conflict.suggestedNewStartTime) ?? 0;
    const eMin = parseTimeToMinutes(conflict.suggestedNewEndTime) ?? 60;
    const nextEventDay = eventDay.map((item) =>
      item.id === targetId
        ? {
            ...item,
            startTime: conflict.suggestedNewStartTime!,
            endTime: conflict.suggestedNewEndTime!,
            durationMinutes: Math.max(15, eMin - sMin),
          }
        : item
    );
    onUpdateSchedules(preEvent, nextEventDay);
  };

  return (
    <div className="space-y-6">
      {/* Phase Toggle & Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-[#111827] border border-white/10 p-1">
          <button
            type="button"
            onClick={() => {
              setPhase("event_day");
              setShowAddForm(false);
            }}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              phase === "event_day"
                ? "bg-cyan-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Event-Day Schedule ({eventDay.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setPhase("pre_event");
              setShowAddForm(false);
            }}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              phase === "pre_event"
                ? "bg-purple-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Pre-Event Timeline ({preEvent.length})
          </button>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setEditingItem(null);
            setDateLabel(phase === "event_day" ? "Event Day" : "T-7 Days");
            setShowAddForm((v) => !v);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Activity
        </Button>
      </div>

      {/* Conflict Alert Panel */}
      {phase === "event_day" && conflicts.length > 0 ? (
        <Card className="border-amber-500/40 bg-amber-500/10 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            {conflicts.length} Scheduling Conflict(s) / Buffer Warning(s) Detected
          </div>
          <div className="space-y-2">
            {conflicts.map((c) => (
              <div
                key={c.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#080B14]/80 border border-amber-500/25 p-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={c.severity === "critical" ? "red" : "amber"}>
                      {c.type.replace("_", " ")}
                    </Badge>
                    <span className="text-slate-100 font-medium">
                      {c.description}
                    </span>
                  </div>
                  <p className="text-slate-400">Suggestion: {c.suggestedFix}</p>
                </div>
                {c.suggestedNewStartTime && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => applyConflictFix(c)}
                    className="shrink-0"
                  >
                    <Wrench className="h-3.5 w-3.5 text-cyan-400" />
                    Apply Fix
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      ) : phase === "event_day" ? (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 flex items-center gap-2 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          Zero role or location overlaps detected across your Event-Day schedule.
        </div>
      ) : null}

      {/* Add/Edit Activity Form */}
      {showAddForm && (
        <Card className="border-cyan-500/35">
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-sm font-semibold text-white">
              {editingItem ? "Edit Schedule Activity" : "Add New Activity"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-slate-400 mb-1">Activity Title *</label>
                <input
                  required
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  placeholder="e.g. Sponsor Booth Setup"
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Date / Day Label</label>
                <input
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Start Time</label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">End Time</label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Assigned Role</label>
                <input
                  value={assignedRole}
                  onChange={(e) => setAssignedRole(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Location / Zone</label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Notes</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional instructions"
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={resetForm}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                {editingItem ? "Save Changes" : "Add to Timeline"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Vertical Timeline */}
      <div className="relative space-y-3 pl-5 border-l border-white/10 ml-2">
        {activeList.map((item) => {
          const hasConflict =
            phase === "event_day" && conflictItemIds.has(item.id);

          return (
            <div key={item.id} className="relative">
              <span
                className={`absolute -left-[25px] top-5 h-3 w-3 rounded-full border-2 border-[#080B14] ${
                  hasConflict
                    ? "bg-amber-400"
                    : item.status === "completed"
                      ? "bg-emerald-400"
                      : "bg-cyan-400"
                }`}
              />
              <Card
                className={`p-4 ${
                  hasConflict ? "border-amber-500/45" : "border-white/[0.08]"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-2 py-0.5 rounded-md">
                        <Clock className="h-3 w-3" />
                        {item.startTime} – {item.endTime} ({item.durationMinutes}m)
                      </span>
                      <Badge variant="slate">{item.dateLabel}</Badge>
                      <Badge
                        variant={
                          item.priority === "critical"
                            ? "red"
                            : item.priority === "high"
                              ? "amber"
                              : "slate"
                        }
                      >
                        {item.priority}
                      </Badge>
                      {hasConflict && (
                        <Badge variant="amber">Conflict Detected</Badge>
                      )}
                    </div>

                    <h4 className="text-sm font-semibold text-white">
                      {item.activity}
                    </h4>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="h-3.5 w-3.5 text-purple-400" />
                        {item.assignedRole}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                        {item.location}
                      </span>
                    </div>

                    {item.notes && (
                      <p className="text-xs text-slate-300/80 pt-1">
                        {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.activity}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Delete ${item.activity}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
}
