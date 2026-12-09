"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Activity,
  Bot,
  Calendar,
  CalendarPlus,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  FileJson,
  FileSpreadsheet,
  Flame,
  GitCompare,
  LayoutDashboard,
  Menu,
  Play,
  Plus,
  Printer,
  Radio,
  Settings,
  ShieldAlert,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  BudgetCategory,
  ChecklistTask,
  CopilotMessage,
  DisasterSimulationResult,
  EventPlan,
  ScheduleItem,
  ScheduleStatus,
} from "@/types/event";
import {
  deleteEventPlan,
  getActiveEventPlan,
  loadSavedEvents,
  setActiveEventId,
  upsertEventPlan,
} from "@/lib/storage";
import { createDemoEventPlan } from "@/lib/demoData";
import { formatCurrencyMinor } from "@/lib/currency";
import {
  exportBudgetCSV,
  exportEventJSON,
  exportScheduleICS,
  printEventKitPDF,
} from "@/lib/export";
import { recalculateBudgetPercentages } from "@/lib/validation";
import { BrandLogo } from "@/components/ui/BrandLogo";
import {
  Badge,
  Button,
  Card,
  DashboardErrorBoundary,
} from "@/components/ui/Primitives";
import { OverviewPanel } from "@/components/dashboard/OverviewPanel";
import { WarRoomView } from "@/components/war-room/WarRoomView";
import { SchedulePanel } from "@/components/dashboard/SchedulePanel";
import { BudgetPanel } from "@/components/dashboard/BudgetPanel";
import { ChecklistPanel } from "@/components/dashboard/ChecklistPanel";
import { RiskCenterPanel } from "@/components/dashboard/RiskCenterPanel";
import { DisasterSimulatorPanel } from "@/components/dashboard/DisasterSimulatorPanel";
import { AuditHistoryPanel } from "@/components/dashboard/AuditHistoryPanel";
import { CommandCenterPanel } from "@/components/dashboard/CommandCenterPanel";
import { CopilotPanel } from "@/components/dashboard/CopilotPanel";
import { SettingsPanel } from "@/components/dashboard/SettingsPanel";

type TabId =
  | "overview"
  | "war_room"
  | "schedule"
  | "budget"
  | "checklist"
  | "risks"
  | "simulator"
  | "audit"
  | "command"
  | "copilot"
  | "settings";

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: React.ElementType;
  badge?: string;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "war_room", label: "AI Agent War Room", icon: Activity },
  { id: "schedule", label: "Schedule", icon: Calendar },
  { id: "budget", label: "Budget", icon: Wallet },
  { id: "checklist", label: "Checklist", icon: CheckSquare },
  { id: "risks", label: "Risk Center", icon: ShieldAlert },
  { id: "simulator", label: "Disaster Simulator", icon: Flame, badge: "What-If" },
  { id: "audit", label: "Audit History", icon: GitCompare },
  { id: "command", label: "Command Center", icon: Radio },
  { id: "copilot", label: "AI Copilot", icon: Bot },
  { id: "settings", label: "Event Settings", icon: Settings },
];

function computeDaysRemaining(eventDateStr: string): string {
  const target = new Date(`${eventDateStr}T00:00:00`);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.ceil(
    (target.getTime() - today.getTime()) / 86_400_000
  );
  if (Number.isNaN(diffDays)) return "—";
  if (diffDays === 0) return "Today";
  if (diffDays < 0) return `${Math.abs(diffDays)}d ago`;
  return `${diffDays}d left`;
}

function subscribeHydration() {
  return () => {};
}

