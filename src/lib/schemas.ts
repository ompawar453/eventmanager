import { z } from "zod";
import { EVENT_TYPES } from "@/types/event";

export const currencySchema = z.enum([
  "INR",
  "USD",
  "EUR",
  "GBP",
  "SGD",
  "AED",
]);

export const eventInputSchema = z.object({
  eventType: z.enum(EVENT_TYPES),
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Event date must be in YYYY-MM-DD format")
    .refine((val) => {
      const parsed = new Date(`${val}T00:00:00Z`);
      if (Number.isNaN(parsed.getTime())) return false;
      const now = new Date();
      const yesterday = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1)
      );
      const maxFuture = new Date(
        Date.UTC(now.getUTCFullYear() + 5, now.getUTCMonth(), now.getUTCDate())
      );
      return parsed >= yesterday && parsed <= maxFuture;
    }, "Event date must be today or within the next 5 years"),
  totalBudget: z
    .number({ message: "Total budget must be a valid number" })
    .finite("Total budget must be finite")
    .positive("Budget must be greater than zero")
    .min(100, "Budget seems unrealistically low (minimum 100)")
    .max(1_000_000_000, "Budget exceeds supported upper limit (1B)"),
  guestCount: z
    .number({ message: "Guest count must be a valid number" })
    .int("Guest count must be a whole number")
    .min(1, "At least 1 guest is required")
    .max(250_000, "Guest count exceeds 250,000 limit"),
  currency: currencySchema.default("INR"),
  eventName: z.string().trim().max(120, "Event name max 120 chars").optional(),
  location: z.string().trim().max(160, "Location max 160 chars").optional(),
  venueType: z.string().trim().max(100).optional(),
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Use 24-hour HH:mm format")
    .optional()
    .or(z.literal("")),
  durationHours: z
    .number()
    .min(0.5, "Duration must be at least 0.5 hours")
    .max(72, "Duration cannot exceed 72 hours")
    .optional(),
  foodPreferences: z.string().trim().max(240).optional(),
  theme: z.string().trim().max(140).optional(),
  specialRequirements: z.string().trim().max(600).optional(),
  priorityPreferences: z.string().trim().max(300).optional(),
});

export type EventInputPayload = z.infer<typeof eventInputSchema>;

const priorityEnum = z.enum(["critical", "high", "medium", "low"]).catch("medium");
const severityEnum = z.enum(["critical", "high", "medium", "low"]).catch("medium");
const budgetPriorityEnum = z
  .enum(["essential", "high", "medium", "flexible"])
  .catch("medium");
const checklistCategoryEnum = z
  .enum([
    "planning",
    "venue",
    "logistics",
    "catering",
    "marketing",
    "event_day",
    "post_event",
  ])
  .catch("planning");

export const mastermindOutputSchema = z.object({
  eventSummary: z.string().min(10),
  planningStrategy: z.string().min(10),
  taskAssignments: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(2),
        objective: z.string().min(2),
        priority: priorityEnum,
        category: checklistCategoryEnum,
        dependsOn: z.array(z.string()).default([]),
      })
    )
    .min(3),
  budgetCategories: z
    .array(
      z.object({
        name: z.string().min(2),
        targetPercentage: z.number().min(0).max(100),
        priority: budgetPriorityEnum,
        rationale: z.string().min(2),
      })
    )
    .min(4),
  milestones: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(2),
        targetDaysBeforeEvent: z.number().min(0),
        deliverable: z.string().min(2),
      })
    )
    .default([]),
  dependencies: z.array(z.string()).default([]),
  constraints: z.array(z.string()).default([]),
  assumptions: z.array(z.string()).default([]),
  initialRisks: z.array(z.string()).default([]),
});

export const workhorseBudgetItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2),
  allocatedAmount: z.number().nonnegative(),
  percentage: z.number().min(0).max(100),
  estimatedActualAmount: z.number().nonnegative(),
  priority: budgetPriorityEnum,
  explanation: z.string().min(2),
});

export const workhorseScheduleItemSchema = z.object({
  id: z.string().min(1),
  phase: z.enum(["pre_event", "event_day"]),
  dateLabel: z.string().min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).catch("09:00"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).catch("10:00"),
  activity: z.string().min(2),
  durationMinutes: z.number().int().positive().catch(60),
  assignedRole: z.string().min(1).catch("Coordinator"),
  location: z.string().min(1).catch("Main Venue"),
  dependencies: z.array(z.string()).default([]),
  priority: priorityEnum,
  notes: z.string().optional(),
});

