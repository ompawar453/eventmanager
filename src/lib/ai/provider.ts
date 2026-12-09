import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

export class AIProviderError extends Error {
  code:
    | "MISSING_API_KEY"
    | "TIMEOUT"
    | "RATE_LIMIT"
    | "INVALID_RESPONSE"
    | "PROVIDER_ERROR";
  statusCode: number;

  constructor(
    message: string,
    code: AIProviderError["code"],
    statusCode = 500
  ) {
    super(message);
    this.name = "AIProviderError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function getAvailableProvider(): "gemini" | "openai" | null {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0) {
    return "gemini";
  }
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 0) {
    return "openai";
  }
  return null;
}

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function callWithTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  agentLabel: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new AIProviderError(
              `${agentLabel} timed out after ${Math.round(timeoutMs / 1000)}s. Please retry.`,
              "TIMEOUT",
              504
            )
          );
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function invokeRawLLM(params: {
  systemInstruction: string;
  userPrompt: string;
  agentLabel: string;
  temperature?: number;
  timeoutMs?: number;
}): Promise<string> {
  const provider = getAvailableProvider();
  if (!provider) {
    throw new AIProviderError(
      "No AI API key configured on the server. Add GEMINI_API_KEY (or OPENAI_API_KEY) to .env.local, or use Demo Mode (TechNova 2026) to explore without credentials.",
      "MISSING_API_KEY",
      503
    );
  }

  const timeoutMs = params.timeoutMs ?? 45_000;

  if (provider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY!.trim();
    const configuredModel =
      process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const fallbackModel = "gemini-3.5-flash-lite";
    const ai = new GoogleGenAI({ apiKey });

    const runGemini = async (modelName: string) =>
      callWithTimeout(
        ai.models.generateContent({
          model: modelName,
          contents: params.userPrompt,
          config: {
            systemInstruction: params.systemInstruction,
            responseMimeType: "application/json",
            temperature: params.temperature ?? 0.35,
          },
        }),
        timeoutMs,
        params.agentLabel
      );

    let response;
    try {
      response = await runGemini(configuredModel);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        configuredModel !== fallbackModel &&
        (msg.includes("404") || msg.includes("NOT_FOUND"))
      ) {
        response = await runGemini(fallbackModel);
      } else if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
        throw new AIProviderError(
          "Gemini API rate limit or quota reached. Please wait a moment and retry.",
          "RATE_LIMIT",
          429
        );
      } else if (msg.includes("API_KEY_INVALID") || msg.includes("401") || msg.includes("403")) {
        throw new AIProviderError(
          "Gemini API key was rejected by Google AI. Verify GEMINI_API_KEY in .env.local.",
          "PROVIDER_ERROR",
          401
        );
      } else {
        throw new AIProviderError(
          `${params.agentLabel} Gemini API error: ${msg.slice(0, 220)}`,
          "PROVIDER_ERROR",
          502
        );
      }
    }

    const text = response.text;
    if (!text) {
      throw new AIProviderError(
        `${params.agentLabel} returned an empty response.`,
        "INVALID_RESPONSE",
        502
      );
    }
    return text;
  }

  // OpenAI-compatible fallback
  const apiKey = process.env.OPENAI_API_KEY!.trim();
  const baseUrl = (
    process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1"
  ).replace(/\/$/, "");
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: params.temperature ?? 0.35,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: params.systemInstruction },
          { role: "user", content: params.userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (res.status === 429) {
      throw new AIProviderError(
        "AI provider rate limit reached. Please wait a moment and retry.",
        "RATE_LIMIT",
        429
      );
    }

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new AIProviderError(
        `${params.agentLabel} failed (${res.status}): ${errBody.slice(0, 180)}`,
        "PROVIDER_ERROR",
        502
      );
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new AIProviderError(
        `${params.agentLabel} returned an empty response.`,
        "INVALID_RESPONSE",
        502
      );
    }
    return content;
  } catch (err) {
    if (err instanceof AIProviderError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new AIProviderError(
        `${params.agentLabel} timed out after ${Math.round(timeoutMs / 1000)}s.`,
        "TIMEOUT",
        504
      );
    }
    throw new AIProviderError(
      `${params.agentLabel} network error: ${err instanceof Error ? err.message : "Unknown error"}`,
      "PROVIDER_ERROR",
      502
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function generateStructuredJSON<T>(params: {
  agentLabel: string;
  systemInstruction: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  temperature?: number;
  maxRetries?: number;
}): Promise<T> {
  const maxRetries = params.maxRetries ?? 1;
  let lastError: unknown;
  let extraHint = "";

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const rawText = await invokeRawLLM({
        agentLabel: params.agentLabel,
        systemInstruction: params.systemInstruction,
        userPrompt: extraHint
          ? `${params.userPrompt}\n\nIMPORTANT SCHEMA REPAIR NOTICE:\n${extraHint}`
          : params.userPrompt,
        temperature: params.temperature,
      });

      const jsonStr = extractJsonString(rawText);
      const parsed = JSON.parse(jsonStr);
      const validated = params.schema.safeParse(parsed);

      if (validated.success) {
        return validated.data;
      }

      lastError = validated.error;
      extraHint = `Your previous JSON failed schema validation: ${validated.error.issues
        .slice(0, 5)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}. Return strictly valid JSON matching all required fields.`;
    } catch (err) {
      if (
        err instanceof AIProviderError &&
        (err.code === "MISSING_API_KEY" || err.code === "RATE_LIMIT")
      ) {
        throw err;
      }
      lastError = err;
      if (err instanceof SyntaxError) {
        extraHint =
          "Your previous output was not valid JSON. Output ONLY a single valid JSON object with no markdown fences or commentary.";
      }
    }
  }

  if (lastError instanceof AIProviderError) {
    throw lastError;
  }

  throw new AIProviderError(
    `${params.agentLabel} produced malformed structured output after retry.`,
    "INVALID_RESPONSE",
    502
  );
}
