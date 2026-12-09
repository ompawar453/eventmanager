import { EventPlan } from "@/types/event";
import { fromMinorUnits } from "@/lib/currency";

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function safeFileName(plan: EventPlan): string {
  const base = (plan.input.eventName || plan.input.eventType || "eventverse-plan")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return base || "eventverse-plan";
}

function escapeCsv(val: string | number): string {
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportBudgetCSV(plan: EventPlan): void {
  const headers = [
    "Category",
    `Allocated (${plan.input.currency})`,
    "Percentage (%)",
    `Estimated Actual (${plan.input.currency})`,
    "Priority",
    "Locked",
    "Explanation",
  ];

  const rows = plan.currentPlan.budgetBreakdown.map((b) => [
    escapeCsv(b.name),
    fromMinorUnits(b.allocatedMinor).toFixed(2),
    b.percentage.toFixed(1),
    fromMinorUnits(b.estimatedActualMinor).toFixed(2),
    escapeCsv(b.priority),
    b.locked ? "Yes" : "No",
    escapeCsv(b.explanation),
  ]);

  const totalAllocated = plan.currentPlan.budgetBreakdown.reduce(
    (s, b) => s + b.allocatedMinor,
    0
  );
  rows.push([
    "TOTAL ALLOCATED",
    fromMinorUnits(totalAllocated).toFixed(2),
    (
      (totalAllocated / Math.max(1, plan.input.totalBudgetMinor)) *
      100
    ).toFixed(1),
    "",
    "",
    "",
    `Target Budget: ${plan.input.totalBudget} ${plan.input.currency}`,
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  triggerDownload(
    `${safeFileName(plan)}-budget.csv`,
    csv,
    "text/csv;charset=utf-8;"
  );
}

export function exportEventJSON(plan: EventPlan): void {
  triggerDownload(
    `${safeFileName(plan)}-backup.json`,
    JSON.stringify(plan, null, 2),
    "application/json;charset=utf-8;"
  );
}

function toIcsDateTime(dateStr: string, hhmm: string): string {
  const cleanDate = dateStr.replace(/-/g, "");
  const [h = "09", m = "00"] = hhmm.split(":");
  return `${cleanDate}T${h.padStart(2, "0")}${m.padStart(2, "0")}00`;
}

export function exportScheduleICS(plan: EventPlan): void {
  const titleBase = plan.input.eventName || plan.input.eventType;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EventVerse AI//Autonomous Event Manager//EN",
    "CALSCALE:GREGORIAN",
  ];

  for (const item of plan.currentPlan.eventDaySchedule) {
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${item.id}-${plan.id}@eventverse.ai`);
    lines.push(`DTSTART:${toIcsDateTime(plan.input.eventDate, item.startTime)}`);
    lines.push(`DTEND:${toIcsDateTime(plan.input.eventDate, item.endTime)}`);
    lines.push(`SUMMARY:${titleBase} — ${item.activity}`);
    lines.push(
      `LOCATION:${item.location}${plan.input.location ? `, ${plan.input.location}` : ""}`
    );
    lines.push(
      `DESCRIPTION:Owner: ${item.assignedRole} | Priority: ${item.priority}${item.notes ? ` | Notes: ${item.notes}` : ""}`
    );
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  triggerDownload(
    `${safeFileName(plan)}-schedule.ics`,
    lines.join("\r\n"),
    "text/calendar;charset=utf-8;"
  );
}

export function printEventKitPDF(): void {
  if (typeof window !== "undefined") {
    window.print();
  }
}
