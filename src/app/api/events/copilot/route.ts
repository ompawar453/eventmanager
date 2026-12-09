import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  AIProviderError,
  generateStructuredJSON,
  getAvailableProvider,
} from "@/lib/ai/provider";
import {
  buildCopilotPrompt,
  COPILOT_SYSTEM_INSTRUCTION,
} from "@/lib/ai/prompts";
import { copilotRawSchema } from "@/lib/schemas";
import { toMinorUnits } from "@/lib/currency";
import { EventPlan } from "@/types/event";

export const dynamic = "force-dynamic";
export const maxDuration = 45;

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`copilot:${clientIp}`, 40, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMIT", error: "Rate limit reached. Please retry shortly." },
      { status: 429 }
    );
  }

  if (!getAvailableProvider()) {
    return NextResponse.json(
      {
        code: "MISSING_API_KEY",
        error:
          "No AI API key configured on the server. Add GEMINI_API_KEY to .env.local to chat with the live Event Copilot.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      eventPlan?: EventPlan;
      question?: string;
    };

    if (!body.eventPlan || !body.question?.trim()) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", error: "eventPlan and question are required." },
        { status: 400 }
      );
    }

    const raw = await generateStructuredJSON({
      agentLabel: "Event Copilot",
      systemInstruction: COPILOT_SYSTEM_INSTRUCTION,
      userPrompt: buildCopilotPrompt({
        input: body.eventPlan.input,
        plan: body.eventPlan.currentPlan,
        question: body.question.trim(),
        readinessScore: body.eventPlan.readinessScore.total,
      }),
      schema: copilotRawSchema,
      temperature: 0.35,
    });

    const proposedChanges = raw.proposedChanges
      ? {
          summary: raw.proposedChanges.summary,
          budgetAdjustments: raw.proposedChanges.budgetAdjustments?.map((b) => ({
            categoryName: b.categoryName,
            deltaMinor: toMinorUnits(b.deltaAmount),
            reason: b.reason,
          })),
          newTasks: raw.proposedChanges.newTasks,
        }
      : undefined;

    return NextResponse.json({
      reply: raw.reply,
      proposedChanges,
    });
  } catch (err) {
    if (err instanceof AIProviderError) {
      return NextResponse.json(
        { code: err.code, error: err.message },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { code: "COPILOT_ERROR", error: "Copilot request failed." },
      { status: 500 }
    );
  }
}
