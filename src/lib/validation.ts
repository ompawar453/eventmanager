import {
  BudgetCategory,
  DeterministicValidationResult,
  EventInput,
  ScheduleConflict,
  ScheduleItem,
  WorkhorseOutput,
} from "@/types/event";

export function parseTimeToMinutes(hhmm: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function minutesToHHMM(totalMinutes: number): string {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function detectScheduleConflicts(
  schedule: ScheduleItem[]
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  const eventDay = schedule.filter((s) => s.phase === "event_day");

  const parsed = eventDay
    .map((item) => ({
      item,
      start: parseTimeToMinutes(item.startTime),
      end: parseTimeToMinutes(item.endTime),
    }))
    .sort((a, b) => (a.start ?? 0) - (b.start ?? 0));

  for (const entry of parsed) {
    if (entry.start === null || entry.end === null || entry.end <= entry.start) {
      conflicts.push({
        id: `conflict-invalid-${entry.item.id}`,
        type: "invalid_time",
        severity: "high",
        itemAId: entry.item.id,
        itemATitle: entry.item.activity,
        description: `"${entry.item.activity}" has invalid or inverted time range (${entry.item.startTime}–${entry.item.endTime}).`,
        suggestedFix: `Set end time after ${entry.item.startTime} (+60 min).`,
        suggestedNewStartTime: entry.item.startTime,
        suggestedNewEndTime:
          entry.start !== null ? minutesToHHMM(entry.start + 60) : "10:00",
      });
    }
  }

  for (let i = 0; i < parsed.length; i++) {
    const a = parsed[i];
    if (a.start === null || a.end === null || a.end <= a.start) continue;

    for (let j = i + 1; j < parsed.length; j++) {
      const b = parsed[j];
      if (b.start === null || b.end === null || b.end <= b.start) continue;

      const overlaps = a.start < b.end && b.start < a.end;
      const sameRole =
        a.item.assignedRole.trim().toLowerCase() ===
          b.item.assignedRole.trim().toLowerCase() &&
        !["all team", "volunteers", "all staff"].includes(
          a.item.assignedRole.trim().toLowerCase()
        );
      const sameLocation =
        a.item.location.trim().toLowerCase() ===
          b.item.location.trim().toLowerCase() &&
        !["all areas", "venue-wide", "online", "virtual"].includes(
          a.item.location.trim().toLowerCase()
        );

      if (overlaps && sameRole) {
        const shiftEnd = b.start < a.end ? a.end + 15 : b.start;
        const dur = b.end - b.start;
        conflicts.push({
          id: `conflict-role-${a.item.id}-${b.item.id}`,
          type: "role_overlap",
          severity: "critical",
          itemAId: a.item.id,
          itemBId: b.item.id,
          itemATitle: a.item.activity,
          itemBTitle: b.item.activity,
          description: `Role "${a.item.assignedRole}" is double-booked between "${a.item.activity}" (${a.item.startTime}–${a.item.endTime}) and "${b.item.activity}" (${b.item.startTime}–${b.item.endTime}).`,
          suggestedFix: `Shift "${b.item.activity}" to ${minutesToHHMM(shiftEnd)}–${minutesToHHMM(shiftEnd + dur)} or reassign role.`,
          suggestedNewStartTime: minutesToHHMM(shiftEnd),
          suggestedNewEndTime: minutesToHHMM(shiftEnd + dur),
        });
      } else if (overlaps && sameLocation) {
        const shiftEnd = a.end + 15;
        const dur = b.end - b.start;
        conflicts.push({
          id: `conflict-loc-${a.item.id}-${b.item.id}`,
          type: "location_overlap",
          severity: "high",
          itemAId: a.item.id,
          itemBId: b.item.id,
          itemATitle: a.item.activity,
          itemBTitle: b.item.activity,
          description: `Location "${a.item.location}" has overlapping sessions: "${a.item.activity}" (${a.item.startTime}–${a.item.endTime}) and "${b.item.activity}" (${b.item.startTime}–${b.item.endTime}).`,
          suggestedFix: `Move "${b.item.activity}" to ${minutesToHHMM(shiftEnd)}–${minutesToHHMM(shiftEnd + dur)} for a 15-min transition buffer.`,
          suggestedNewStartTime: minutesToHHMM(shiftEnd),
          suggestedNewEndTime: minutesToHHMM(shiftEnd + dur),
        });
      } else if (!overlaps && sameLocation && b.start - a.end >= 0 && b.start - a.end < 10) {
        const shiftEnd = a.end + 15;
        const dur = b.end - b.start;
        conflicts.push({
          id: `conflict-buffer-${a.item.id}-${b.item.id}`,
          type: "tight_buffer",
          severity: "medium",
          itemAId: a.item.id,
          itemBId: b.item.id,
          itemATitle: a.item.activity,
          itemBTitle: b.item.activity,
          description: `Tight turnaround (<10 min) at "${a.item.location}" between "${a.item.activity}" (ends ${a.item.endTime}) and "${b.item.activity}" (starts ${b.item.startTime}).`,
          suggestedFix: `Add 15-min setup/reset buffer: shift "${b.item.activity}" to ${minutesToHHMM(shiftEnd)}.`,
          suggestedNewStartTime: minutesToHHMM(shiftEnd),
          suggestedNewEndTime: minutesToHHMM(shiftEnd + dur),
        });
      }
    }
  }

  return conflicts;
}

export function recalculateBudgetPercentages(
  categories: BudgetCategory[],
  totalBudgetMinor: number
): BudgetCategory[] {
  const denom = totalBudgetMinor > 0 ? totalBudgetMinor : 1;
  return categories.map((cat) => ({
    ...cat,
    allocatedMinor: Math.max(0, Math.round(cat.allocatedMinor)),
    estimatedActualMinor: Math.max(0, Math.round(cat.estimatedActualMinor)),
    percentage: Number(((cat.allocatedMinor / denom) * 100).toFixed(1)),
  }));
}

export function rebalanceBudgetCategories(
  categories: BudgetCategory[],
  totalBudgetMinor: number,
  options?: { preserveEmergencyReserve?: boolean }
): { updated: BudgetCategory[]; feasible: boolean; message: string } {
  const preserveReserve = options?.preserveEmergencyReserve ?? true;
  const currentTotal = categories.reduce((sum, c) => sum + c.allocatedMinor, 0);
  const delta = totalBudgetMinor - currentTotal;

  if (delta === 0) {
    return {
      updated: recalculateBudgetPercentages(categories, totalBudgetMinor),
      feasible: true,
      message: "Budget is already balanced to the exact total.",
    };
  }

  const isEmergency = (c: BudgetCategory) =>
    c.name.toLowerCase().includes("emergency") ||
    c.name.toLowerCase().includes("reserve") ||
    c.name.toLowerCase().includes("contingency");

  const adjustable = categories.filter(
    (c) => !c.locked && !(preserveReserve && isEmergency(c))
  );

  if (adjustable.length === 0) {
    return {
      updated: categories,
      feasible: false,
      message:
        "No unlocked non-reserve categories available to rebalance. Unlock a category or override reserve lock.",
    };
  }

  // Weight reductions toward flexible -> medium -> high -> essential when over budget
  const priorityWeight: Record<BudgetCategory["priority"], number> =
    delta < 0
      ? { flexible: 4, medium: 3, high: 2, essential: 1 }
      : { essential: 3, high: 2, medium: 2, flexible: 1 };

  const weightedSum = adjustable.reduce(
    (acc, c) => acc + Math.max(1, c.allocatedMinor) * priorityWeight[c.priority],
    0
  );

  const next = categories.map((c) => ({ ...c }));
  let remainingDelta = delta;

  const adjustableIds = new Set(adjustable.map((a) => a.id));
  const adjustableIndices = next
    .map((c, idx) => (adjustableIds.has(c.id) ? idx : -1))
    .filter((idx) => idx !== -1);

  adjustableIndices.forEach((idx, i) => {
    const cat = next[idx];
    if (i === adjustableIndices.length - 1) {
      const candidate = Math.max(0, cat.allocatedMinor + remainingDelta);
      remainingDelta -= candidate - cat.allocatedMinor;
      cat.allocatedMinor = candidate;
    } else {
      const share =
        (Math.max(1, cat.allocatedMinor) * priorityWeight[cat.priority]) /
        Math.max(1, weightedSum);
      const rawStep = Math.round(delta * share);
      const candidate = Math.max(0, cat.allocatedMinor + rawStep);
      const actualStep = candidate - cat.allocatedMinor;
      cat.allocatedMinor = candidate;
      remainingDelta -= actualStep;
    }
  });

  // If rounding or 0-clamping left residual delta, distribute across adjustable categories
  if (remainingDelta !== 0) {
    for (const idx of adjustableIndices) {
      if (remainingDelta === 0) break;
      const cat = next[idx];
      const candidate = Math.max(0, cat.allocatedMinor + remainingDelta);
      const applied = candidate - cat.allocatedMinor;
      cat.allocatedMinor = candidate;
      remainingDelta -= applied;
    }
  }

  const finalTotal = next.reduce((sum, c) => sum + c.allocatedMinor, 0);
  const feasible = finalTotal <= totalBudgetMinor;

  return {
    updated: recalculateBudgetPercentages(next, totalBudgetMinor),
    feasible,
    message: feasible
      ? "Unlocked categories rebalanced within total budget while preserving locked items and emergency reserve."
      : "Remaining unlocked budget could not absorb the full overrun; unlock additional categories.",
  };
}

export function runDeterministicChecks(
  plan: WorkhorseOutput,
  input: EventInput
): DeterministicValidationResult {
  const findings: string[] = [];
  let criticalFindingsCount = 0;

  const allocatedTotalMinor = plan.budgetBreakdown.reduce(
    (sum, cat) => sum + Math.round(cat.allocatedMinor),
    0
  );
  const budgetDifferenceMinor = input.totalBudgetMinor - allocatedTotalMinor;
  const overBudget = allocatedTotalMinor > input.totalBudgetMinor;

  if (overBudget) {
    criticalFindingsCount += 1;
    findings.push(
      `Budget overrun detected: allocated ${allocatedTotalMinor / 100} exceeds total budget ${input.totalBudgetMinor / 100}.`
    );
  } else if (Math.abs(budgetDifferenceMinor) > Math.max(100, input.totalBudgetMinor * 0.02)) {
    findings.push(
      `Unallocated budget buffer of ${budgetDifferenceMinor / 100} (${((budgetDifferenceMinor / Math.max(1, input.totalBudgetMinor)) * 100).toFixed(1)}%) remains.`
    );
  }

  const emergencyCats = plan.budgetBreakdown.filter(
    (c) =>
      c.name.toLowerCase().includes("emergency") ||
      c.name.toLowerCase().includes("reserve") ||
      c.name.toLowerCase().includes("contingency")
  );
  const emergencyMinor = emergencyCats.reduce((s, c) => s + c.allocatedMinor, 0);
  const emergencyReservePercentage =
    input.totalBudgetMinor > 0
      ? Number(((emergencyMinor / input.totalBudgetMinor) * 100).toFixed(1))
      : 0;

  if (emergencyReservePercentage < 5) {
    findings.push(
      `Emergency reserve is ${emergencyReservePercentage}% (recommended minimum: 5%).`
    );
  }

  const scheduleConflicts = detectScheduleConflicts(plan.eventDaySchedule);
  for (const c of scheduleConflicts) {
    if (c.severity === "critical") criticalFindingsCount += 1;
    findings.push(c.description);
  }

  // Check task dependencies
  const taskIds = new Set(plan.checklist.map((t) => t.id.toLowerCase()));
  const taskTitles = new Set(plan.checklist.map((t) => t.title.toLowerCase()));
  const missingDependencies: string[] = [];

  for (const task of plan.checklist) {
    for (const dep of task.dependencies) {
      const normalized = dep.trim().toLowerCase();
      if (normalized && !taskIds.has(normalized) && !taskTitles.has(normalized)) {
        missingDependencies.push(`${task.title} → missing "${dep}"`);
      }
    }
  }

  if (missingDependencies.length > 0) {
    findings.push(
      `${missingDependencies.length} checklist task dependency reference(s) do not match existing task IDs/titles.`
    );
  }

  if (plan.contingencyPlans.length < 2) {
    criticalFindingsCount += 1;
    findings.push("Fewer than 2 contingency plans defined.");
  }

  const passed =
    !overBudget &&
    scheduleConflicts.filter((c) => c.severity === "critical").length === 0 &&
    plan.contingencyPlans.length >= 2;

  return {
    passed,
    allocatedTotalMinor,
    budgetDifferenceMinor,
    overBudget,
    emergencyReservePercentage,
    scheduleConflicts,
    missingDependencies,
    findings,
    criticalFindingsCount,
  };
}