function SidebarNav({
  activeTab,
  sidebarCollapsed,
  mobile = false,
  onSelectTab,
}: {
  activeTab: TabId;
  sidebarCollapsed: boolean;
  mobile?: boolean;
  onSelectTab: (id: TabId) => void;
}) {
  return (
    <nav className="flex-1 space-y-1 px-2.5 py-3 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
              active
                ? "bg-purple-600/20 text-white border border-purple-500/35"
                : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] border border-transparent"
            }`}
          >
            <Icon
              className={`h-4 w-4 shrink-0 ${
                active ? "text-purple-400" : "text-slate-400"
              }`}
            />
            {(!sidebarCollapsed || mobile) && (
              <>
                <span className="truncate">{item.label}</span>
                {item.badge && (
                  <span className="ml-auto text-[10px] font-mono rounded-full bg-red-500/15 text-red-300 px-1.5 py-0.5">
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </button>
        );
      })}
    </nav>
  );
}

export default function DashboardPage() {
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );
  const [activeEvent, setActiveEvent] = useState<EventPlan | null>(() =>
    getActiveEventPlan()
  );
  const [allEvents, setAllEvents] = useState<EventPlan[]>(() =>
    loadSavedEvents()
  );
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [reAuditLoading, setReAuditLoading] = useState(false);
  const [reAuditError, setReAuditError] = useState<string | null>(null);

  const persistUpdate = (nextPlan: EventPlan) => {
    const saved = upsertEventPlan(nextPlan);
    setActiveEvent(saved);
    setAllEvents(loadSavedEvents());
  };

  const handleLoadDemo = () => {
    const demo = createDemoEventPlan();
    const saved = upsertEventPlan(demo);
    setActiveEvent(saved);
    setAllEvents(loadSavedEvents());
    setActiveTab("overview");
  };

  const handleSelectEvent = (id: string) => {
    setActiveEventId(id);
    const match = loadSavedEvents().find((e) => e.id === id) || null;
    setActiveEvent(match);
    setActiveTab("overview");
  };

  const handleDeleteEvent = (id: string) => {
    const remaining = deleteEventPlan(id);
    setAllEvents(remaining);
    setActiveEvent(getActiveEventPlan());
  };

  const handleUpdateBudget = (nextCategories: BudgetCategory[]) => {
    if (!activeEvent) return;
    persistUpdate({
      ...activeEvent,
      currentPlan: {
        ...activeEvent.currentPlan,
        budgetBreakdown: nextCategories,
      },
    });
  };

  const handleUpdateSchedules = (
    preEventTimeline: ScheduleItem[],
    eventDaySchedule: ScheduleItem[]
  ) => {
    if (!activeEvent) return;
    persistUpdate({
      ...activeEvent,
      currentPlan: {
        ...activeEvent.currentPlan,
        preEventTimeline,
        eventDaySchedule,
      },
    });
  };

  const handleUpdateChecklist = (tasks: ChecklistTask[]) => {
    if (!activeEvent) return;
    persistUpdate({
      ...activeEvent,
      currentPlan: {
        ...activeEvent.currentPlan,
        checklist: tasks,
      },
    });
  };

  const handleUpdateScheduleStatus = (
    scheduleId: string,
    status: ScheduleStatus
  ) => {
    if (!activeEvent) return;
    const nextEventDay = activeEvent.currentPlan.eventDaySchedule.map((item) =>
      item.id === scheduleId ? { ...item, status } : item
    );
    persistUpdate({
      ...activeEvent,
      currentPlan: {
        ...activeEvent.currentPlan,
        eventDaySchedule: nextEventDay,
      },
    });
  };

  const handleApplyRecoveryPlan = (sim: DisasterSimulationResult) => {
    if (!activeEvent) return;
    const existingIds = new Set(activeEvent.currentPlan.checklist.map((t) => t.id));
    const uniqueEmergencyTasks = sim.newEmergencyTasks.map((t, idx) => {
      let id = t.id;
      if (existingIds.has(id)) {
        id = `${id}-${Date.now()}-${idx}`;
      }
      existingIds.add(id);
      return { ...t, id };
    });
    const nextTasks = [
      ...uniqueEmergencyTasks,
      ...activeEvent.currentPlan.checklist,
    ];
    persistUpdate({
      ...activeEvent,
      currentPlan: {
        ...activeEvent.currentPlan,
        budgetBreakdown: sim.revisedBudgetBreakdown,
        eventDaySchedule: sim.revisedEventDaySchedule,
        checklist: nextTasks,
        revisionSummary: `Applied Disaster Recovery Plan (${sim.scenario.title})`,
      },
    });
  };

  const handleApplyCopilotChanges = (
    changes: NonNullable<CopilotMessage["proposedChanges"]>
  ) => {
    if (!activeEvent) return;
    let nextBudget = activeEvent.currentPlan.budgetBreakdown;
    if (changes.budgetAdjustments?.length) {
      const adjMap = new Map(
        changes.budgetAdjustments.map((a) => [
          a.categoryName.toLowerCase(),
          a.deltaMinor,
        ])
      );
      nextBudget = recalculateBudgetPercentages(
        nextBudget.map((cat) => {
          const delta = adjMap.get(cat.name.toLowerCase());
          if (!delta || cat.locked) return cat;
          return {
            ...cat,
            allocatedMinor: Math.max(0, cat.allocatedMinor + delta),
          };
        }),
        activeEvent.input.totalBudgetMinor
      );
    }

    let nextChecklist = activeEvent.currentPlan.checklist;
    if (changes.newTasks?.length) {
      const added: ChecklistTask[] = changes.newTasks.map((t, idx) => ({
        id: `cop-${Date.now()}-${idx}`,
        title: t.title,
        description: t.description,
        category: t.category,
        priority: t.priority,
        deadline: activeEvent.input.eventDate,
        assignedRole: t.assignedRole,
        dependencies: [],
        completed: false,
      }));
      nextChecklist = [...added, ...nextChecklist];
    }

    persistUpdate({
      ...activeEvent,
      currentPlan: {
        ...activeEvent.currentPlan,
        budgetBreakdown: nextBudget,
        checklist: nextChecklist,
      },
    });
  };

  const handleReAudit = async () => {
    if (!activeEvent || reAuditLoading) return;
    setReAuditLoading(true);
    setReAuditError(null);
    try {
      const res = await fetch("/api/events/revise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventPlan: activeEvent, autoFix: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReAuditError(data.error || "Live AI re-audit failed.");
      } else if (data.eventPlan) {
        persistUpdate(data.eventPlan);
      }
    } catch {
      setReAuditError("Network error running re-audit.");
    } finally {
      setReAuditLoading(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#080B14] flex items-center justify-center text-sm text-slate-400">
        Loading EventVerse AI workspace...
      </div>
    );
  }

  if (!activeEvent) {
    return (
      <div className="min-h-screen bg-[#080B14] text-slate-100 bg-grid-pattern flex flex-col">
        <header className="border-b border-white/[0.07] px-6 py-4 flex items-center justify-between">
          <BrandLogo />
          <Link href="/">
            <Button size="sm" variant="ghost">
              Back to Home
            </Button>
          </Link>
        </header>
        <div className="flex-1 flex items-center justify-center p-6">
          <Card className="max-w-lg w-full text-center space-y-5 p-8">
            <h1 className="text-2xl font-bold text-white">
              No Active Event Plan Found
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Launch our built-in <strong className="text-slate-200">TechNova 2026</strong>{" "}
              demo event immediately (no API key required) or generate a brand-new
              AI event plan with Mastermind, Workhorse, and Devil&apos;s
              Advocate.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Button variant="cyan" size="lg" onClick={handleLoadDemo}>
                <Play className="h-4 w-4" />
                Try Live Demo (TechNova 2026)
              </Button>
              <Link href="/create">
                <Button size="lg" className="w-full sm:w-auto">
                  <Plus className="h-4 w-4" />
                  Create Event Plan
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const eventTitle =
    activeEvent.input.eventName || `${activeEvent.input.eventType} Plan`;
  const daysRemaining = computeDaysRemaining(activeEvent.input.eventDate);

  return (
    <div className="min-h-screen bg-[#080B14] text-[#F8FAFC] flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`no-print hidden lg:flex flex-col border-r border-white/[0.07] bg-[#0B101B] transition-all duration-200 shrink-0 ${
          sidebarCollapsed ? "w-[70px]" : "w-64"
        }`}
      >
        <div className="flex items-center justify-between px-3.5 py-4 border-b border-white/[0.07]">
          <BrandLogo compact={sidebarCollapsed} />
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label="Toggle sidebar"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <SidebarNav
          activeTab={activeTab}
          sidebarCollapsed={sidebarCollapsed}
          onSelectTab={(id) => setActiveTab(id)}
        />

        <div className="p-3 border-t border-white/[0.07]">
          <Link href="/create">
            <Button
              size="sm"
              variant="secondary"
              className="w-full justify-center"
            >
              <Plus className="h-3.5 w-3.5" />
              {!sidebarCollapsed && <span>New Event</span>}
            </Button>
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-68 bg-[#0B101B] border-r border-white/10 flex flex-col">
            <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarNav
              activeTab={activeTab}
              sidebarCollapsed={false}
              mobile
              onSelectTab={(id) => {
                setActiveTab(id);
                setMobileMenuOpen(false);
              }}
            />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Dashboard Top Header */}
        <header className="no-print sticky top-0 z-30 border-b border-white/[0.07] bg-[#080B14]/90 backdrop-blur-xl px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 rounded-xl border border-white/10 bg-[#111827] text-slate-300"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base sm:text-lg font-bold text-white truncate">
                    {eventTitle}
                  </h1>
                  <Badge variant="purple">{activeEvent.input.eventType}</Badge>
                  {activeEvent.isDemo && (
                    <Badge variant="amber">DEMO DATA</Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-0.5 font-mono">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                    {activeEvent.input.eventDate} ({daysRemaining})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-purple-400" />
                    {activeEvent.input.guestCount} guests
                  </span>
                  <span>
                    Readiness: {activeEvent.readinessScore.total}/100
                  </span>
                </div>
              </div>
            </div>

            {/* Export Event Kit Menu */}
            <div className="relative">
              <Button
                size="sm"
                variant="cyan"
                onClick={() => setExportMenuOpen((v) => !v)}
              >
                <Download className="h-3.5 w-3.5" />
                Export Event Kit
              </Button>

              {exportMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-white/15 bg-[#111827] p-2 shadow-xl z-50 space-y-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      printEventKitPDF();
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    <Printer className="h-4 w-4 text-purple-400" />
                    Print-Friendly PDF Brief
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      exportBudgetCSV(activeEvent);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
                    Budget Breakdown (.CSV)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      exportScheduleICS(activeEvent);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    <CalendarPlus className="h-4 w-4 text-cyan-400" />
                    Event-Day Calendar (.ICS)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      exportEventJSON(activeEvent);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    <FileJson className="h-4 w-4 text-amber-400" />
                    Full Event Backup (.JSON)
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Active Panel Content */}
        <main className="no-print flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {reAuditError && (
            <Card className="mb-4 border-amber-500/35 bg-amber-500/10 text-xs text-amber-200 flex items-center justify-between">
              <span>{reAuditError}</span>
              <button
                type="button"
                onClick={() => setReAuditError(null)}
                className="underline ml-3 cursor-pointer"
              >
                Dismiss
              </button>
            </Card>
          )}

          <DashboardErrorBoundary>
            {activeTab === "overview" && (
              <OverviewPanel
                eventPlan={activeEvent}
                onNavigate={(t) => setActiveTab(t as TabId)}
              />
            )}
            {activeTab === "war_room" && (
              <WarRoomView
                activities={activeEvent.agentMeta.activities}
                isRunning={false}
                workflowStatus={activeEvent.agentMeta.workflowStatus}
                revisionCount={activeEvent.agentMeta.revisionCount}
                issuesDetectedCount={
                  activeEvent.agentMeta.initialAudit.issues.length
                }
                isDemo={activeEvent.isDemo}
                onReAudit={handleReAudit}
                isReAuditing={reAuditLoading}
              />
            )}
            {activeTab === "schedule" && (
              <SchedulePanel
                eventPlan={activeEvent}
                onUpdateSchedules={handleUpdateSchedules}
              />
            )}
            {activeTab === "budget" && (
              <BudgetPanel
                eventPlan={activeEvent}
                onUpdateBudget={handleUpdateBudget}
              />
            )}
            {activeTab === "checklist" && (
              <ChecklistPanel
                eventPlan={activeEvent}
                onUpdateChecklist={handleUpdateChecklist}
              />
            )}
            {activeTab === "risks" && (
              <RiskCenterPanel eventPlan={activeEvent} />
            )}
            {activeTab === "simulator" && (
              <DisasterSimulatorPanel
                eventPlan={activeEvent}
                onApplyRecoveryPlan={handleApplyRecoveryPlan}
              />
            )}
            {activeTab === "audit" && (
              <AuditHistoryPanel eventPlan={activeEvent} />
            )}
            {activeTab === "command" && (
              <CommandCenterPanel
                eventPlan={activeEvent}
                onUpdateScheduleStatus={handleUpdateScheduleStatus}
              />
            )}
            {activeTab === "copilot" && (
              <CopilotPanel
                eventPlan={activeEvent}
                onApplyProposedChanges={handleApplyCopilotChanges}
              />
            )}
            {activeTab === "settings" && (
              <SettingsPanel
                activeEvent={activeEvent}
                allEvents={allEvents}
                onSelectEvent={handleSelectEvent}
                onDeleteEvent={handleDeleteEvent}
                onLoadDemo={handleLoadDemo}
              />
            )}
          </DashboardErrorBoundary>
        </main>

        {/* Print-only Complete Event Kit Document */}
        <section className="hidden print-only p-8 space-y-6 text-slate-900 bg-white">
          <div className="border-b pb-4">
            <h1 className="text-2xl font-bold">
              EventVerse AI — {eventTitle}
            </h1>
            <p className="text-sm text-slate-600">
              {activeEvent.input.eventType} · Date: {activeEvent.input.eventDate}{" "}
              · Guests: {activeEvent.input.guestCount} · Budget:{" "}
              {formatCurrencyMinor(
                activeEvent.input.totalBudgetMinor,
                activeEvent.input.currency
              )}{" "}
              · Readiness Score: {activeEvent.readinessScore.total}/100 (
              {activeEvent.readinessScore.label})
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {activeEvent.agentMeta.mastermind.eventSummary}
            </p>
          </div>

          <div>
            <h2 className="text-lg font-bold mb-2">Budget Breakdown</h2>
            <table className="w-full text-xs border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 p-1.5 text-left">
                    Category
                  </th>
                  <th className="border border-slate-300 p-1.5 text-left">
                    Allocated
                  </th>
                  <th className="border border-slate-300 p-1.5 text-left">
                    Share
                  </th>
                  <th className="border border-slate-300 p-1.5 text-left">
                    Notes
                  </th>
                </tr>
              </thead>
              <tbody>
                {activeEvent.currentPlan.budgetBreakdown.map((b) => (
                  <tr key={b.id}>
                    <td className="border border-slate-300 p-1.5 font-medium">
                      {b.name}
                    </td>
                    <td className="border border-slate-300 p-1.5">
                      {formatCurrencyMinor(
                        b.allocatedMinor,
                        activeEvent.input.currency
                      )}
                    </td>
                    <td className="border border-slate-300 p-1.5">
                      {b.percentage}%
                    </td>
                    <td className="border border-slate-300 p-1.5">
                      {b.explanation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h2 className="text-lg font-bold mb-2">Event-Day Schedule</h2>
            <ul className="space-y-1 text-xs">
              {activeEvent.currentPlan.eventDaySchedule.map((s) => (
                <li key={s.id}>
                  <strong>
                    {s.startTime}–{s.endTime}
                  </strong>{" "}
                  | {s.activity} ({s.location} — {s.assignedRole})
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-bold mb-2">Task Checklist</h2>
            <ul className="space-y-1 text-xs">
              {activeEvent.currentPlan.checklist.map((t) => (
                <li key={t.id}>
                  [{t.completed ? "DONE" : "OPEN"}] {t.title} ({t.priority},{" "}
                  {t.assignedRole}, Due {t.deadline})
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-bold mb-2">
              Risk Assessment &amp; Contingencies
            </h2>
            <ul className="space-y-1 text-xs">
              {activeEvent.currentPlan.contingencyPlans.map((c) => (
                <li key={c.id}>
                  <strong>{c.trigger}:</strong> {c.immediateAction} (Fallback:{" "}
                  {c.fallbackPlan})
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
