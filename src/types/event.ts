export const EVENT_TYPES = [
  "Wedding",
  "Birthday party",
  "Corporate event",
  "College fest",
  "Hackathon",
  "Conference",
  "Workshop",
  "Concert",
  "Anniversary",
  "Custom event",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export const SUPPORTED_CURRENCIES = [
  { code: "INR", symbol: "₹", locale: "en-IN", name: "Indian Rupee (INR)" },
  { code: "USD", symbol: "$", locale: "en-US", name: "US Dollar (USD)" },
  { code: "EUR", symbol: "€", locale: "de-DE", name: "Euro (EUR)" },
  { code: "GBP", symbol: "£", locale: "en-GB", name: "British Pound (GBP)" },
  { code: "SGD", symbol: "S$", locale: "en-SG", name: "Singapore Dollar (SGD)" },
  { code: "AED", symbol: "AED ", locale: "en-AE", name: "UAE Dirham (AED)" },
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]["code"];

export type IssueSeverity = "critical" | "high" | "medium" | "low";
export type PriorityLevel = "critical" | "high" | "medium" | "low";
export type BudgetPriority = "essential" | "high" | "medium" | "flexible";
export type WorkflowStatus = "Approved" | "Needs Review" | "Failed";
export type AgentName = "mastermind" | "workhorse" | "devils_advocate" | "system";
export type AgentExecutionStatus =
  | "idle"
  | "working"
  | "revising"
  | "completed"
  | "warning"
  | "error";

export type ChecklistCategory =
  | "planning"
  | "venue"
  | "logistics"
  | "catering"
  | "marketing"
  | "event_day"
  | "post_event";

export type ScheduleStatus = "pending" | "in_progress" | "completed" | "delayed";

export interface EventInput {
  eventType: EventType;
  eventDate: string; // YYYY-MM-DD
  totalBudget: number; // Major currency units entered by user
  totalBudgetMinor: number; // Exact integer minor units (100 minor = 1 major)
  guestCount: number;
  currency: CurrencyCode;
  eventName?: string;
  location?: string;
  venueType?: string;
  startTime?: string; // HH:mm
  durationHours?: number;
  foodPreferences?: string;
  theme?: string;
  specialRequirements?: string;
  priorityPreferences?: string;
}

export interface TaskAssignment {
  id: string;
  title: string;
  objective: string;
  priority: PriorityLevel;
  category: ChecklistCategory;
  dependsOn: string[];
}

export interface MastermindBudgetCategoryGuide {
  name: string;
  targetPercentage: number;
  priority: BudgetPriority;
  rationale: string;
}

export interface Milestone {
  id: string;
  title: string;
  targetDaysBeforeEvent: number;
  deliverable: string;
}

export interface MastermindOutput {
  eventSummary: string;
  planningStrategy: string;
  taskAssignments: TaskAssignment[];
  budgetCategories: MastermindBudgetCategoryGuide[];
  milestones: Milestone[];
  dependencies: string[];
  constraints: string[];
  assumptions: string[];
  initialRisks: string[];
}

export interface BudgetCategory {
  id: string;
  name: string;
  allocatedMinor: number;
  percentage: number;
  estimatedActualMinor: number;
  priority: BudgetPriority;
  explanation: string;
  locked?: boolean;
}

export interface ScheduleItem {
  id: string;
  phase: "pre_event" | "event_day";
  dateLabel: string; // e.g., "14 Days Before" or "Event Day"
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  activity: string;
  durationMinutes: number;
  assignedRole: string;
  location: string;
  dependencies: string[];
  priority: PriorityLevel;
  status: ScheduleStatus;
  notes?: string;
}

export interface ChecklistTask {
  id: string;
  title: string;
  description: string;
  category: ChecklistCategory;
  priority: PriorityLevel;
  deadline: string; // YYYY-MM-DD
  assignedRole: string;
  dependencies: string[];
  completed: boolean;
}

export interface ResourceRequirement {
  id: string;
  item: string;
  quantity: string;
  category: string;
  assignedRole: string;
  notes: string;
}

export interface ContingencyPlan {
  id: string;
  trigger: string;
  severity: IssueSeverity;
  immediateAction: string;
  fallbackPlan: string;
  ownerRole: string;
  estimatedBufferMinor: number;
}

export interface WorkhorseOutput {
  preEventTimeline: ScheduleItem[];
  eventDaySchedule: ScheduleItem[];
  budgetBreakdown: BudgetCategory[];
  checklist: ChecklistTask[];
  resourceRequirements: ResourceRequirement[];
  contingencyPlans: ContingencyPlan[];
  assumptions: string[];
  revisionSummary: string;
}

export interface AuditIssue {
  id: string;
  title: string;
  severity: IssueSeverity;
  affectedSection: "budget" | "schedule" | "checklist" | "resources" | "contingency" | "safety";
  whatWasWrong: string;
  whyItMattered: string;
  recommendedCorrection: string;
  whatWasChanged?: string;
  resolved: boolean;
}

export interface RiskAssessment {
  id: string;
  title: string;
  category: string;
  severity: IssueSeverity;
  likelihood: "high" | "medium" | "low";
  impact: string;
  mitigation: string;
}

export interface DevilsAdvocateOutput {
  approved: boolean;
  qualityScore: number; // 0-100
  issues: AuditIssue[];
  riskAssessment: RiskAssessment[];
  unresolvedAssumptions: string[];
  auditSummary: string;
}

export interface AgentActivity {
  id: string;
  timestamp: string;
  agent: AgentName;
  status: AgentExecutionStatus;
  action: string;
  detail: string;
  issuesDetected?: number;
  revisionCycle?: number;
  isDemo?: boolean;
}

export interface RevisionHistory {
  cycle: number; // 0 = initial audit, 1 = revision 1, 2 = revision 2
  timestamp: string;
  qualityScoreBefore: number;
  qualityScoreAfter: number;
  issuesIdentified: AuditIssue[];
  issuesResolvedCount: number;
  revisionNotes: string;
  deterministicChecksPassed: boolean;
  deterministicFindings: string[];
}

export interface ScheduleConflict {
  id: string;
  type: "role_overlap" | "location_overlap" | "tight_buffer" | "invalid_time";
  severity: IssueSeverity;
  itemAId: string;
  itemBId?: string;
  itemATitle: string;
  itemBTitle?: string;
  description: string;
  suggestedFix: string;
  suggestedNewStartTime?: string;
  suggestedNewEndTime?: string;
}

export interface DeterministicValidationResult {
  passed: boolean;
  allocatedTotalMinor: number;
  budgetDifferenceMinor: number; // totalBudgetMinor - allocatedTotalMinor
  overBudget: boolean;
  emergencyReservePercentage: number;
  scheduleConflicts: ScheduleConflict[];
  missingDependencies: string[];
  findings: string[];
  criticalFindingsCount: number;
}

export interface ReadinessScoreBreakdown {
  total: number; // 0-100
  label: "Excellent" | "On Track" | "Needs Attention" | "High Risk";
  categories: {
    budget: { score: number; max: 30; detail: string };
    schedule: { score: number; max: 25; detail: string };
    tasks: { score: number; max: 25; detail: string };
    risk: { score: number; max: 20; detail: string };
  };
  improvements: string[];
}

export interface AgentResult {
  mastermind: MastermindOutput;
  initialWorkhorse: WorkhorseOutput;
  finalWorkhorse: WorkhorseOutput;
  initialAudit: DevilsAdvocateOutput;
  finalAudit: DevilsAdvocateOutput;
  auditHistory: RevisionHistory[];
  activities: AgentActivity[];
  workflowStatus: WorkflowStatus;
  revisionCount: number;
  deterministicChecks: DeterministicValidationResult;
}

export type DisasterPresetId =
  | "heavy_rain"
  | "vendor_cancellation"
  | "budget_cut_20"
  | "guests_plus_30"
  | "power_failure"
  | "venue_unavailable"
  | "catering_shortage"
  | "delayed_2_hours"
  | "custom";

export interface DisasterScenario {
  presetId: DisasterPresetId;
  title: string;
  customDescription?: string;
}

export interface DisasterSimulationResult {
  id: string;
  scenario: DisasterScenario;
  createdAt: string;
  isDemo?: boolean;
  riskSeverity: IssueSeverity;
  estimatedAdditionalCostMinor: number;
  affectedTaskIds: string[];
  affectedScheduleIds: string[];
  affectedSummary: string[];
  scheduleImpact: string;
  recoveryActionPlan: string[];
  alternativeArrangements: string[];
  newEmergencyTasks: ChecklistTask[];
  revisedBudgetBreakdown: BudgetCategory[];
  revisedEventDaySchedule: ScheduleItem[];
  originalReadinessScore: number;
  updatedReadinessScore: number;
  summaryComparison: {
    originalBudgetMinor: number;
    simulatedRequiredMinor: number;
    originalConflicts: number;
    simulatedScheduleShifts: number;
  };
}

export interface CopilotMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  proposedChanges?: {
    summary: string;
    budgetAdjustments?: Array<{ categoryName: string; deltaMinor: number; reason: string }>;
    newTasks?: Array<{
      title: string;
      description: string;
      category: ChecklistCategory;
      priority: PriorityLevel;
      assignedRole: string;
    }>;
  };
  applied?: boolean;
}

export interface EventPlan {
  id: string;
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
  input: EventInput;
  currentPlan: WorkhorseOutput;
  initialPlanSnapshot: WorkhorseOutput;
  agentMeta: {
    mastermind: MastermindOutput;
    initialAudit: DevilsAdvocateOutput;
    finalAudit: DevilsAdvocateOutput;
    auditHistory: RevisionHistory[];
    activities: AgentActivity[];
    workflowStatus: WorkflowStatus;
    revisionCount: number;
  };
  readinessScore: ReadinessScoreBreakdown;
  copilotMessages?: CopilotMessage[];
}
