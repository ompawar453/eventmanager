import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  AIProviderError,
  generateStructuredJSON,
  getAvailableProvider,
} from "@/lib/ai/provider";
import { toMinorUnits } from "@/lib/currency";
import { EventPlan } from "@/types/event";

export const dynamic = "force-dynamic";
export const maxDuration = 45;

const budgetSuggestionSchema = z.object({
  rationale: z.string(),
  adjustments: z.array(
    z.object({
      categoryId: z.string(),
      categoryName: z.string(),
      suggestedAllocatedAmount: z.number().nonnegative(),
      reason: z.string(),
    })
  ),
});

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`budget:${clientIp}`, 30, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMIT", error: "Rate limit exceeded." },
      { status: 429 }
    );
  }

  if (!getAvailableProvider()) {
    return NextResponse.json(
      {
        code: "MISSING_API_KEY",
        error:
          "No AI API key configured. You can still use the instant deterministic Smart Rebalancer without an API key.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      eventPlan?: EventPlan;
      goal?: string;
    };
    const eventPlan = body?.eventPlan;
    if (!eventPlan) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", error: "Missing eventPlan." },
        { status: 400 }
      );
    }

    const categoriesPayload = eventPlan.currentPlan.budgetBreakdown.map((c) => ({
      categoryId: c.id,
      categoryName: c.name,
      currentAmount: c.allocatedMinor / 100,
      priority: c.priority,
      locked: Boolean(c.locked),
    }));

    const result = await generateStructuredJSON({
      agentLabel: "Smart Budget Advisor",
      systemInstruction:
        "You are EventVerse AI's financial optimizer. Suggest budget category adjustments that respect totalBudget, never modify locked categories, and preserve Emergency Reserve >= 5% unless explicitly requested. Output ONLY valid JSON.",
      userPrompt: `Total Budget: ${eventPlan.input.totalBudget} ${eventPlan.input.currency}
Guests: ${eventPlan.input.guestCount}
Event Type: ${eventPlan.input.eventType}
User Goal: ${(body.goal || "Balance within total budget while protecting essential categories").slice(0, 300)}

Categories:
${JSON.stringify(categoriesPayload, null, 2)}

Return JSON:
{
  "rationale": "string",
  "adjustments": [
    {
      "categoryId": "string",
      "categoryName": "string",
      "suggestedAllocatedAmount": number,
      "reason": "string"
    }
  ]
}`,
      schema: budgetSuggestionSchema,
      temperature: 0.25,
    });

    return NextResponse.json({
      rationale: result.rationale,
      adjustments: result.adjustments.map((a) => ({
        ...a,
        suggestedAllocatedMinor: toMinorUnits(a.suggestedAllocatedAmount),
      })),
    });
  } catch (err) {
    if (err instanceof AIProviderError) {
      return NextResponse.json(
        { code: err.code, error: err.message },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { code: "BUDGET_SUGGEST_ERROR", error: "Failed to generate budget suggestion." },
      { status: 500 }
    );
  }
}
