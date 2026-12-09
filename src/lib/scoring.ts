import {
  AuditIssue,
  EventInput,
  ReadinessScoreBreakdown,
  WorkflowStatus,
  WorkhorseOutput,
} from "@/types/event";
import { runDeterministicChecks } from "@/lib/validation";

export function isTaskOverdue(deadline: string, completed: boolean): boolean {
  if (completed) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return false;
  const todayStr = new Date().toISOString().slice(0, 10);
  return deadline < todayStr;
}

export function calculateReadinessScore(params: {
  plan: WorkhorseOutput;
  input: EventInput;
  unresolvedIssues?: AuditIssue[];
  workflowStatus?: WorkflowStatus;
}): ReadinessScoreBreakdown {
  const { plan, input, unresolvedIssues = [], workflowStatus = "Approved" } =
    params;
  const checks = runDeterministicChecks(plan, input);
  const improvements: string[] = [];

  // 1. Budget feasibility: 30 points
  let budgetScore = 30;
  if (checks.overBudget) {
    const overrunPct =
      (checks.allocatedTotalMinor - input.totalBudgetMinor) /
      Math.max(1, input.totalBudgetMinor);
    const penalty = Math.min(24, Math.ceil(overrunPct * 80) + 8);
    budgetScore -= penalty;
    improvements.push(
      "Rebalance budget categories so total allocation stays within your event budget."
    );
  }
  if (checks.emergencyReservePercentage < 5) {
    budgetScore -= checks.emergencyReservePercentage === 0 ? 8 : 4;
    improvements.push(
      "Allocate at least 5%–10% to Emergency Reserve for unexpected vendor or weather costs."
    );
  }
  if (plan.budgetBreakdown.length < 4) {
    budgetScore -= 4;
  }
  budgetScore = Math.max(0, Math.min(30, Math.round(budgetScore)));

  // 2. Schedule quality: 25 points
  let scheduleScore = 25;
  if (plan.preEventTimeline.length < 2) {
    scheduleScore -= 5;
    improvements.push("Add pre-event preparation milestones to your timeline.");
  }
  if (plan.eventDaySchedule.length < 3) {
    scheduleScore -= 6;
    improvements.push("Expand the event-day run-of-show with clear time blocks.");
  }
  const criticalConflicts = checks.scheduleConflicts.filter(
    (c) => c.severity === "critical" || c.severity === "high"
  ).length;
  const mediumConflicts = checks.scheduleConflicts.filter(
    (c) => c.severity === "medium"
  ).length;
  if (criticalConflicts > 0 || mediumConflicts > 0) {
    scheduleScore -= Math.min(18, criticalConflicts * 6 + mediumConflicts * 3);
    improvements.push(
      `Resolve ${checks.scheduleConflicts.length} scheduling conflict(s) or tight transition buffer(s).`
    );
  }
  scheduleScore = Math.max(0, Math.min(25, Math.round(scheduleScore)));

  // 3. Task completion: 25 points
  // Baseline 8 points for having a structured actionable checklist, +17 scaled by weighted completion, minus overdue penalty
  let taskScore = 8;
  const totalTasks = plan.checklist.length;
  if (totalTasks === 0) {
    taskScore = 0;
    improvements.push("Create checklist tasks to track pre-event execution.");
  } else {
    const weightMap = { critical: 4, high: 3, medium: 2, low: 1 } as const;
    const totalWeight = plan.checklist.reduce(
      (sum, t) => sum + weightMap[t.priority],
      0
    );
    const completedWeight = plan.checklist.reduce(
      (sum, t) => (t.completed ? sum + weightMap[t.priority] : sum),
      0
    );
    const ratio = totalWeight > 0 ? completedWeight / totalWeight : 0;
    taskScore += Math.round(ratio * 17);

    const overdueCount = plan.checklist.filter((t) =>
      isTaskOverdue(t.deadline, t.completed)
    ).length;
    if (overdueCount > 0) {
      taskScore -= Math.min(8, overdueCount * 2);
      improvements.push(
        `Complete or reschedule ${overdueCount} overdue checklist task(s).`
      );
    }
    if (ratio < 0.5) {
      improvements.push(
        "Mark high-priority and critical planning tasks complete as you lock vendors."
      );
    }
  }
  taskScore = Math.max(0, Math.min(25, Math.round(taskScore)));

  // 4. Risk preparedness: 20 points
  let riskScore = 20;
  if (plan.contingencyPlans.length === 0) {
    riskScore -= 12;
    improvements.push("Add contingency fallback plans for major failure scenarios.");
  } else if (plan.contingencyPlans.length < 2) {
    riskScore -= 5;
  }

  const activeIssues = unresolvedIssues.filter((i) => !i.resolved);
  const critIssues = activeIssues.filter((i) => i.severity === "critical").length;
  const highIssues = activeIssues.filter((i) => i.severity === "high").length;
  if (critIssues > 0 || highIssues > 0) {
    riskScore -= Math.min(12, critIssues * 5 + highIssues * 3);
    improvements.push(
      `Address ${critIssues + highIssues} unresolved critical/high audit issue(s) flagged by Devil's Advocate.`
    );
  }
  if (workflowStatus === "Needs Review") {
    riskScore -= 3;
  } else if (workflowStatus === "Failed") {
    riskScore -= 8;
  }
  riskScore = Math.max(0, Math.min(20, Math.round(riskScore)));

  const total = Math.max(
    0,
    Math.min(100, budgetScore + scheduleScore + taskScore + riskScore)
  );

  let label: ReadinessScoreBreakdown["label"] = "High Risk";
  if (total >= 90) label = "Excellent";
  else if (total >= 75) label = "On Track";
  else if (total >= 50) label = "Needs Attention";

  return {
    total,
    label,
    categories: {
      budget: {
        score: budgetScore,
        max: 30,
        detail: checks.overBudget
          ? "Over total budget"
          : `${checks.emergencyReservePercentage}% emergency reserve`,
      },
      schedule: {
        score: scheduleScore,
        max: 25,
        detail:
          checks.scheduleConflicts.length === 0
            ? "No schedule conflicts"
            : `${checks.scheduleConflicts.length} conflict(s) detected`,
      },
      tasks: {
        score: taskScore,
        max: 25,
        detail: `${plan.checklist.filter((t) => t.completed).length}/${totalTasks} tasks completed`,
      },
      risk: {
        score: riskScore,
        max: 20,
        detail: `${plan.contingencyPlans.length} contingencies · ${activeIssues.length} open audit issues`,
      },
    },
    improvements: improvements.slice(0, 4),
  };
}
