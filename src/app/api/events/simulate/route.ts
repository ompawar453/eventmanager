import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  AIProviderError,
  generateStructuredJSON,
  getAvailableProvider,
} from "@/lib/ai/provider";
import {
  buildDisasterSimulationPrompt,
  DISASTER_SIM_SYSTEM_INSTRUCTION,
} from "@/lib/ai/prompts";
import { disasterSimRawSchema } from "@/lib/schemas";
import { toMinorUnits } from "@/lib/currency";
import { recalculateBudgetPercentages } from "@/lib/validation";
import { calculateReadinessScore } from "@/lib/scoring";
import {
  DisasterScenario,
  DisasterSimulationResult,
  EventPlan,
} from "@/types/event";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`simulate:${clientIp}`, 30, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        code: "RATE_LIMIT",
        error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  if (!getAvailableProvider()) {
    return NextResponse.json(
      {
        code: "MISSING_API_KEY",
        error:
          "No AI API key configured on the server. Add GEMINI_API_KEY to .env.local for live AI disaster simulations, or try Demo Mode (TechNova 2026).",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      eventPlan?: EventPlan;
      scenario?: DisasterScenario;
    };

    if (!body.eventPlan || !body.scenario?.title) {
      return NextResponse.json(
        {
          code: "VALIDATION_ERROR",
          error: "Both eventPlan and scenario are required.",
        },
        { status: 400 }
      );
    }

    const { eventPlan, scenario } = body;

    const raw = await generateStructuredJSON({
      agentLabel: "Disaster Simulator",
      systemInstruction: DISASTER_SIM_SYSTEM_INSTRUCTION,
      userPrompt: buildDisasterSimulationPrompt({
        input: eventPlan.input,
        plan: eventPlan.currentPlan,
        scenario,
      }),
      schema: disasterSimRawSchema,
      temperature: 0.35,
    });

    const additionalCostMinor = toMinorUnits(raw.estimatedAdditionalCost);

    // Build simulated budget breakdown without mutating original eventPlan
    const adjMap = new Map(
      raw.budgetAdjustments.map((a) => [a.categoryName.toLowerCase(), a])
    );
    const revisedBudgetRaw = eventPlan.currentPlan.budgetBreakdown.map((cat) => {
      const match = adjMap.get(cat.name.toLowerCase());
      if (!match) return { ...cat };
      return {
        ...cat,
        allocatedMinor: toMinorUnits(match.newAllocatedAmount),
        explanation: `${cat.explanation} [Sim adjustment: ${match.explanation}]`,
      };
    });

    const simTotalBudgetMinor =
      eventPlan.input.totalBudgetMinor + additionalCostMinor;
    const revisedBudgetBreakdown = recalculateBudgetPercentages(
      revisedBudgetRaw,
      eventPlan.input.totalBudgetMinor
    );

    // Build simulated schedule
    const schedAdjMap = new Map(
      raw.scheduleAdjustments.map((s) => [s.scheduleId, s])
    );
    const revisedEventDaySchedule = eventPlan.currentPlan.eventDaySchedule.map(
      (item) => {
        const adj = schedAdjMap.get(item.id);
        if (!adj) return { ...item };
        return {
          ...item,
          startTime: adj.newStartTime,
          endTime: adj.newEndTime,
          activity: adj.updatedActivity || item.activity,
          notes: `${item.notes ? `${item.notes} · ` : ""}[Recovery: ${adj.notes}]`,
        };
      }
    );

    const batchSeed = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newEmergencyTasks = raw.newEmergencyTasks.map((t, idx) => ({
      ...t,
      id: `sim-task-${batchSeed}-${idx}`,
      completed: false,
    }));

    const simulatedWorkhorse = {
      ...eventPlan.currentPlan,
      budgetBreakdown: revisedBudgetBreakdown,
      eventDaySchedule: revisedEventDaySchedule,
      checklist: [...newEmergencyTasks, ...eventPlan.currentPlan.checklist],
    };

    const updatedReadiness = calculateReadinessScore({
      plan: simulatedWorkhorse,
      input: eventPlan.input,
      unresolvedIssues: eventPlan.agentMeta.finalAudit.issues,
      workflowStatus: eventPlan.agentMeta.workflowStatus,
    });

    const simulation: DisasterSimulationResult = {
      id: `sim-${Date.now()}`,
      scenario,
      createdAt: new Date().toISOString(),
      isDemo: false,
      riskSeverity: raw.riskSeverity,
      estimatedAdditionalCostMinor: additionalCostMinor,
      affectedTaskIds: raw.affectedTaskIds,
      affectedScheduleIds: raw.affectedScheduleIds,
      affectedSummary: raw.affectedSummary,
      scheduleImpact: raw.scheduleImpact,
      recoveryActionPlan: raw.recoveryActionPlan,
      alternativeArrangements: raw.alternativeArrangements,
      newEmergencyTasks,
      revisedBudgetBreakdown,
      revisedEventDaySchedule,
      originalReadinessScore: eventPlan.readinessScore.total,
      updatedReadinessScore: updatedReadiness.total,
      summaryComparison: {
        originalBudgetMinor: eventPlan.input.totalBudgetMinor,
        simulatedRequiredMinor: simTotalBudgetMinor,
        originalConflicts: 0,
        simulatedScheduleShifts: raw.scheduleAdjustments.length,
      },
    };

    return NextResponse.json({ simulation });
  } catch (err) {
    if (err instanceof AIProviderError) {
      return NextResponse.json(
        { code: err.code, error: err.message },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      {
        code: "SIMULATION_ERROR",
        error:
          err instanceof Error ? err.message : "Failed to run disaster simulation.",
      },
      { status: 500 }
    );
  }
}
