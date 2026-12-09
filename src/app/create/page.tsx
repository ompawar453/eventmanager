"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  IndianRupee,
  Play,
  RotateCcw,
  Sparkles,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { WarRoomView } from "@/components/war-room/WarRoomView";
import {
  AgentActivity,
  CurrencyCode,
  EVENT_TYPES,
  EventPlan,
  EventType,
  SUPPORTED_CURRENCIES,
} from "@/types/event";
import { formatCurrencyMajor } from "@/lib/currency";
import { eventInputSchema } from "@/lib/schemas";
import { createDemoEventPlan } from "@/lib/demoData";
import { upsertEventPlan } from "@/lib/storage";

function getDefaultDate(daysAhead = 21): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

export default function CreateEventPage() {
  const router = useRouter();

  const [eventType, setEventType] = useState<EventType>("Corporate event");
  const [eventDate, setEventDate] = useState<string>(() => getDefaultDate(21));
  const [totalBudget, setTotalBudget] = useState<string>("250000");
  const [guestCount, setGuestCount] = useState<string>("150");
  const [currency, setCurrency] = useState<CurrencyCode>("INR");

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [eventName, setEventName] = useState("");
  const [location, setLocation] = useState("");
  const [venueType, setVenueType] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [durationHours, setDurationHours] = useState("6");
  const [foodPreferences, setFoodPreferences] = useState("");
  const [theme, setTheme] = useState("");
  const [specialRequirements, setSpecialRequirements] = useState("");
  const [priorityPreferences, setPriorityPreferences] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [activities, setActivities] = useState<AgentActivity[]>([]);
  const [generatedPlan, setGeneratedPlan] = useState<EventPlan | null>(null);
  const [apiError, setApiError] = useState<{
    code: string;
    message: string;
  } | null>(null);

  const budgetNumber = Number(totalBudget);
  const guestNumber = Number(guestCount);

  const perGuestPreview = useMemo(() => {
    if (
      !Number.isFinite(budgetNumber) ||
      !Number.isFinite(guestNumber) ||
      budgetNumber <= 0 ||
      guestNumber <= 0
    ) {
      return "—";
    }
    return formatCurrencyMajor(budgetNumber / guestNumber, currency);
  }, [budgetNumber, guestNumber, currency]);

  const applyQuickPreset = (preset: "hackathon" | "wedding" | "conference") => {
    if (preset === "hackathon") {
      setEventType("Hackathon");
      setEventName("PulseHack 2026");
      setTotalBudget("180000");
      setGuestCount("200");
      setCurrency("INR");
      setLocation("Bengaluru, India");
      setVenueType("Innovation Hub / Co-working Hall");
      setStartTime("08:30");
      setDurationHours("24");
      setFoodPreferences("3 meals + midnight coffee & snacks");
      setTheme("Autonomous AI Agents");
      setShowAdvanced(true);
    } else if (preset === "wedding") {
      setEventType("Wedding");
      setEventName("Aarav & Meera Sangeet Reception");
      setTotalBudget("1200000");
      setGuestCount("350");
      setCurrency("INR");
      setLocation("Udaipur, India");
      setVenueType("Heritage Courtyard + Banquet");
      setStartTime("17:00");
      setDurationHours("7");
      setFoodPreferences("Pure Veg Royal Rajasthani + Live Chaat Counters");
      setTheme("Starlit Marigold & Gold");
      setShowAdvanced(true);
    } else {
      setEventType("Conference");
      setEventName("CloudScale Summit");
      setTotalBudget("450000");
      setGuestCount("250");
      setCurrency("INR");
      setLocation("Mumbai, India");
      setVenueType("Hotel Convention Ballroom");
      setStartTime("09:00");
      setDurationHours("8");
      setFoodPreferences("Veg & Non-Veg Executive Lunch + Tea Breaks");
      setTheme("Enterprise Cloud & AI");
      setShowAdvanced(true);
    }
    setFieldErrors({});
    setApiError(null);
  };

  const handleLoadDemo = () => {
    const demo = createDemoEventPlan();
    upsertEventPlan(demo);
    router.push("/dashboard");
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFieldErrors({});
    setApiError(null);

    const payload = {
      eventType,
      eventDate,
      totalBudget: Number(totalBudget),
      guestCount: Number(guestCount),
      currency,
      eventName: eventName.trim() || undefined,
      location: location.trim() || undefined,
      venueType: venueType.trim() || undefined,
      startTime: startTime.trim() || undefined,
      durationHours: durationHours ? Number(durationHours) : undefined,
      foodPreferences: foodPreferences.trim() || undefined,
      theme: theme.trim() || undefined,
      specialRequirements: specialRequirements.trim() || undefined,
      priorityPreferences: priorityPreferences.trim() || undefined,
    };

    const parsed = eventInputSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setIsGenerating(true);
    setActivities([]);
    setGeneratedPlan(null);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    try {
      const res = await fetch("/api/events/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const contentType = res.headers.get("content-type") || "";
      if (!res.ok || !contentType.includes("text/event-stream")) {
        const errJson = (await res.json().catch(() => ({}))) as {
          code?: string;
          error?: string;
        };
        setApiError({
          code: errJson.code || "REQUEST_FAILED",
          message:
            errJson.error ||
            `Request failed with HTTP ${res.status}. Please check server configuration.`,
        });
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        setIsGenerating(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error("Streaming response unavailable.");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() || "";

        for (const chunk of chunks) {
          const line = chunk
            .split("\n")
            .find((l) => l.startsWith("data: "));
          if (!line) continue;
          const jsonText = line.slice(6);
          const evt = JSON.parse(jsonText) as
            | { type: "activity"; activity: AgentActivity }
            | { type: "complete"; eventPlan: EventPlan }
            | { type: "error"; code: string; message: string };

          if (evt.type === "activity") {
            setActivities((prev) => [...prev, evt.activity]);
          } else if (evt.type === "complete") {
            const saved = upsertEventPlan(evt.eventPlan);
            setGeneratedPlan(saved);
          } else if (evt.type === "error") {
            setApiError({ code: evt.code, message: evt.message });
          }
        }
      }
    } catch (err) {
      setApiError({
        code: "NETWORK_ERROR",
        message:
          err instanceof Error
            ? err.message
            : "Connection interrupted while running agents.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const revisionCount = activities.reduce(
    (max, a) => Math.max(max, a.revisionCycle ?? 0),
    0
  );
  const issuesDetected = activities.reduce(
    (sum, a) => sum + (a.issuesDetected ?? 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#080B14] text-[#F8FAFC] bg-grid-pattern">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#080B14]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <BrandLogo />
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>
          <Button variant="secondary" size="sm" onClick={handleLoadDemo}>
            <Play className="h-3.5 w-3.5 text-cyan-400" />
            Try Live Demo
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top title + quick presets */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <Badge variant="purple" className="mb-2">
              <Sparkles className="h-3.5 w-3.5" />
              Multi-Agent Event Architect
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Configure Your Event Blueprint
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Mastermind, Workhorse, and Devil&apos;s Advocate will generate,
              audit, and refine your plan automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 mr-1">Quick Fill:</span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => applyQuickPreset("hackathon")}
            >
              Hackathon
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => applyQuickPreset("wedding")}
            >
              Wedding
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => applyQuickPreset("conference")}
            >
              Conference
            </Button>
          </div>
        </div>

        {/* If War Room active or generated */}
        {(isGenerating || activities.length > 0 || generatedPlan) && (
          <div className="mb-8 space-y-4">
            <WarRoomView
              activities={activities}
              isRunning={isGenerating}
              workflowStatus={generatedPlan?.agentMeta.workflowStatus}
              revisionCount={
                generatedPlan?.agentMeta.revisionCount ?? revisionCount
              }
              issuesDetectedCount={
                generatedPlan?.agentMeta.initialAudit.issues.length ??
                issuesDetected
              }
            />

            {generatedPlan && (
              <Card className="border-emerald-500/35 bg-emerald-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-emerald-200">
                    Event Plan Ready — Readiness Score:{" "}
                    {generatedPlan.readinessScore.total}/100 (
                    {generatedPlan.readinessScore.label})
                  </h3>
                  <p className="text-xs text-emerald-100/80 mt-1">
                    Saved locally. Open the full Event Dashboard to inspect
                    budgets, schedules, Before vs After audit diffs, and the
                    Disaster Simulator.
                  </p>
                </div>
                <Button
                  size="lg"
                  variant="cyan"
                  onClick={() => router.push("/dashboard")}
                >
                  Open Event Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Card>
            )}
          </div>
        )}

        {/* API Error Alert (never silently fakes demo data!) */}
        {apiError && (
          <Card className="mb-8 border-red-500/40 bg-red-500/10">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-red-200">
                    Live AI Generation Unavailable ({apiError.code})
                  </div>
                  <p className="text-xs text-red-200/80 leading-relaxed">
                    {apiError.message}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleGenerate()}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry
                </Button>
                <Button size="sm" variant="cyan" onClick={handleLoadDemo}>
                  <Play className="h-3.5 w-3.5" />
                  Load Demo Instead
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Event Creation Form */}
        <form
          onSubmit={handleGenerate}
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        >
          <Card className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-base font-semibold text-white">
                Core Event Requirements
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                All four fields are required to calibrate budget math and
                scheduling buffers.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Event Type */}
              <div className="space-y-1.5">
                <label
                  htmlFor="eventType"
                  className="block text-xs font-medium text-slate-300"
                >
                  Event Type *
                </label>
                <select
                  id="eventType"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value as EventType)}
                  className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                {fieldErrors.eventType && (
                  <p className="text-xs text-red-400">{fieldErrors.eventType}</p>
                )}
              </div>

              {/* Event Date */}
              <div className="space-y-1.5">
                <label
                  htmlFor="eventDate"
                  className="block text-xs font-medium text-slate-300"
                >
                  Event Date *
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="eventDate"
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    required
                    className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 pl-9 pr-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                  />
                </div>
                {fieldErrors.eventDate && (
                  <p className="text-xs text-red-400">{fieldErrors.eventDate}</p>
                )}
              </div>

              {/* Currency + Total Budget */}
              <div className="space-y-1.5">
                <label
                  htmlFor="totalBudget"
                  className="block text-xs font-medium text-slate-300"
                >
                  Total Budget *
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label="Currency"
                    value={currency}
                    onChange={(e) =>
                      setCurrency(e.target.value as CurrencyCode)
                    }
                    className="h-10 rounded-xl bg-[#080B14] border border-white/15 px-2.5 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} ({c.symbol.trim()})
                      </option>
                    ))}
                  </select>
                  <div className="relative flex-1">
                    <input
                      id="totalBudget"
                      type="number"
                      min={100}
                      step="any"
                      value={totalBudget}
                      onChange={(e) => setTotalBudget(e.target.value)}
                      placeholder="e.g. 200000"
                      required
                      className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>
                {fieldErrors.totalBudget && (
                  <p className="text-xs text-red-400">
                    {fieldErrors.totalBudget}
                  </p>
                )}
              </div>

              {/* Guest Count */}
              <div className="space-y-1.5">
                <label
                  htmlFor="guestCount"
                  className="block text-xs font-medium text-slate-300"
                >
                  Number of Guests *
                </label>
                <div className="relative">
                  <Users className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="guestCount"
                    type="number"
                    min={1}
                    max={250000}
                    step={1}
                    value={guestCount}
                    onChange={(e) => setGuestCount(e.target.value)}
                    placeholder="e.g. 150"
                    required
                    className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 pl-9 pr-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                  />
                </div>
                {fieldErrors.guestCount && (
                  <p className="text-xs text-red-400">
                    {fieldErrors.guestCount}
                  </p>
                )}
              </div>
            </div>

            {/* Optional Advanced Inputs */}
            <div className="pt-2 border-t border-white/[0.07]">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="flex w-full items-center justify-between text-sm font-medium text-slate-200 hover:text-white py-1 cursor-pointer"
              >
                <span>Optional Advanced Preferences (Location, Time, Theme...)</span>
                {showAdvanced ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {showAdvanced && (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="eventName"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Event Name
                    </label>
                    <input
                      id="eventName"
                      type="text"
                      value={eventName}
                      onChange={(e) => setEventName(e.target.value)}
                      placeholder="e.g. TechNova 2026"
                      className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="location"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Location / City
                    </label>
                    <input
                      id="location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Pune, India"
                      className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="venueType"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Venue Type
                    </label>
                    <input
                      id="venueType"
                      type="text"
                      value={venueType}
                      onChange={(e) => setVenueType(e.target.value)}
                      placeholder="Indoor Auditorium / Outdoor Lawn / Hybrid"
                      className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="startTime"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Start Time
                      </label>
                      <input
                        id="startTime"
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="durationHours"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Duration (hrs)
                      </label>
                      <input
                        id="durationHours"
                        type="number"
                        min={0.5}
                        max={72}
                        step={0.5}
                        value={durationHours}
                        onChange={(e) => setDurationHours(e.target.value)}
                        className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="foodPreferences"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Food Preferences
                    </label>
                    <input
                      id="foodPreferences"
                      type="text"
                      value={foodPreferences}
                      onChange={(e) => setFoodPreferences(e.target.value)}
                      placeholder="e.g. Vegetarian buffet + coffee breaks"
                      className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="theme"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Theme
                    </label>
                    <input
                      id="theme"
                      type="text"
                      value={theme}
                      onChange={(e) => setTheme(e.target.value)}
                      placeholder="e.g. Minimalist Cyber / Festive Gold"
                      className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="priorityPreferences"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Priority Preferences
                    </label>
                    <input
                      id="priorityPreferences"
                      type="text"
                      value={priorityPreferences}
                      onChange={(e) => setPriorityPreferences(e.target.value)}
                      placeholder="e.g. Audio clarity, catering quality, zero schedule delays"
                      className="w-full h-10 rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label
                      htmlFor="specialRequirements"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Special Requirements &amp; Accessibility
                    </label>
                    <textarea
                      id="specialRequirements"
                      rows={2}
                      value={specialRequirements}
                      onChange={(e) => setSpecialRequirements(e.target.value)}
                      placeholder="e.g. Wheelchair ramp, live-stream rig, VIP security, allergen labeling"
                      className="w-full rounded-xl bg-[#080B14] border border-white/15 p-3 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {Object.keys(fieldErrors).length > 0 && (
              <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200">
                Please fix the highlighted input errors:{" "}
                {Object.values(fieldErrors).join(" · ")}
              </div>
            )}

            {apiError && (
              <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>{apiError.code}:</strong> {apiError.message}
                </span>
                <Button size="sm" variant="cyan" type="button" onClick={handleLoadDemo}>
                  <Play className="h-3.5 w-3.5" />
                  Load Demo Instead
                </Button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-slate-400">
                Estimates are AI planning benchmarks, not confirmed vendor
                quotes.
              </p>
              <Button type="submit" size="lg" disabled={isGenerating}>
                <Sparkles className="h-4 w-4" />
                {isGenerating ? "Agents Collaborating..." : "Generate Event Plan"}
              </Button>
            </div>
          </Card>

          {/* Right column: Live Summary & Per-Guest Preview */}
          <div className="space-y-5">
            <Card className="space-y-4 border-cyan-500/25">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-cyan-300">
                  Live Budget Preview
                </span>
                <IndianRupee className="h-4 w-4 text-cyan-400" />
              </div>
              <div>
                <div className="text-xs text-slate-400">Budget Per Guest</div>
                <div className="text-3xl font-bold tracking-tight text-white mt-1">
                  {perGuestPreview}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Across{" "}
                  <span className="text-slate-200 font-medium">
                    {Number.isFinite(guestNumber) && guestNumber > 0
                      ? guestNumber
                      : "—"}
                  </span>{" "}
                  guests on{" "}
                  <span className="text-slate-200 font-medium">
                    {eventDate || "—"}
                  </span>
                </p>
              </div>
              <div className="rounded-xl bg-[#080B14] border border-white/[0.08] p-3 text-xs space-y-1.5 text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Target Reserve (7%)</span>
                  <span className="font-mono text-emerald-300">
                    {Number.isFinite(budgetNumber) && budgetNumber > 0
                      ? formatCurrencyMajor(budgetNumber * 0.07, currency)
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Core Ops Budget (93%)</span>
                  <span className="font-mono text-slate-200">
                    {Number.isFinite(budgetNumber) && budgetNumber > 0
                      ? formatCurrencyMajor(budgetNumber * 0.93, currency)
                      : "—"}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="space-y-3">
              <h3 className="text-sm font-semibold text-white">
                What Happens Next?
              </h3>
              <ol className="space-y-2.5 text-xs text-slate-300">
                <li className="flex gap-2.5">
                  <span className="font-mono text-purple-400 font-semibold">
                    01
                  </span>
                  <span>
                    <strong className="text-white">Mastermind</strong> decomposes
                    tasks, milestones, and budget targets.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-mono text-cyan-400 font-semibold">
                    02
                  </span>
                  <span>
                    <strong className="text-white">Workhorse</strong> generates
                    minute-by-minute schedules, budgets, and contingencies.
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-mono text-amber-400 font-semibold">
                    03
                  </span>
                  <span>
                    <strong className="text-white">Devil&apos;s Advocate</strong>{" "}
                    audits math, overlaps, and safety gaps — looping back up to
                    2x until verified.
                  </span>
                </li>
              </ol>
            </Card>
          </div>
        </form>
      </main>
    </div>
  );
}
