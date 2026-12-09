import {
  AgentActivity,
  AgentResult,
  DevilsAdvocateOutput,
  EventInput,
  EventPlan,
  MastermindOutput,
  RevisionHistory,
  WorkflowStatus,
  WorkhorseOutput,
} from "@/types/event";
import { toMinorUnits } from "@/lib/currency";
import {
  devilsAdvocateOutputSchema,
  mastermindOutputSchema,
  workhorseRawOutputSchema,
} from "@/lib/schemas";
import {
  buildDevilsAdvocatePrompt,
  buildMastermindPrompt,
  buildWorkhorseInitialPrompt,
  buildWorkhorseRevisionPrompt,
  DEVILS_ADVOCATE_SYSTEM_INSTRUCTION,
  MASTERMIND_SYSTEM_INSTRUCTION,
  WORKHORSE_SYSTEM_INSTRUCTION,
} from "@/lib/ai/prompts";
import { generateStructuredJSON } from "@/lib/ai/provider";
import {
  recalculateBudgetPercentages,
  runDeterministicChecks,
} from "@/lib/validation";
import { calculateReadinessScore } from "@/lib/scoring";
import { z } from "zod";

type RawWorkhorse = z.infer<typeof workhorseRawOutputSchema>;

function dedupeIds<T extends { id: string }>(items: T[], prefix: string): T[] {
  const seen = new Set<string>();
  return items.map((item, idx) => {
    let id = item.id || `${prefix}-${idx + 1}`;
    if (seen.has(id)) {
      let n = 2;
      while (seen.has(`${id}-${n}`)) n += 1;
      id = `${id}-${n}`;
    }
    seen.add(id);
    return id === item.id ? item : { ...item, id };
  });
}

export function normalizeWorkhorseOutput(
  raw: RawWorkhorse,
  totalBudgetMinor: number
): WorkhorseOutput {
  const budgetBreakdown = recalculateBudgetPercentages(
    dedupeIds(
      raw.budgetBreakdown.map((b, idx) => ({
        id: b.id || `bud-${idx + 1}`,
        name: b.name,
        allocatedMinor: toMinorUnits(b.allocatedAmount),
        percentage: b.percentage,
        estimatedActualMinor: toMinorUnits(b.estimatedActualAmount),
        priority: b.priority,
        explanation: b.explanation,
        locked: false,
      })),
      "bud"
    ),
    totalBudgetMinor
  );

  return {
    preEventTimeline: dedupeIds(
      raw.preEventTimeline.map((s, idx) => ({
        ...s,
        id: s.id || `pre-${idx + 1}`,
        phase: "pre_event" as const,
        status: "pending" as const,
      })),
      "pre"
    ),
    eventDaySchedule: dedupeIds(
      raw.eventDaySchedule.map((s, idx) => ({
        ...s,
        id: s.id || `day-${idx + 1}`,
        phase: "event_day" as const,
        status: "pending" as const,
      })),
      "day"
    ),
    budgetBreakdown,
    checklist: dedupeIds(
      raw.checklist.map((t, idx) => ({
        ...t,
        id: t.id || `chk-${idx + 1}`,
        completed: false,
      })),
      "chk"
    ),
    resourceRequirements: dedupeIds(
      raw.resourceRequirements.map((r, idx) => ({
        ...r,
        id: r.id || `res-${idx + 1}`,
      })),
      "res"
    ),
    contingencyPlans: dedupeIds(
      raw.contingencyPlans.map((c, idx) => ({
        id: c.id || `con-${idx + 1}`,
        trigger: c.trigger,
        severity: c.severity,
        immediateAction: c.immediateAction,
        fallbackPlan: c.fallbackPlan,
        ownerRole: c.ownerRole,
        estimatedBufferMinor: toMinorUnits(c.estimatedBufferAmount),
      })),
      "con"
    ),
    assumptions: raw.assumptions,
    revisionSummary: raw.revisionSummary,
  };
}

export type OrchestratorEvent =
  | { type: "activity"; activity: AgentActivity }
  | { type: "complete"; eventPlan: EventPlan }
  | { type: "error"; code: string; message: string };

const MAX_REVISIONS = 2;

