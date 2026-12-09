"use client";

import React, { useState } from "react";
import {
  Bot,
  CheckCircle2,
  Loader2,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { CopilotMessage, EventPlan } from "@/types/event";
import { formatCurrencyMinor } from "@/lib/currency";
import { Badge, Button, Card } from "@/components/ui/Primitives";

const SUGGESTED_PROMPTS = [
  "How can I reduce my budget by 10,000 while keeping quality?",
  "What happens if 50 additional guests arrive?",
  "Which critical tasks should I complete first?",
  "How can I improve my Event Readiness Score?",
];

function nextMsgId(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? `msg-${crypto.randomUUID()}`
    : `msg-${Math.random().toString(36).slice(2, 10)}`;
}

export function CopilotPanel({
  eventPlan,
  onApplyProposedChanges,
}: {
  eventPlan: EventPlan;
  onApplyProposedChanges: (
    changes: NonNullable<CopilotMessage["proposedChanges"]>
  ) => void;
}) {
  const [messages, setMessages] = useState<CopilotMessage[]>(
    eventPlan.copilotMessages || [
      {
        id: "welcome",
        role: "assistant",
        timestamp: new Date().toISOString(),
        content: `I'm grounded in your ${eventPlan.input.eventName || eventPlan.input.eventType} blueprint (${eventPlan.input.guestCount} guests, ${formatCurrencyMinor(eventPlan.input.totalBudgetMinor, eventPlan.input.currency)} budget, Readiness ${eventPlan.readinessScore.total}/100). Ask me for budget trims, guest-surge plans, or schedule optimizations. I will always ask for confirmation before modifying your plan.`,
      },
    ]
  );
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendQuestion = async (text: string) => {
    const q = text.trim();
    if (!q || loading) return;
    setError(null);

    const userMsg: CopilotMessage = {
      id: nextMsgId(),
      role: "user",
      content: q,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/events/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventPlan, question: q }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Copilot request failed.");
      } else {
        const assistantMsg: CopilotMessage = {
          id: nextMsgId(),
          role: "assistant",
          content: data.reply,
          proposedChanges: data.proposedChanges,
          applied: false,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch {
      setError("Network error contacting AI Event Copilot.");
    } finally {
      setLoading(false);
    }
  };

  const confirmChanges = (msgId: string) => {
    const target = messages.find((m) => m.id === msgId);
    if (!target?.proposedChanges || target.applied) return;
    onApplyProposedChanges(target.proposedChanges);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, applied: true } : m))
    );
  };

  return (
    <div className="space-y-4">
      <Card className="border-purple-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-5 w-5 text-purple-400" />
          <div>
            <h2 className="text-base font-semibold text-white">
              Contextual AI Event Copilot
            </h2>
            <p className="text-xs text-slate-400">
              Reads your active budget, checklist, and schedule. Never modifies
              data without your confirmation.
            </p>
          </div>
        </div>
        <Badge variant="purple">Readiness: {eventPlan.readinessScore.total}/100</Badge>
      </Card>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => sendQuestion(p)}
            className="text-xs rounded-full border border-white/10 bg-[#111827] hover:border-purple-500/40 px-3 py-1.5 text-slate-300 hover:text-white cursor-pointer transition-colors"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Chat Transcript */}
      <Card className="space-y-4 min-h-[340px] max-h-[520px] overflow-y-auto">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex gap-3 ${
              m.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {m.role === "assistant" && (
              <div className="h-8 w-8 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center shrink-0">
                <Bot className="h-4 w-4 text-purple-300" />
              </div>
            )}
            <div
              className={`max-w-2xl rounded-2xl p-3.5 text-xs leading-relaxed space-y-3 ${
                m.role === "user"
                  ? "bg-purple-600/25 border border-purple-500/35 text-slate-100"
                  : "bg-[#080B14] border border-white/10 text-slate-200"
              }`}
            >
              <p className="whitespace-pre-line">{m.content}</p>

              {m.proposedChanges && (
                <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-cyan-200">
                      Proposed Plan Edits
                    </span>
                    {m.applied ? (
                      <Badge variant="green">
                        <CheckCircle2 className="h-3 w-3" />
                        Applied
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="cyan"
                        onClick={() => confirmChanges(m.id)}
                      >
                        Confirm &amp; Apply
                      </Button>
                    )}
                  </div>
                  <p className="text-slate-300">{m.proposedChanges.summary}</p>
                </div>
              )}
            </div>
            {m.role === "user" && (
              <div className="h-8 w-8 rounded-lg bg-slate-800 border border-white/10 flex items-center justify-center shrink-0">
                <User className="h-4 w-4 text-slate-300" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-purple-400" />
            Analyzing your event context...
          </div>
        )}
      </Card>

      {error && (
        <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl p-3">
          {error}
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Copilot about budgets, guests, timelines, or risks..."
          className="flex-1 h-11 rounded-xl bg-[#111827] border border-white/15 px-4 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
        />
        <Button type="submit" size="md" disabled={loading || !input.trim()}>
          <Send className="h-4 w-4" />
          Ask
        </Button>
      </form>
    </div>
  );
}
