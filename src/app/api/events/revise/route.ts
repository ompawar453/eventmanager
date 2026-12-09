import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  AIProviderError,
  generateStructuredJSON,
  getAvailableProvider,
} from "@/lib/ai/provider";
import {
  buildDevilsAdvocatePrompt,
  buildWorkhorseRevisionPrompt,
  DEVILS_ADVOCATE_SYSTEM_INSTRUCTION,
  WORKHORSE_SYSTEM_INSTRUCTION,
} from "@/lib/ai/prompts";
import {
  devilsAdvocateOutputSchema,
  workhorseRawOutputSchema,
} from "@/lib/schemas";
import { normalizeWorkhorseOutput } from "@/lib/ai/orchestrator";
import { runDeterministicChecks } from "@/lib/validation";
import { calculateReadinessScore } from "@/lib/scoring";
import { EventPlan } from "@/types/event";

export const dynamic = "force-dynamic";
export const maxDuration = 90;

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`revise:${clientIp}`, 20, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        code: "RATE_LIMIT",
        error: `Too many requests. Retry in ${rl.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  if (!getAvailableProvider()) {
    return NextResponse.json(
      {
        code: "MISSING_API_KEY",
        error:
          "No AI API key configured on the server. Add GEMINI_API_KEY to .env.local to run live AI re-audits.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as { eventPlan?: EventPlan; autoFix?: boolean };
    const eventPlan = body?.eventPlan;
    if (!eventPlan?.input || !eventPlan?.currentPlan || !eventPlan?.agentMeta) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", error: "Missing eventPlan payload." },
        { status: 400 }
      );
    }

    const detChecks = runDeterministicChecks(
      eventPlan.currentPlan,
      eventPlan.input
    );
    const nextCycle = eventPlan.agentMeta.revisionCount + 1;

    const audit = await generateStructuredJSON({
      agentLabel: "Devil's Advocate (Manual Re-Audit)",
      systemInstruction: DEVILS_ADVOCATE_SYSTEM_INSTRUCTION,
      userPrompt: buildDevilsAdvocatePrompt({
        input: eventPlan.input,
        mastermind: eventPlan.agentMeta.mastermind,
        plan: eventPlan.currentPlan,
        deterministicChecks: detChecks,
        previousAudit: eventPlan.agentMeta.finalAudit,
        cycle: nextCycle,
      }),
      schema: devilsAdvocateOutputSchema,
      temperature: 0.25,
    });

    let updatedPlan = eventPlan.currentPlan;
    let finalAudit = audit;
    let finalChecks = detChecks;

    if (body.autoFix && (!audit.approved || !detChecks.passed)) {
      const revisedRaw = await generateStructuredJSON({
        agentLabel: "Workhorse (Targeted Revision)",
        systemInstruction: WORKHORSE_SYSTEM_INSTRUCTION,
        userPrompt: buildWorkhorseRevisionPrompt({
          input: eventPlan.input,
          mastermind: eventPlan.agentMeta.mastermind,
          currentPlan: eventPlan.currentPlan,
          audit,
          deterministicChecks: detChecks,
          revisionCycle: nextCycle,
        }),
        schema: workhorseRawOutputSchema,
        temperature: 0.25,
      });

      updatedPlan = normalizeWorkhorseOutput(
        revisedRaw,
        eventPlan.input.totalBudgetMinor
      );
      finalChecks = runDeterministicChecks(updatedPlan, eventPlan.input);
      finalAudit = await generateStructuredJSON({
        agentLabel: "Devil's Advocate (Post-Fix Audit)",
        systemInstruction: DEVILS_ADVOCATE_SYSTEM_INSTRUCTION,
        userPrompt: buildDevilsAdvocatePrompt({
          input: eventPlan.input,
          mastermind: eventPlan.agentMeta.mastermind,
          plan: updatedPlan,
          deterministicChecks: finalChecks,
          previousAudit: audit,
          cycle: nextCycle,
        }),
        schema: devilsAdvocateOutputSchema,
        temperature: 0.2,
      });
    }

    const highOrCrit =
      finalAudit.issues.filter(
        (i) => !i.resolved && (i.severity === "critical" || i.severity === "high")
      ).length + finalChecks.criticalFindingsCount;
    const approved = finalAudit.approved && highOrCrit === 0 && finalChecks.passed;
    const workflowStatus = approved ? "Approved" : "Needs Review";

    const updatedEventPlan: EventPlan = {
      ...eventPlan,
      updatedAt: new Date().toISOString(),
      currentPlan: updatedPlan,
      agentMeta: {
        ...eventPlan.agentMeta,
        finalAudit: { ...finalAudit, approved },
        revisionCount: nextCycle,
        workflowStatus,
        auditHistory: [
          ...eventPlan.agentMeta.auditHistory,
          {
            cycle: nextCycle,
            timestamp: new Date().toISOString(),
            qualityScoreBefore: eventPlan.agentMeta.finalAudit.qualityScore,
            qualityScoreAfter: finalAudit.qualityScore,
            issuesIdentified: finalAudit.issues,
            issuesResolvedCount: finalAudit.issues.filter((i) => i.resolved)
              .length,
            revisionNotes: updatedPlan.revisionSummary,
            deterministicChecksPassed: finalChecks.passed,
            deterministicFindings: finalChecks.findings,
          },
        ],
        activities: [
          ...eventPlan.agentMeta.activities,
          {
            id: `act-${Date.now()}`,
            timestamp: new Date().toISOString(),
            agent: "devils_advocate",
            status: approved ? "completed" : "warning",
            action: `Manual re-audit #${nextCycle}: ${workflowStatus} (${finalAudit.qualityScore}/100)`,
            detail: finalAudit.auditSummary,
            issuesDetected: finalAudit.issues.filter((i) => !i.resolved).length,
            revisionCycle: nextCycle,
          },
        ],
      },
      readinessScore: calculateReadinessScore({
        plan: updatedPlan,
        input: eventPlan.input,
        unresolvedIssues: finalAudit.issues,
        workflowStatus,
      }),
    };

    return NextResponse.json({ eventPlan: updatedEventPlan });
  } catch (err) {
    if (err instanceof AIProviderError) {
      return NextResponse.json(
        { code: err.code, error: err.message },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      {
        code: "REVISION_ERROR",
        error: err instanceof Error ? err.message : "Failed to re-audit plan.",
      },
      { status: 500 }
    );
  }
}
