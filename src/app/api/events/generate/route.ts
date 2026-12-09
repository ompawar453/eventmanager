import { NextRequest, NextResponse } from "next/server";
import { eventInputSchema } from "@/lib/schemas";
import { toMinorUnits } from "@/lib/currency";
import { checkRateLimit } from "@/lib/rateLimit";
import { AIProviderError, getAvailableProvider } from "@/lib/ai/provider";
import { runMultiAgentPipeline } from "@/lib/ai/orchestrator";
import { EventInput } from "@/types/event";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`generate:${clientIp}`, 20, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        code: "RATE_LIMIT",
        error: `Too many generation requests. Please retry in ${rl.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { code: "INVALID_JSON", error: "Malformed JSON request body." },
      { status: 400 }
    );
  }

  const parsed = eventInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        error: parsed.error.issues[0]?.message || "Invalid event parameters.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  if (!getAvailableProvider()) {
    return NextResponse.json(
      {
        code: "MISSING_API_KEY",
        error:
          "No AI API key configured on the server. Add GEMINI_API_KEY (or OPENAI_API_KEY) to .env.local, or click 'Try Live Demo' to explore TechNova 2026 without credentials.",
      },
      { status: 503 }
    );
  }

  const eventInput: EventInput = {
    ...parsed.data,
    totalBudgetMinor: toMinorUnits(parsed.data.totalBudget),
    startTime: parsed.data.startTime || "09:00",
    durationHours: parsed.data.durationHours || 6,
  };

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: unknown) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
        );
      };

      try {
        await runMultiAgentPipeline(eventInput, (evt) => {
          send(evt);
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unexpected error during multi-agent orchestration.";
        const code =
          err instanceof AIProviderError ? err.code : "ORCHESTRATION_FAILED";
        send({ type: "error", code, message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
