"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Edit3,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  ChecklistCategory,
  ChecklistTask,
  EventPlan,
  PriorityLevel,
} from "@/types/event";
import { isTaskOverdue } from "@/lib/scoring";
import { Badge, Button, Card } from "@/components/ui/Primitives";

const CATEGORIES: ChecklistCategory[] = [
  "planning",
  "venue",
  "logistics",
  "catering",
  "marketing",
  "event_day",
  "post_event",
];

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export function ChecklistPanel({
  eventPlan,
  onUpdateChecklist,
}: {
  eventPlan: EventPlan;
  onUpdateChecklist: (tasks: ChecklistTask[]) => void;
}) {
  const tasks = eventPlan.currentPlan.checklist;

  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [sortByPriority, setSortByPriority] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<ChecklistTask | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ChecklistCategory>("planning");
  const [priority, setPriority] = useState<PriorityLevel>("high");
  const [deadline, setDeadline] = useState(eventPlan.input.eventDate);
  const [assignedRole, setAssignedRole] = useState("Event Lead");

  const completedCount = tasks.filter((t) => t.completed).length;
  const overdueCount = tasks.filter((t) =>
    isTaskOverdue(t.deadline, t.completed)
  ).length;

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (catFilter !== "all" && t.category !== catFilter) return false;
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.assignedRole.toLowerCase().includes(q)
        );
      })
      .slice()
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (sortByPriority) {
          return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        }
        return a.deadline.localeCompare(b.deadline);
      });
  }, [tasks, search, catFilter, sortByPriority]);

  const toggleComplete = (id: string) => {
    onUpdateChecklist(
      tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleDelete = (id: string) => {
    onUpdateChecklist(tasks.filter((t) => t.id !== id));
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setCategory("planning");
    setPriority("high");
    setDeadline(eventPlan.input.eventDate);
    setAssignedRole("Event Lead");
    setEditingTask(null);
    setShowForm(false);
  };

  const openEdit = (t: ChecklistTask) => {
    setEditingTask(t);
    setTitle(t.title);
    setDescription(t.description);
    setCategory(t.category);
    setPriority(t.priority);
    setDeadline(t.deadline);
    setAssignedRole(t.assignedRole);
    setShowForm(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const item: ChecklistTask = {
      id: editingTask?.id || `chk-${Date.now()}`,
      title: title.trim(),
      description: description.trim() || "Action item tracked in checklist.",
      category,
      priority,
      deadline,
      assignedRole: assignedRole.trim() || "Event Lead",
      dependencies: editingTask?.dependencies || [],
      completed: editingTask?.completed || false,
    };

    const next = editingTask
      ? tasks.map((t) => (t.id === editingTask.id ? item : t))
      : [item, ...tasks];
    onUpdateChecklist(next);
    resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Progress Overview */}
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">
              Smart Execution Checklist
            </h3>
            <Badge variant="cyan">
              {completedCount}/{tasks.length} Done
            </Badge>
            {overdueCount > 0 && (
              <Badge variant="red">{overdueCount} Overdue</Badge>
            )}
          </div>
          <p className="text-xs text-slate-400">
            Completing tasks immediately updates your Event Readiness Score and
            persists locally.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-40 h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{
                width: `${
                  tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0
                }%`,
              }}
            />
          </div>
          <Button
            size="sm"
            onClick={() => {
              setEditingTask(null);
              setShowForm((v) => !v);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Task
          </Button>
        </div>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks, roles, descriptions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 rounded-xl bg-[#111827] border border-white/10 pl-9 pr-3 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
          />
        </div>

        <select
          aria-label="Filter category"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="h-9 rounded-xl bg-[#111827] border border-white/10 px-3 text-xs text-slate-200"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c.replace("_", " ").toUpperCase()}
            </option>
          ))}
        </select>

        <Button
          size="sm"
          variant="secondary"
          onClick={() => setSortByPriority((v) => !v)}
        >
          Sort: {sortByPriority ? "Priority" : "Deadline"}
        </Button>
      </div>

      {/* Add/Edit Task Form */}
      {showForm && (
        <Card className="border-purple-500/35">
          <form onSubmit={handleSave} className="space-y-3 text-xs">
            <h4 className="text-sm font-semibold text-white">
              {editingTask ? "Edit Task" : "Create Checklist Task"}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-slate-400 mb-1">Title *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ChecklistCategory)
                  }
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c.replace("_", " ")}
                    </option>
                  ))}
                </select>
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
                <label className="block text-slate-400 mb-1">Deadline</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Assigned Role</label>
                <input
                  value={assignedRole}
                  onChange={(e) => setAssignedRole(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-slate-400 mb-1">Description</label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#080B14] border border-white/15 px-3 text-slate-100"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={resetForm}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm">
                {editingTask ? "Update Task" : "Add Task"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Task List */}
      <div className="space-y-2.5">
        {filteredTasks.length === 0 ? (
          <Card className="text-center text-sm text-slate-400 py-8">
            No tasks match your filter.
          </Card>
        ) : (
          filteredTasks.map((task) => {
            const overdue = isTaskOverdue(task.deadline, task.completed);
            return (
              <Card
                key={task.id}
                className={`p-4 flex items-start justify-between gap-3 transition-colors ${
                  task.completed
                    ? "opacity-70 border-white/[0.05]"
                    : overdue
                      ? "border-red-500/40"
                      : "border-white/[0.08]"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleComplete(task.id)}
                    aria-label={`Toggle ${task.title}`}
                    className="mt-0.5 text-slate-400 hover:text-emerald-400 cursor-pointer shrink-0"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-medium ${
                          task.completed
                            ? "line-through text-slate-400"
                            : "text-white"
                        }`}
                      >
                        {task.title}
                      </span>
                      <Badge
                        variant={
                          task.priority === "critical"
                            ? "red"
                            : task.priority === "high"
                              ? "amber"
                              : task.priority === "medium"
                                ? "cyan"
                                : "slate"
                        }
                      >
                        {task.priority}
                      </Badge>
                      <Badge variant="purple">
                        {task.category.replace("_", " ")}
                      </Badge>
                      {overdue && (
                        <Badge variant="red">
                          <AlertCircle className="h-3 w-3" />
                          Overdue
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">{task.description}</p>
                    <div className="flex flex-wrap gap-4 text-[11px] font-mono text-slate-400 pt-0.5">
                      <span>Owner: {task.assignedRole}</span>
                      <span>Due: {task.deadline}</span>
                      {task.dependencies.length > 0 && (
                        <span>Deps: {task.dependencies.join(", ")}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    aria-label={`Edit ${task.title}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(task.id)}
                    aria-label={`Delete ${task.title}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
