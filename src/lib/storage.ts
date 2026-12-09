import { EventPlan } from "@/types/event";
import { calculateReadinessScore } from "@/lib/scoring";

const EVENTS_KEY = "eventverse_ai_events_v1";
const ACTIVE_EVENT_ID_KEY = "eventverse_ai_active_id_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isValidEventPlan(obj: unknown): obj is EventPlan {
  if (!obj || typeof obj !== "object") return false;
  const candidate = obj as Partial<EventPlan>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.input === "object" &&
    candidate.input !== null &&
    typeof candidate.currentPlan === "object" &&
    candidate.currentPlan !== null &&
    Array.isArray(candidate.currentPlan.budgetBreakdown) &&
    Array.isArray(candidate.currentPlan.checklist) &&
    Array.isArray(candidate.currentPlan.eventDaySchedule) &&
    typeof candidate.agentMeta === "object" &&
    candidate.agentMeta !== null
  );
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.map((item, idx) => {
    let nextId = item.id || `item-${idx + 1}`;
    if (seen.has(nextId)) {
      let suffix = 2;
      while (seen.has(`${nextId}-${suffix}`)) suffix += 1;
      nextId = `${nextId}-${suffix}`;
    }
    seen.add(nextId);
    return nextId === item.id ? item : { ...item, id: nextId };
  });
}

function sanitizeEventPlan(plan: EventPlan): EventPlan {
  return {
    ...plan,
    currentPlan: {
      ...plan.currentPlan,
      budgetBreakdown: dedupeById(plan.currentPlan.budgetBreakdown || []),
      preEventTimeline: dedupeById(plan.currentPlan.preEventTimeline || []),
      eventDaySchedule: dedupeById(plan.currentPlan.eventDaySchedule || []),
      checklist: dedupeById(plan.currentPlan.checklist || []),
      resourceRequirements: dedupeById(plan.currentPlan.resourceRequirements || []),
      contingencyPlans: dedupeById(plan.currentPlan.contingencyPlans || []),
    },
    agentMeta: {
      ...plan.agentMeta,
      activities: dedupeById(plan.agentMeta.activities || []),
      finalAudit: {
        ...plan.agentMeta.finalAudit,
        issues: dedupeById(plan.agentMeta.finalAudit?.issues || []),
        riskAssessment: dedupeById(plan.agentMeta.finalAudit?.riskAssessment || []),
      },
    },
  };
}

export function loadSavedEvents(): EventPlan[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidEventPlan).map(sanitizeEventPlan);
  } catch {
    return [];
  }
}

export function saveAllEvents(events: EventPlan[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function upsertEventPlan(plan: EventPlan): EventPlan {
  const cleanPlan = sanitizeEventPlan(plan);
  const updated: EventPlan = {
    ...cleanPlan,
    updatedAt: new Date().toISOString(),
    readinessScore: calculateReadinessScore({
      plan: cleanPlan.currentPlan,
      input: cleanPlan.input,
      unresolvedIssues: cleanPlan.agentMeta.finalAudit.issues,
      workflowStatus: cleanPlan.agentMeta.workflowStatus,
    }),
  };

  const existing = loadSavedEvents();
  const idx = existing.findIndex((e) => e.id === updated.id);
  if (idx >= 0) {
    existing[idx] = updated;
  } else {
    existing.unshift(updated);
  }

  saveAllEvents(existing);
  setActiveEventId(updated.id);
  return updated;
}

export function deleteEventPlan(id: string): EventPlan[] {
  const filtered = loadSavedEvents().filter((e) => e.id !== id);
  saveAllEvents(filtered);
  if (getActiveEventId() === id) {
    setActiveEventId(filtered[0]?.id ?? "");
  }
  return filtered;
}

export function getActiveEventId(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(ACTIVE_EVENT_ID_KEY);
  } catch {
    return null;
  }
}

export function setActiveEventId(id: string): void {
  if (!isBrowser()) return;
  try {
    if (!id) {
      window.localStorage.removeItem(ACTIVE_EVENT_ID_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_EVENT_ID_KEY, id);
    }
  } catch {
    // ignore
  }
}

export function getActiveEventPlan(): EventPlan | null {
  const events = loadSavedEvents();
  if (events.length === 0) return null;
  const activeId = getActiveEventId();
  if (activeId) {
    const match = events.find((e) => e.id === activeId);
    if (match) return match;
  }
  return events[0] ?? null;
}
