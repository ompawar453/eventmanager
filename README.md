# EventVerse AI

**Plan. Predict. Perfect.**

> **Other AI event planners generate plans. EventVerse AI generates, challenges, corrects, and stress-tests them before your event begins.**

---

## Problem Statement

Planning an event means juggling schedules, budgets, dependencies, and operational risks — and mistakes like budget overruns, double-booked coordinators, tight stage transitions, or missing backup contingencies are easy to miss until event day.

## Proposed Solution

**EventVerse AI** is an autonomous multi-agent event management platform where three specialized AI agents collaborate in a bounded self-correcting pipeline:

1. **Mastermind (Purple)** — Strategic planner and task orchestrator.
2. **Workhorse (Cyan)** — Execution specialist generating timelines, minor-unit budgets, checklists, resources, and contingency plans.
3. **Devil's Advocate (Amber)** — Critical reviewer and risk auditor that combines LLM critique with deterministic math, conflict, and dependency verification, sending flaws back to Workhorse for automatic correction.

---

## Multi-Agent Architecture

```mermaid
flowchart LR
    U["User Event Input (Validated via Zod)"] --> M["Agent 1: Mastermind (Strategy & Task Breakdown)"]
    M --> W["Agent 2: Workhorse (Schedule, Budget, Checklist, Contingencies)"]
    W --> D["Deterministic Validator (Arithmetic, Overlaps, Buffers)"]
    D --> DA["Agent 3: Devil's Advocate (Audit & Risk Scoring)"]
    DA -->|"Issues Found (Max 2 Revision Cycles)"| W
    DA -->|"Approved / Revision Limit Reached"| F["Final Event Plan (Approved or Needs Review)"]
    F --> S["What-If Disaster Simulator & Dashboard"]
```

---

## Agent Responsibilities

### 1. Mastermind (`Purple`)
- Analyzes event scope, guest count, currency, and constraints.
- Decomposes the event into structured task assignments, budget category weights (including Emergency Reserve), milestones, and early risks.

### 2. Workhorse (`Cyan`)
- Produces a Pre-Event Preparation Timeline and an Event-Day Execution Schedule.
- Calculates category budgets using integer minor currency units (`100` minor units = `1` major unit) to prevent floating-point drift.
- Builds a prioritized checklist, resource list, and contingency playbooks.
- Executes targeted revisions when Devil's Advocate or deterministic checks flag flaws.

### 3. Devil's Advocate (`Amber`)
- Audits budget totals, per-guest realism, schedule role/location overlaps, <10-minute transition buffers, missing safety/accessibility steps, and contingency preparedness.
- Returns structured issues (`critical`, `high`, `medium`, `low`) and quality scores (`0–100`).
- Approves only when critical/high issues and deterministic checks pass; otherwise marks the plan `Needs Review` after 2 bounded revision cycles.

---

## Key Features

- **Live AI Agent War Room**: Real-time Server-Sent Events (SSE) stream showing all three agents' execution status, directional handoffs, revision counts, and chronological logs.
- **Before vs After AI Audit**: Side-by-side comparison of the initial draft vs corrected plan, quality score delta, resolved conflicts, budget adjustments, and added safety tasks.
- **AI Disaster Simulator ("What If?" Engine)**: Stress-test against heavy rain, vendor cancellation, 20% budget cut, +30% guest surge, power failure, venue loss, catering shortage, 2-hour delay, or custom emergencies — without modifying the saved plan until confirmed.
- **Smart Budget Manager**: Interactive Recharts donut chart, lockable categories, integer minor-unit math, overrun warnings, and one-click Smart Rebalancing that preserves Emergency Reserve.
- **Interactive Schedule & Conflict Detector**: Pre-event and event-day timelines with automatic overlap/tight-buffer detection and one-click time-shift fixes.
- **Smart Task Checklist**: Search, category/priority filters, overdue detection, and live Readiness Score updates.
- **Deterministic Event Readiness Score (0–100)**: Transparent weighted index (Budget 30, Schedule 25, Tasks 25, Risk 20).
- **Event-Day Command Center**: Live countdown timer, active session spotlight, delay flagging, and emergency shortcuts.
- **Contextual AI Event Copilot**: Grounded Q&A with explicit user confirmation before applying proposed edits.
- **One-Click Event Kit Export**: Print-friendly PDF brief, `.CSV` budget, `.ICS` calendar timeline, and `.JSON` backup.
- **Zero-Key Demo Mode (`TechNova 2026`)**: Built-in 300-guest College Tech Fest with precomputed audit diffs and offline disaster simulations.

---

## Technology Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling & Animation**: Tailwind CSS v4, Framer Motion, Lucide Icons
- **Charts**: Recharts
- **Validation**: Zod + custom deterministic conflict/arithmetic engine
- **AI SDK**: `@google/genai` (Google Gemini API, with optional OpenAI-compatible fallback)
- **Persistence**: Browser `localStorage` (MVP)
- **Deployment Target**: Vercel

---

## Installation & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Add your GEMINI_API_KEY in .env.local (optional if testing Demo Mode only)

# 3. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

See `.env.example`:

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | For live AI routes | Server-only Google Gemini API key (`https://aistudio.google.com/apikey`) |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.5-flash-lite` |
| `OPENAI_API_KEY` | Optional fallback | Used only if `GEMINI_API_KEY` is unset |
| `OPENAI_MODEL` | Optional | Defaults to `gpt-4o-mini` |
| `OPENAI_BASE_URL` | Optional | Defaults to `https://api.openai.com/v1` |

> **Security Note**: Never prefix AI keys with `NEXT_PUBLIC_`. All LLM invocations happen strictly inside server-side `/api/events/*` routes.

---

## Demo Walkthrough (No API Key Needed)

1. Click **Try Live Demo** on the landing page (or `/create`).
2. Inspect **TechNova 2026** (300 guests, ₹2,00,000 budget, Pune, India).
3. Open **Audit History** to inspect how Devil's Advocate caught an ₹18,000 overrun, ₹0 reserve, a 10:30 AM Main Auditorium overlap, and missing DG power/first-aid tasks (lifting Quality Score from `58` to `94`).
4. Open **Disaster Simulator**, select **Heavy Rain & Storm** or **Budget Reduced by 20%**, run the simulation, inspect side-by-side impacts, and optionally click **Apply Recovery Plan**.
5. Edit budget allocations, lock categories, toggle checklist tasks, and export your **Event Kit** (`PDF`, `CSV`, `ICS`, `JSON`).

---

## Deployment to Vercel

```bash
# Verify lint, typecheck, and production build locally
npx tsc --noEmit
npm run lint
npm run build

# Deploy with Vercel CLI (after logging in)
npx vercel --prod
```

In your Vercel project settings, add `GEMINI_API_KEY` as an encrypted server environment variable.

---

## Known Limitations & Future Improvements

- **MVP Persistence**: Events are stored in browser `localStorage` rather than a multi-user cloud database.
- **Cost Estimates**: AI-generated prices are planning estimates, not live vendor quotations.
- **Future Scope**: Multi-user team collaboration with PostgreSQL/Supabase, real vendor marketplace quoting, WhatsApp/Slack event-day alerts, and automated post-event budget reconciliation.