export async function runMultiAgentPipeline(
  input: EventInput,
  onEvent?: (event: OrchestratorEvent) => void
): Promise<EventPlan> {
  const activities: AgentActivity[] = [];

  const emitActivity = (
    partial: Omit<AgentActivity, "id" | "timestamp">
  ): AgentActivity => {
    const entry: AgentActivity = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      ...partial,
    };
    activities.push(entry);
    onEvent?.({ type: "activity", activity: entry });
    return entry;
  };

  // STEP 1: MASTERMIND
  emitActivity({
    agent: "mastermind",
    status: "working",
    action: "Analyzing event requirements & constraints",
    detail: `Decomposing ${input.eventType} for ${input.guestCount} guests into strategic tasks and budget targets.`,
  });

  const mastermind: MastermindOutput = await generateStructuredJSON({
    agentLabel: "Mastermind",
    systemInstruction: MASTERMIND_SYSTEM_INSTRUCTION,
    userPrompt: buildMastermindPrompt(input),
    schema: mastermindOutputSchema,
    temperature: 0.35,
  });

  emitActivity({
    agent: "mastermind",
    status: "completed",
    action: `Assigned ${mastermind.taskAssignments.length} strategic tasks`,
    detail: `Defined ${mastermind.budgetCategories.length} budget categories and ${mastermind.milestones.length} planning milestones.`,
  });

  // STEP 2: WORKHORSE (INITIAL EXECUTION)
  emitActivity({
    agent: "workhorse",
    status: "working",
    action: "Generating schedule, budget & checklist",
    detail: "Translating Mastermind assignments into timelines, minor-unit budgets, resources, and contingencies.",
    revisionCycle: 0,
  });

  const initialWorkhorseRaw = await generateStructuredJSON({
    agentLabel: "Workhorse (Initial)",
    systemInstruction: WORKHORSE_SYSTEM_INSTRUCTION,
    userPrompt: buildWorkhorseInitialPrompt(input, mastermind),
    schema: workhorseRawOutputSchema,
    temperature: 0.3,
  });

  const initialWorkhorse = normalizeWorkhorseOutput(
    initialWorkhorseRaw,
    input.totalBudgetMinor
  );
  const initialDetChecks = runDeterministicChecks(initialWorkhorse, input);

  emitActivity({
    agent: "workhorse",
    status: "completed",
    action: "Generated initial execution plan",
    detail: `Built ${initialWorkhorse.eventDaySchedule.length} event-day sessions, ${initialWorkhorse.budgetBreakdown.length} budget categories, and ${initialWorkhorse.checklist.length} checklist items.`,
    revisionCycle: 0,
  });

  // STEP 3: DEVIL'S ADVOCATE (INITIAL AUDIT)
  emitActivity({
    agent: "devils_advocate",
    status: "working",
    action: "Auditing initial plan for risks & conflicts",
    detail: "Checking budget math, per-guest realism, schedule overlaps, transition buffers, and safety gaps.",
    revisionCycle: 0,
  });

  const initialAudit: DevilsAdvocateOutput = await generateStructuredJSON({
    agentLabel: "Devil's Advocate (Audit #0)",
    systemInstruction: DEVILS_ADVOCATE_SYSTEM_INSTRUCTION,
    userPrompt: buildDevilsAdvocatePrompt({
      input,
      mastermind,
      plan: initialWorkhorse,
      deterministicChecks: initialDetChecks,
      cycle: 0,
    }),
    schema: devilsAdvocateOutputSchema,
    temperature: 0.25,
  });

  // Force deterministic truth on approval
  const initialCriticalIssues =
    initialAudit.issues.filter(
      (i) => !i.resolved && (i.severity === "critical" || i.severity === "high")
    ).length + initialDetChecks.criticalFindingsCount;

  const initialApproved =
    initialAudit.approved && initialCriticalIssues === 0 && initialDetChecks.passed;

  const auditHistory: RevisionHistory[] = [
    {
      cycle: 0,
      timestamp: new Date().toISOString(),
      qualityScoreBefore: initialAudit.qualityScore,
      qualityScoreAfter: initialAudit.qualityScore,
      issuesIdentified: initialAudit.issues,
      issuesResolvedCount: initialAudit.issues.filter((i) => i.resolved).length,
      revisionNotes: initialAudit.auditSummary,
      deterministicChecksPassed: initialDetChecks.passed,
      deterministicFindings: initialDetChecks.findings,
    },
  ];

  emitActivity({
    agent: "devils_advocate",
    status: initialApproved ? "completed" : "warning",
    action: initialApproved
      ? `Approved initial plan (Score ${initialAudit.qualityScore}/100)`
      : `Flagged ${initialAudit.issues.length} issue(s) — requesting revision`,
    detail: initialAudit.auditSummary,
    issuesDetected: initialAudit.issues.length,
    revisionCycle: 0,
  });

  // STEP 4: BOUNDED REVISION LOOP (MAX 2 CYCLES)
  let currentPlan = initialWorkhorse;
  let currentAudit = { ...initialAudit, approved: initialApproved };
  let currentChecks = initialDetChecks;
  let revisionCount = 0;

  while (!currentAudit.approved && revisionCount < MAX_REVISIONS) {
    revisionCount += 1;

    emitActivity({
      agent: "workhorse",
      status: "revising",
      action: `Revising plan (Cycle ${revisionCount}/${MAX_REVISIONS})`,
      detail: `Addressing ${currentAudit.issues.filter((i) => !i.resolved).length} audit issue(s) and ${currentChecks.findings.length} deterministic check(s).`,
      revisionCycle: revisionCount,
    });

    const revisedRaw = await generateStructuredJSON({
      agentLabel: `Workhorse (Revision #${revisionCount})`,
      systemInstruction: WORKHORSE_SYSTEM_INSTRUCTION,
      userPrompt: buildWorkhorseRevisionPrompt({
        input,
        mastermind,
        currentPlan,
        audit: currentAudit,
        deterministicChecks: currentChecks,
        revisionCycle: revisionCount,
      }),
      schema: workhorseRawOutputSchema,
      temperature: 0.25,
    });

    currentPlan = normalizeWorkhorseOutput(revisedRaw, input.totalBudgetMinor);
    currentChecks = runDeterministicChecks(currentPlan, input);

    emitActivity({
      agent: "workhorse",
      status: "completed",
      action: `Submitted revised plan #${revisionCount}`,
      detail: currentPlan.revisionSummary,
      revisionCycle: revisionCount,
    });

    emitActivity({
      agent: "devils_advocate",
      status: "working",
      action: `Re-auditing revised plan (Pass #${revisionCount})`,
      detail: "Verifying resolved issues, budget arithmetic, and schedule buffer compliance.",
      revisionCycle: revisionCount,
    });

    const prevScore = currentAudit.qualityScore;
    const nextAudit = await generateStructuredJSON({
      agentLabel: `Devil's Advocate (Audit #${revisionCount})`,
      systemInstruction: DEVILS_ADVOCATE_SYSTEM_INSTRUCTION,
      userPrompt: buildDevilsAdvocatePrompt({
        input,
        mastermind,
        plan: currentPlan,
        deterministicChecks: currentChecks,
        previousAudit: currentAudit,
        cycle: revisionCount,
      }),
      schema: devilsAdvocateOutputSchema,
      temperature: 0.2,
    });

    const remainingHighOrCrit =
      nextAudit.issues.filter(
        (i) => !i.resolved && (i.severity === "critical" || i.severity === "high")
      ).length + currentChecks.criticalFindingsCount;

    const cycleApproved =
      nextAudit.approved && remainingHighOrCrit === 0 && currentChecks.passed;

    currentAudit = { ...nextAudit, approved: cycleApproved };

    auditHistory.push({
      cycle: revisionCount,
      timestamp: new Date().toISOString(),
      qualityScoreBefore: prevScore,
      qualityScoreAfter: currentAudit.qualityScore,
      issuesIdentified: currentAudit.issues,
      issuesResolvedCount: currentAudit.issues.filter((i) => i.resolved).length,
      revisionNotes: currentPlan.revisionSummary,
      deterministicChecksPassed: currentChecks.passed,
      deterministicFindings: currentChecks.findings,
    });

    emitActivity({
      agent: "devils_advocate",
      status: cycleApproved ? "completed" : "warning",
      action: cycleApproved
        ? `Approved revised plan (Score ${currentAudit.qualityScore}/100)`
        : `Audit #${revisionCount} complete (${currentAudit.qualityScore}/100)`,
      detail: currentAudit.auditSummary,
      issuesDetected: currentAudit.issues.filter((i) => !i.resolved).length,
      revisionCycle: revisionCount,
    });
  }

  // STEP 5: FINAL DETERMINISTIC STATUS
  const workflowStatus: WorkflowStatus =
    currentAudit.approved && currentChecks.passed ? "Approved" : "Needs Review";

  emitActivity({
    agent: "system",
    status: workflowStatus === "Approved" ? "completed" : "warning",
    action: `Final status: ${workflowStatus}`,
    detail:
      workflowStatus === "Approved"
        ? `All critical checks passed after ${revisionCount} revision cycle(s).`
        : `Revision limit (${MAX_REVISIONS}) reached with remaining advisories. Marked as Needs Review for organizer verification.`,
    revisionCycle: revisionCount,
  });

  const readinessScore = calculateReadinessScore({
    plan: currentPlan,
    input,
    unresolvedIssues: currentAudit.issues,
    workflowStatus,
  });

  const nowIso = new Date().toISOString();
  const agentResult: AgentResult = {
    mastermind,
    initialWorkhorse,
    finalWorkhorse: currentPlan,
    initialAudit,
    finalAudit: currentAudit,
    auditHistory,
    activities,
    workflowStatus,
    revisionCount,
    deterministicChecks: currentChecks,
  };

  const eventPlan: EventPlan = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: nowIso,
    updatedAt: nowIso,
    isDemo: false,
    input,
    currentPlan: agentResult.finalWorkhorse,
    initialPlanSnapshot: agentResult.initialWorkhorse,
    agentMeta: {
      mastermind: agentResult.mastermind,
      initialAudit: agentResult.initialAudit,
      finalAudit: agentResult.finalAudit,
      auditHistory: agentResult.auditHistory,
      activities: agentResult.activities,
      workflowStatus: agentResult.workflowStatus,
      revisionCount: agentResult.revisionCount,
    },
    readinessScore,
  };

  onEvent?.({ type: "complete", eventPlan });
  return eventPlan;
}