export const workhorseChecklistItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(2),
  description: z.string().min(2),
  category: checklistCategoryEnum,
  priority: priorityEnum,
  deadline: z.string().min(4),
  assignedRole: z.string().min(1).catch("Lead Organizer"),
  dependencies: z.array(z.string()).default([]),
});

export const workhorseRawOutputSchema = z.object({
  preEventTimeline: z.array(workhorseScheduleItemSchema).min(2),
  eventDaySchedule: z.array(workhorseScheduleItemSchema).min(3),
  budgetBreakdown: z.array(workhorseBudgetItemSchema).min(4),
  checklist: z.array(workhorseChecklistItemSchema).min(5),
  resourceRequirements: z
    .array(
      z.object({
        id: z.string().min(1),
        item: z.string().min(2),
        quantity: z.string().min(1),
        category: z.string().min(1),
        assignedRole: z.string().min(1),
        notes: z.string().default(""),
      })
    )
    .default([]),
  contingencyPlans: z
    .array(
      z.object({
        id: z.string().min(1),
        trigger: z.string().min(2),
        severity: severityEnum,
        immediateAction: z.string().min(2),
        fallbackPlan: z.string().min(2),
        ownerRole: z.string().min(1),
        estimatedBufferAmount: z.number().nonnegative().default(0),
      })
    )
    .min(2),
  assumptions: z.array(z.string()).default([]),
  revisionSummary: z.string().default("Initial execution plan created."),
});

export const devilsAdvocateOutputSchema = z.object({
  approved: z.boolean(),
  qualityScore: z.number().min(0).max(100),
  issues: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string().min(2),
      severity: severityEnum,
      affectedSection: z
        .enum([
          "budget",
          "schedule",
          "checklist",
          "resources",
          "contingency",
          "safety",
        ])
        .catch("schedule"),
      whatWasWrong: z.string().min(3),
      whyItMattered: z.string().min(3),
      recommendedCorrection: z.string().min(3),
      whatWasChanged: z.string().optional(),
      resolved: z.boolean().default(false),
    })
  ),
  riskAssessment: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(2),
        category: z.string().min(2),
        severity: severityEnum,
        likelihood: z.enum(["high", "medium", "low"]).catch("medium"),
        impact: z.string().min(2),
        mitigation: z.string().min(2),
      })
    )
    .default([]),
  unresolvedAssumptions: z.array(z.string()).default([]),
  auditSummary: z.string().min(5),
});

export const disasterSimRawSchema = z.object({
  riskSeverity: severityEnum,
  estimatedAdditionalCost: z.number().nonnegative(),
  affectedTaskIds: z.array(z.string()).default([]),
  affectedScheduleIds: z.array(z.string()).default([]),
  affectedSummary: z.array(z.string()).min(1),
  scheduleImpact: z.string().min(5),
  recoveryActionPlan: z.array(z.string()).min(2),
  alternativeArrangements: z.array(z.string()).min(1),
  newEmergencyTasks: z.array(workhorseChecklistItemSchema).default([]),
  budgetAdjustments: z
    .array(
      z.object({
        categoryName: z.string(),
        newAllocatedAmount: z.number().nonnegative(),
        explanation: z.string(),
      })
    )
    .default([]),
  scheduleAdjustments: z
    .array(
      z.object({
        scheduleId: z.string(),
        newStartTime: z.string().regex(/^\d{2}:\d{2}$/),
        newEndTime: z.string().regex(/^\d{2}:\d{2}$/),
        updatedActivity: z.string().optional(),
        notes: z.string(),
      })
    )
    .default([]),
});

export const copilotRawSchema = z.object({
  reply: z.string().min(2),
  proposedChanges: z
    .object({
      summary: z.string(),
      budgetAdjustments: z
        .array(
          z.object({
            categoryName: z.string(),
            deltaAmount: z.number(),
            reason: z.string(),
          })
        )
        .optional(),
      newTasks: z
        .array(
          z.object({
            title: z.string(),
            description: z.string(),
            category: checklistCategoryEnum,
            priority: priorityEnum,
            assignedRole: z.string(),
          })
        )
        .optional(),
    })
    .optional(),
});
