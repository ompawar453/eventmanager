import {
  BudgetCategory,
  ChecklistTask,
  DisasterPresetId,
  DisasterScenario,
  DisasterSimulationResult,
  EventInput,
  EventPlan,
  ScheduleItem,
  WorkhorseOutput,
} from "@/types/event";
import { toMinorUnits } from "@/lib/currency";
import { recalculateBudgetPercentages } from "@/lib/validation";
import { calculateReadinessScore } from "@/lib/scoring";

function formatDateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

export function createDemoEventPlan(): EventPlan {
  const eventDate = formatDateOffset(30);
  const nowIso = new Date().toISOString();

  const input: EventInput = {
    eventType: "College fest",
    eventDate,
    totalBudget: 200000,
    totalBudgetMinor: toMinorUnits(200000),
    guestCount: 300,
    currency: "INR",
    eventName: "TechNova 2026",
    location: "Pune, India (COEP Tech Campus)",
    venueType: "College Auditorium & Courtyard",
    startTime: "09:00",
    durationHours: 8,
    foodPreferences: "Veg & Non-Veg Buffet Lunch + Evening Hi-Tea",
    theme: "Futuristic AI & Hardware Innovation",
    specialRequirements:
      "High-speed Wi-Fi for 300 attendees, hackathon power strips, wheelchair ramp access, and live-streamed keynote.",
    priorityPreferences: "Speaker experience, smooth stage transitions, reliable power & catering",
  };

  // INITIAL WORKHORSE PLAN (intentionally contains 1 budget overrun, 1 schedule conflict, 1 missing contingency)
  const initialBudget: BudgetCategory[] = recalculateBudgetPercentages(
    [
      {
        id: "bud-venue",
        name: "Venue",
        allocatedMinor: toMinorUnits(45000),
        percentage: 22.5,
        estimatedActualMinor: toMinorUnits(44000),
        priority: "essential",
        explanation: "Main auditorium rental, courtyard stalls, and cleaning crew.",
        locked: false,
      },
      {
        id: "bud-catering",
        name: "Catering",
        allocatedMinor: toMinorUnits(78000),
        percentage: 39,
        estimatedActualMinor: toMinorUnits(76500),
        priority: "essential",
        explanation: "₹260/guest for breakfast snacks, buffet lunch, and hi-tea (300 guests).",
        locked: false,
      },
      {
        id: "bud-decor",
        name: "Decoration",
        allocatedMinor: toMinorUnits(22000),
        percentage: 11,
        estimatedActualMinor: toMinorUnits(22000),
        priority: "medium",
        explanation: "LED stage backdrop, entrance arch, and directional signage.",
        locked: false,
      },
      {
        id: "bud-equip",
        name: "Equipment",
        allocatedMinor: toMinorUnits(32000),
        percentage: 16,
        estimatedActualMinor: toMinorUnits(31500),
        priority: "essential",
        explanation: "PA audio system, projector, wireless mics, and networking switches.",
        locked: false,
      },
      {
        id: "bud-marketing",
        name: "Marketing",
        allocatedMinor: toMinorUnits(21000),
        percentage: 10.5,
        estimatedActualMinor: toMinorUnits(20000),
        priority: "flexible",
        explanation: "Campus posters, digital passes, and lanyard badges.",
        locked: false,
      },
      {
        id: "bud-photo",
        name: "Photography",
        allocatedMinor: toMinorUnits(12000),
        percentage: 6,
        estimatedActualMinor: toMinorUnits(12000),
        priority: "medium",
        explanation: "2 event photographers and aftermovie reel.",
        locked: false,
      },
      {
        id: "bud-staff",
        name: "Staffing",
        allocatedMinor: toMinorUnits(8000),
        percentage: 4,
        estimatedActualMinor: toMinorUnits(8000),
        priority: "high",
        explanation: "Volunteer t-shirts and external AV technician honorarium.",
        locked: false,
      },
    ],
    input.totalBudgetMinor
  ); // Total = 2,18,000 -> ₹18,000 OVERRUN and ₹0 Emergency Reserve!

  const initialEventDaySchedule: ScheduleItem[] = [
    {
      id: "day-1",
      phase: "event_day",
      dateLabel: "Event Day",
      startTime: "08:00",
      endTime: "09:00",
      activity: "Stage Setup, AV Soundcheck & Registration Desk Prep",
      durationMinutes: 60,
      assignedRole: "Production Lead",
      location: "Main Auditorium",
      dependencies: [],
      priority: "critical",
      status: "pending",
      notes: "Test wireless mics, HDMI backup, and check-in QR scanners.",
    },
    {
      id: "day-2",
      phase: "event_day",
      dateLabel: "Event Day",
      startTime: "09:00",
      endTime: "09:45",
      activity: "Attendee Check-In & Badge Distribution",
      durationMinutes: 45,
      assignedRole: "Registration Lead",
      location: "Atrium Lobby",
      dependencies: ["day-1"],
      priority: "high",
      status: "pending",
    },
    {
      id: "day-3",
      phase: "event_day",
      dateLabel: "Event Day",
      startTime: "09:45",
      endTime: "10:45",
      activity: "Opening Keynote: Building Autonomous AI Systems",
      durationMinutes: 60,
      assignedRole: "Stage Coordinator",
      location: "Main Auditorium",
      dependencies: ["day-2"],
      priority: "critical",
      status: "pending",
    },
    {
      id: "day-4",
      phase: "event_day",
      dateLabel: "Event Day",
      startTime: "10:30",
      endTime: "12:00",
      activity: "Robotics & Hardware Demo Expo Briefing",
      durationMinutes: 90,
      assignedRole: "Stage Coordinator",
      location: "Main Auditorium",
      dependencies: [],
      priority: "high",
      status: "pending",
      notes: "CONFLICT: Overlaps Opening Keynote in same hall and same coordinator.",
    },
    {
      id: "day-5",
      phase: "event_day",
      dateLabel: "Event Day",
      startTime: "12:30",
      endTime: "13:30",
      activity: "Networking Buffet Lunch",
      durationMinutes: 60,
      assignedRole: "Catering Lead",
      location: "Courtyard Dining Zone",
      dependencies: ["day-4"],
      priority: "high",
      status: "pending",
    },
    {
      id: "day-6",
      phase: "event_day",
      dateLabel: "Event Day",
      startTime: "13:30",
      endTime: "15:30",
      activity: "2-Hour Rapid AI Build Sprint & Pitch Prep",
      durationMinutes: 120,
      assignedRole: "Tech Mentor Lead",
      location: "Innovation Labs",
      dependencies: ["day-5"],
      priority: "critical",
      status: "pending",
    },
    {
      id: "day-7",
      phase: "event_day",
      dateLabel: "Event Day",
      startTime: "15:45",
      endTime: "17:00",
      activity: "Final Jury Demos, Awards & Closing Ceremony",
      durationMinutes: 75,
      assignedRole: "Stage Coordinator",
      location: "Main Auditorium",
      dependencies: ["day-6"],
      priority: "critical",
      status: "pending",
    },
  ];

  const preEventTimeline: ScheduleItem[] = [
    {
      id: "pre-1",
      phase: "pre_event",
      dateLabel: `T-25 Days (${formatDateOffset(5)})`,
      startTime: "10:00",
      endTime: "12:00",
      activity: "Lock Auditorium Booking & Campus Permissions",
      durationMinutes: 120,
      assignedRole: "Event Director",
      location: "Admin Office",
      dependencies: [],
      priority: "critical",
      status: "completed",
    },
    {
      id: "pre-2",
      phase: "pre_event",
      dateLabel: `T-18 Days (${formatDateOffset(12)})`,
      startTime: "14:00",
      endTime: "16:00",
      activity: "Confirm Keynote Speakers & Catering Tasting",
      durationMinutes: 120,
      assignedRole: "Catering Lead",
      location: "Pune Campus",
      dependencies: ["pre-1"],
      priority: "high",
      status: "in_progress",
    },
    {
      id: "pre-3",
      phase: "pre_event",
      dateLabel: `T-7 Days (${formatDateOffset(23)})`,
      startTime: "11:00",
      endTime: "13:00",
      activity: "Network Load Test & Wi-Fi Access Point Audit",
      durationMinutes: 120,
      assignedRole: "IT & Network Lead",
      location: "Main Auditorium & Labs",
      dependencies: ["pre-1"],
      priority: "critical",
      status: "pending",
    },
    {
      id: "pre-4",
      phase: "pre_event",
      dateLabel: `T-1 Day (${formatDateOffset(29)})`,
      startTime: "15:00",
      endTime: "18:30",
      activity: "Stage Rigging, Banner Install & AV Dry Run",
      durationMinutes: 210,
      assignedRole: "Production Lead",
      location: "Main Auditorium",
      dependencies: ["pre-3"],
      priority: "critical",
      status: "pending",
    },
  ];

  const initialChecklist: ChecklistTask[] = [
    {
      id: "chk-1",
      title: "Sign campus auditorium & courtyard MOU",
      description: "Confirm capacity for 300 guests, wheelchair ramp access, and load-in hours.",
      category: "venue",
      priority: "critical",
      deadline: formatDateOffset(4),
      assignedRole: "Event Director",
      dependencies: [],
      completed: true,
    },
    {
      id: "chk-2",
      title: "Finalize catering headcount & dietary split",
      description: "Lock veg/non-veg buffet menu for 300 guests plus 15 speakers/crew.",
      category: "catering",
      priority: "critical",
      deadline: formatDateOffset(14),
      assignedRole: "Catering Lead",
      dependencies: ["chk-1"],
      completed: true,
    },
    {
      id: "chk-3",
      title: "Book PA sound system, 4 wireless mics & 4K projector",
      description: "Include backup HDMI switchers and extra mic batteries.",
      category: "logistics",
      priority: "high",
      deadline: formatDateOffset(16),
      assignedRole: "Production Lead",
      dependencies: ["chk-1"],
      completed: false,
    },
    {
      id: "chk-4",
      title: "Launch TechNova 2026 registration portal & QR passes",
      description: "Configure automated QR check-in tickets for 300 participants.",
      category: "marketing",
      priority: "high",
      deadline: formatDateOffset(10),
      assignedRole: "Marketing Lead",
      dependencies: [],
      completed: true,
    },
    {
      id: "chk-5",
      title: "Confirm 3 keynote speakers & collect slide decks",
      description: "Verify travel itinerary and run 15-min tech check beforehand.",
      category: "planning",
      priority: "critical",
      deadline: formatDateOffset(20),
      assignedRole: "Stage Coordinator",
      dependencies: [],
      completed: false,
    },
    {
      id: "chk-6",
      title: "Verify dedicated 500 Mbps Wi-Fi & 300 power sockets",
      description: "Test concurrent load across Innovation Labs and Main Auditorium.",
      category: "logistics",
      priority: "critical",
      deadline: formatDateOffset(23),
      assignedRole: "IT & Network Lead",
      dependencies: ["chk-1"],
      completed: false,
    },
    {
      id: "chk-7",
      title: "Print attendee lanyards, table numbers & directional signage",
      description: "Include accessible restroom and emergency exit indicators.",
      category: "marketing",
      priority: "medium",
      deadline: formatDateOffset(25),
      assignedRole: "Marketing Lead",
      dependencies: ["chk-4"],
      completed: false,
    },
    {
      id: "chk-8",
      title: "Conduct volunteer briefing & role allocation",
      description: "Assign 18 student volunteers across registration, stage, and catering.",
      category: "event_day",
      priority: "high",
      deadline: formatDateOffset(28),
      assignedRole: "Operations Lead",
      dependencies: ["chk-3"],
      completed: false,
    },
    {
      id: "chk-9",
      title: "Post-event feedback survey & sponsor report",
      description: "Send automated feedback form within 24 hours of closing.",
      category: "post_event",
      priority: "low",
      deadline: formatDateOffset(32),
      assignedRole: "Marketing Lead",
      dependencies: [],
      completed: false,
    },
  ];

  const initialWorkhorse: WorkhorseOutput = {
    preEventTimeline,
    eventDaySchedule: initialEventDaySchedule,
    budgetBreakdown: initialBudget,
    checklist: initialChecklist,
    resourceRequirements: [
      {
        id: "res-1",
        item: "300-seat Auditorium + Demo Stalls",
        quantity: "1 Main Hall + 12 Booths",
        category: "Venue",
        assignedRole: "Event Director",
        notes: "Ensure step-free ramp entry.",
      },
      {
        id: "res-2",
        item: "PA Audio Rig & Wireless Microphones",
        quantity: "1 Rig + 4 Mics",
        category: "AV Equipment",
        assignedRole: "Production Lead",
        notes: "Reserve spare AA batteries.",
      },
      {
        id: "res-3",
        item: "Power Distribution Strips (Surge Protected)",
        quantity: "40 Strips",
        category: "Electrical",
        assignedRole: "IT & Network Lead",
        notes: "For hackathon and robotics booths.",
      },
    ],
    contingencyPlans: [
      {
        id: "con-1",
        trigger: "Keynote speaker delayed or unable to join in person",
        severity: "high",
        immediateAction: "Switch to pre-tested Zoom/Meet live stream feed on main projector.",
        fallbackPlan: "Swap afternoon panel slot forward by 30 minutes.",
        ownerRole: "Stage Coordinator",
        estimatedBufferMinor: toMinorUnits(3000),
      },
    ],
    assumptions: [
      "Campus Wi-Fi infrastructure supports 300 concurrent devices without extra ISP lease.",
      "Catering vendor includes serving staff and biodegradable plates in per-plate rate.",
    ],
    revisionSummary: "Initial Workhorse execution plan (pre-audit).",
  };

  // CORRECTED WORKHORSE PLAN (after Devil's Advocate caught overrun, schedule conflict, missing backup power/first-aid)
  const correctedBudget: BudgetCategory[] = recalculateBudgetPercentages(
    [
      {
        id: "bud-venue",
        name: "Venue",
        allocatedMinor: toMinorUnits(42000),
        percentage: 21,
        estimatedActualMinor: toMinorUnits(41000),
        priority: "essential",
        explanation: "Main auditorium rental, courtyard stalls, and accessibility ramp setup.",
        locked: true,
      },
      {
        id: "bud-catering",
        name: "Catering",
        allocatedMinor: toMinorUnits(68000),
        percentage: 34,
        estimatedActualMinor: toMinorUnits(67000),
        priority: "essential",
        explanation: "Optimized buffet & hi-tea package at ₹226/guest for 300 attendees.",
        locked: false,
      },
      {
        id: "bud-decor",
        name: "Decoration",
        allocatedMinor: toMinorUnits(15000),
        percentage: 7.5,
        estimatedActualMinor: toMinorUnits(14500),
        priority: "medium",
        explanation: "Digital LED stage visuals replacing costly printed backdrops.",
        locked: false,
      },
      {
        id: "bud-equip",
        name: "Equipment",
        allocatedMinor: toMinorUnits(30000),
        percentage: 15,
        estimatedActualMinor: toMinorUnits(29500),
        priority: "essential",
        explanation: "PA audio, 4K projector, networking switches, and DG backup tie-in.",
        locked: false,
      },
      {
        id: "bud-marketing",
        name: "Marketing",
        allocatedMinor: toMinorUnits(13000),
        percentage: 6.5,
        estimatedActualMinor: toMinorUnits(12500),
        priority: "flexible",
        explanation: "Digital-first campus promotion + eco lanyards & QR badges.",
        locked: false,
      },
      {
        id: "bud-photo",
        name: "Photography",
        allocatedMinor: toMinorUnits(10000),
        percentage: 5,
        estimatedActualMinor: toMinorUnits(10000),
        priority: "medium",
        explanation: "1 lead photographer + campus media club coverage.",
        locked: false,
      },
      {
        id: "bud-staff",
        name: "Staffing",
        allocatedMinor: toMinorUnits(8000),
        percentage: 4,
        estimatedActualMinor: toMinorUnits(8000),
        priority: "high",
        explanation: "Volunteer kits, external AV tech, and dedicated first-aid responder.",
        locked: false,
      },
      {
        id: "bud-reserve",
        name: "Emergency Reserve",
        allocatedMinor: toMinorUnits(14000),
        percentage: 7,
        estimatedActualMinor: toMinorUnits(0),
        priority: "essential",
        explanation: "7% ring-fenced contingency reserve for power, weather, or extra guests.",
        locked: true,
      },
    ],
    input.totalBudgetMinor
  ); // Exact sum: 42k+68k+15k+30k+13k+10k+8k+14k = ₹2,00,000!

  const correctedEventDaySchedule: ScheduleItem[] = [
    initialEventDaySchedule[0],
    initialEventDaySchedule[1],
    {
      ...initialEventDaySchedule[2],
      startTime: "09:45",
      endTime: "10:45",
    },
    {
      ...initialEventDaySchedule[3],
      startTime: "11:00",
      endTime: "12:15",
      durationMinutes: 75,
      assignedRole: "Expo Track Lead",
      location: "Courtyard Pavilion",
      dependencies: ["day-3"],
      notes:
        "RESOLVED: Moved to Courtyard Pavilion under Expo Track Lead with 15-min transition buffer after Keynote.",
    },
    {
      ...initialEventDaySchedule[4],
      startTime: "12:30",
      endTime: "13:30",
      notes: "15-min buffer after Expo Briefing; dual-queue buffet flow for 300 guests.",
    },
    {
      ...initialEventDaySchedule[5],
      startTime: "13:45",
      endTime: "15:45",
      notes: "15-min post-lunch transition buffer.",
    },
    {
      ...initialEventDaySchedule[6],
      startTime: "16:00",
      endTime: "17:00",
      durationMinutes: 60,
      notes: "Includes 15-min jury tally buffer; wrap up cleanly at 17:00 (8-hr window).",
    },
  ];

  const correctedChecklist: ChecklistTask[] = [
    ...initialChecklist,
    {
      id: "chk-10",
      title: "Book campus DG backup generator & UPS for stage + Wi-Fi",
      description:
        "Added per Devil's Advocate audit: prevent blackout across 300-guest hackathon & keynote.",
      category: "logistics",
      priority: "critical",
      deadline: formatDateOffset(18),
      assignedRole: "Production Lead",
      dependencies: ["chk-3"],
      completed: false,
    },
    {
      id: "chk-11",
      title: "Set up First-Aid station & verify fire/emergency exit plan",
      description:
        "Added per Devil's Advocate audit: stock medical kit, assign safety marshal, inspect exit signage.",
      category: "event_day",
      priority: "high",
      deadline: formatDateOffset(26),
      assignedRole: "Operations Lead",
      dependencies: ["chk-1"],
      completed: false,
    },
    {
      id: "chk-12",
      title: "Reserve rain-proof courtyard canopy tarps (weather fallback)",
      description:
        "Added per Devil's Advocate audit: protect lunch and robotics stalls if rain occurs.",
      category: "venue",
      priority: "high",
      deadline: formatDateOffset(22),
      assignedRole: "Event Director",
      dependencies: ["chk-1"],
      completed: false,
    },
  ];

  const correctedWorkhorse: WorkhorseOutput = {
    preEventTimeline,
    eventDaySchedule: correctedEventDaySchedule,
    budgetBreakdown: correctedBudget,
    checklist: correctedChecklist,
    resourceRequirements: [
      ...initialWorkhorse.resourceRequirements,
      {
        id: "res-4",
        item: "30kVA Backup Diesel Generator + Online UPS",
        quantity: "1 DG + 2 UPS",
        category: "Power & Safety",
        assignedRole: "Production Lead",
        notes: "Auto-transfer within 15 seconds for stage & network rack.",
      },
      {
        id: "res-5",
        item: "First-Aid Kit & Fire Extinguisher Check",
        quantity: "2 Kits + 4 Extinguishers",
        category: "Safety",
        assignedRole: "Operations Lead",
        notes: "Positioned at Auditorium foyer and Courtyard.",
      },
    ],
    contingencyPlans: [
      initialWorkhorse.contingencyPlans[0],
      {
        id: "con-2",
        trigger: "Sudden power outage or grid voltage drop",
        severity: "critical",
        immediateAction: "Trigger campus DG backup and keep stage router on dedicated UPS.",
        fallbackPlan: "Pause high-draw lighting; run battery-powered acoustic announcement.",
        ownerRole: "Production Lead",
        estimatedBufferMinor: toMinorUnits(6000),
      },
      {
        id: "con-3",
        trigger: "Heavy rain impacting courtyard lunch or demo expo",
        severity: "high",
        immediateAction: "Deploy covered atrium lobby and seminar rooms B1–B2 for dining/booths.",
        fallbackPlan: "Stagger lunch into two 30-min indoor batches (150 guests each).",
        ownerRole: "Event Director",
        estimatedBufferMinor: toMinorUnits(5000),
      },
    ],
    assumptions: [
      "Campus backup generator fuel for 4 hours is covered under contingency buffer.",
      "Catering supports staggered indoor service if rain protocol triggers.",
    ],
    revisionSummary:
      "Resolved ₹18,000 budget overrun, carved out ₹14,000 (7%) Emergency Reserve, eliminated Auditorium/Stage Coordinator overlap by moving Expo Briefing to Courtyard Pavilion at 11:00, and added backup power, first-aid safety, and rain canopy tasks.",
  };

  const initialIssues = [
    {
      id: "iss-1",
      title: "₹18,000 Budget Overrun & Missing Emergency Reserve",
      severity: "critical" as const,
      affectedSection: "budget" as const,
      whatWasWrong:
        "Allocated ₹2,18,000 across 7 categories against a ₹2,00,000 ceiling with ₹0 Emergency Reserve.",
      whyItMattered:
        "Guaranteed overspend before event day with zero buffer for last-minute AV or guest spikes.",
      recommendedCorrection:
        "Trim flexible decoration, marketing, and catering unit costs by ₹32,000 total to fit ₹2,00,000 and fund a 7% (₹14,000) Emergency Reserve.",
      whatWasChanged:
        "Reduced Decoration (-₹7,000), Marketing (-₹8,000), Catering (-₹10,000), Venue/Equipment/Photo (-₹7,000) and added ₹14,000 Emergency Reserve. Exact total: ₹2,00,000.",
      resolved: true,
    },
    {
      id: "iss-2",
      title: "Double-Booked Main Auditorium & Stage Coordinator",
      severity: "critical" as const,
      affectedSection: "schedule" as const,
      whatWasWrong:
        "Opening Keynote (09:45–10:45) and Robotics Expo Briefing (10:30–12:00) overlapped by 15 minutes in Main Auditorium under the same Stage Coordinator.",
      whyItMattered:
        "Impossible for one coordinator and single hall to host two simultaneous sessions without derailing the keynote.",
      recommendedCorrection:
        "Reschedule Expo Briefing to 11:00–12:15 in Courtyard Pavilion under a dedicated Expo Track Lead with a 15-min transition buffer.",
      whatWasChanged:
        "Shifted Robotics Expo Briefing to 11:00–12:15 in Courtyard Pavilion, assigned Expo Track Lead, and enforced 15-min buffers between all Main Auditorium blocks.",
      resolved: true,
    },
    {
      id: "iss-3",
      title: "Missing Power Backup, First-Aid & Weather Contingencies",
      severity: "high" as const,
      affectedSection: "safety" as const,
      whatWasWrong:
        "Only 1 contingency plan existed (speaker delay); no DG power backup, medical first-aid station, or rain shelter task for courtyard dining.",
      whyItMattered:
        "A 300-guest tech fest relies heavily on continuous Wi-Fi/power and outdoor courtyard catering.",
      recommendedCorrection:
        "Add DG/UPS power contingency, First-Aid safety marshal task, and rain-proof indoor fallback plan.",
      whatWasChanged:
        "Added 2 new contingency plans (Power Outage + Heavy Rain) and 3 safety/logistics checklist tasks (chk-10, chk-11, chk-12).",
      resolved: true,
    },
  ];

  const mastermind = {
    eventSummary:
      "TechNova 2026 is an 8-hour, 300-attendee college technology fest in Pune combining an AI keynote, hardware/robotics expo, and a rapid 2-hour build sprint within a ₹2,00,000 budget.",
    planningStrategy:
      "Prioritize reliable venue AV, high-throughput catering for 300 guests, and high-density Wi-Fi/power while keeping flexible decor/print spend lean to protect a 7% emergency reserve.",
    taskAssignments: [
      {
        id: "ta-1",
        title: "Lock Auditorium, Courtyard & Accessibility",
        objective: "Secure venue MOU with wheelchair ramp and dual-zone capacity.",
        priority: "critical" as const,
        category: "venue" as const,
        dependsOn: [],
      },
      {
        id: "ta-2",
        title: "Optimize 300-Guest Catering Flow",
        objective: "Design dual-line buffet and hi-tea within ~34% of total budget.",
        priority: "critical" as const,
        category: "catering" as const,
        dependsOn: ["ta-1"],
      },
      {
        id: "ta-3",
        title: "Engineer Power, Wi-Fi & AV Redundancy",
        objective: "Provision 40 power strips, 500 Mbps Wi-Fi, and DG/UPS backup.",
        priority: "critical" as const,
        category: "logistics" as const,
        dependsOn: ["ta-1"],
      },
      {
        id: "ta-4",
        title: "Run Digital QR Registration & Volunteer Ops",
        objective: "Eliminate check-in queues for 300 attendees in 45 minutes.",
        priority: "high" as const,
        category: "marketing" as const,
        dependsOn: [],
      },
    ],
    budgetCategories: [
      {
        name: "Catering",
        targetPercentage: 34,
        priority: "essential" as const,
        rationale: "300 guests for full-day lunch and hi-tea.",
      },
      {
        name: "Venue",
        targetPercentage: 21,
        priority: "essential" as const,
        rationale: "Auditorium + courtyard stalls.",
      },
      {
        name: "Equipment",
        targetPercentage: 15,
        priority: "essential" as const,
        rationale: "PA audio, projection, networking, power backup.",
      },
      {
        name: "Decoration",
        targetPercentage: 7.5,
        priority: "medium" as const,
        rationale: "Digital LED visuals and directional signage.",
      },
      {
        name: "Marketing",
        targetPercentage: 6.5,
        priority: "flexible" as const,
        rationale: "QR badges and campus digital outreach.",
      },
      {
        name: "Photography",
        targetPercentage: 5,
        priority: "medium" as const,
        rationale: "Aftermovie & speaker highlights.",
      },
      {
        name: "Staffing",
        targetPercentage: 4,
        priority: "high" as const,
        rationale: "AV engineer, volunteers, first-aid support.",
      },
      {
        name: "Emergency Reserve",
        targetPercentage: 7,
        priority: "essential" as const,
        rationale: "Mandatory risk buffer.",
      },
    ],
    milestones: [
      {
        id: "ms-1",
        title: "Venue & Core Vendors Locked",
        targetDaysBeforeEvent: 20,
        deliverable: "Signed auditorium MOU and catering deposit.",
      },
      {
        id: "ms-2",
        title: "Registrations Hit 300 Cap",
        targetDaysBeforeEvent: 10,
        deliverable: "QR passes issued and dietary count frozen.",
      },
      {
        id: "ms-3",
        title: "Full Technical & Safety Rehearsal",
        targetDaysBeforeEvent: 1,
        deliverable: "AV, Wi-Fi load, DG backup, and volunteer stations verified.",
      },
    ],
    dependencies: [
      "Auditorium booking must precede AV/Wi-Fi load testing.",
      "Registration lock precedes final catering headcount.",
    ],
    constraints: [
      "Hard ₹2,00,000 total budget ceiling.",
      "8-hour execution window (09:00–17:00) for 300 guests.",
    ],
    assumptions: [
      "18 student volunteers available on event day.",
      "Campus auditorium has existing stage seating for 300.",
    ],
    initialRisks: [
      "Wi-Fi saturation during concurrent hackathon sprint.",
      "Lunch queue bottlenecks for 300 attendees.",
      "Outdoor courtyard rain disruption.",
    ],
  };

  const initialAudit = {
    approved: false,
    qualityScore: 58,
    issues: initialIssues.map((i) => ({ ...i, resolved: false, whatWasChanged: undefined })),
    riskAssessment: [
      {
        id: "risk-1",
        title: "Budget Overrun & Zero Contingency Buffer",
        category: "Financial",
        severity: "critical" as const,
        likelihood: "high" as const,
        impact: "₹18,000 shortfall forces last-minute cuts to catering or AV.",
        mitigation: "Rebalance flexible categories and ring-fence 7% Emergency Reserve.",
      },
      {
        id: "risk-2",
        title: "Stage & Coordinator Scheduling Collision",
        category: "Operational",
        severity: "critical" as const,
        likelihood: "high" as const,
        impact: "Keynote cut short or expo delayed by 45+ minutes.",
        mitigation: "Separate halls and assign independent Expo Track Lead.",
      },
      {
        id: "risk-3",
        title: "Power / Wi-Fi Outage During Live Sprint",
        category: "Technical",
        severity: "high" as const,
        likelihood: "medium" as const,
        impact: "300 builders lose connectivity and demo stage goes dark.",
        mitigation: "Dedicated DG backup + UPS on stage router and AV rack.",
      },
      {
        id: "risk-4",
        title: "Courtyard Rain During Lunch & Expo",
        category: "Weather",
        severity: "medium" as const,
        likelihood: "medium" as const,
        impact: "Buffet service and robotics hardware exposed to moisture.",
        mitigation: "Pre-book indoor Atrium + seminar rooms B1-B2 as rain fallback.",
      },
    ],
    unresolvedAssumptions: [
      "Confirm whether campus security permits external catering vehicles inside Gate 2.",
    ],
    auditSummary:
      "Rejected initial plan (Score 58/100): detected ₹18,000 budget overrun, 0% emergency reserve, Main Auditorium overlap at 10:30, and missing power/safety contingencies.",
  };

  const finalAudit = {
    approved: true,
    qualityScore: 94,
    issues: initialIssues,
    riskAssessment: initialAudit.riskAssessment,
    unresolvedAssumptions: initialAudit.unresolvedAssumptions,
    auditSummary:
      "Approved after Revision Cycle #1 (Score 94/100): budget balanced exactly at ₹2,00,000 with 7% Emergency Reserve, schedule overlap eliminated with 15-min buffers, and power/medical/weather safeguards added.",
  };

  const baseTime = Date.now() - 120_000;
  const activities = [
    {
      id: "demo-act-1",
      timestamp: new Date(baseTime).toISOString(),
      agent: "mastermind" as const,
      status: "completed" as const,
      action: "Analyzed TechNova 2026 & assigned 4 strategic workstreams",
      detail:
        "Decomposed 300-guest college tech fest across 8 budget categories and 3 pre-event milestones.",
      isDemo: true,
    },
    {
      id: "demo-act-2",
      timestamp: new Date(baseTime + 15_000).toISOString(),
      agent: "workhorse" as const,
      status: "completed" as const,
      action: "Generated initial budget, schedule & 9 checklist tasks",
      detail:
        "Produced initial 7-category budget and 7-session event-day schedule for Pune campus.",
      revisionCycle: 0,
      isDemo: true,
    },
    {
      id: "demo-act-3",
      timestamp: new Date(baseTime + 30_000).toISOString(),
      agent: "devils_advocate" as const,
      status: "warning" as const,
      action: "Rejected initial plan — 3 critical/high issues found (58/100)",
      detail:
        "Detected ₹18,000 budget overrun, ₹0 reserve, 10:30 Auditorium overlap, and missing DG/first-aid tasks.",
      issuesDetected: 3,
      revisionCycle: 0,
      isDemo: true,
    },
    {
      id: "demo-act-4",
      timestamp: new Date(baseTime + 55_000).toISOString(),
      agent: "workhorse" as const,
      status: "completed" as const,
      action: "Revised plan (Cycle 1/2) — resolved all 3 flagged gaps",
      detail:
        "Rebalanced budget to ₹2,00,000 with 7% Emergency Reserve, moved Expo to Courtyard at 11:00, added 3 safety tasks.",
      revisionCycle: 1,
      isDemo: true,
    },
    {
      id: "demo-act-5",
      timestamp: new Date(baseTime + 75_000).toISOString(),
      agent: "devils_advocate" as const,
      status: "completed" as const,
      action: "Approved revised plan (Score 94/100)",
      detail:
        "Verified zero arithmetic discrepancies, zero role/hall overlaps, and 3 actionable contingencies.",
      issuesDetected: 0,
      revisionCycle: 1,
      isDemo: true,
    },
  ];

  const readinessScore = calculateReadinessScore({
    plan: correctedWorkhorse,
    input,
    unresolvedIssues: finalAudit.issues,
    workflowStatus: "Approved",
  });

  return {
    id: "demo-technova-2026",
    createdAt: nowIso,
    updatedAt: nowIso,
    isDemo: true,
    input,
    currentPlan: correctedWorkhorse,
    initialPlanSnapshot: initialWorkhorse,
    agentMeta: {
      mastermind,
      initialAudit,
      finalAudit,
      auditHistory: [
        {
          cycle: 0,
          timestamp: new Date(baseTime + 30_000).toISOString(),
          qualityScoreBefore: 58,
          qualityScoreAfter: 58,
          issuesIdentified: initialAudit.issues,
          issuesResolvedCount: 0,
          revisionNotes: initialAudit.auditSummary,
          deterministicChecksPassed: false,
          deterministicFindings: [
            "Budget overrun detected: allocated 218000 exceeds total budget 200000.",
            "Emergency reserve is 0% (recommended minimum: 5%).",
            'Role "Stage Coordinator" is double-booked between Opening Keynote and Robotics Demo Expo Briefing.',
          ],
        },
        {
          cycle: 1,
          timestamp: new Date(baseTime + 75_000).toISOString(),
          qualityScoreBefore: 58,
          qualityScoreAfter: 94,
          issuesIdentified: finalAudit.issues,
          issuesResolvedCount: 3,
          revisionNotes: correctedWorkhorse.revisionSummary,
          deterministicChecksPassed: true,
          deterministicFindings: [],
        },
      ],
      activities,
      workflowStatus: "Approved",
      revisionCount: 1,
    },
    readinessScore,
  };
}

export const DISASTER_PRESETS: Array<{
  id: DisasterPresetId;
  title: string;
  subtitle: string;
  severityHint: "critical" | "high" | "medium";
}> = [
  {
    id: "heavy_rain",
    title: "Heavy Rain & Storm",
    subtitle: "Outdoor dining, stalls & transit impacted",
    severityHint: "high",
  },
  {
    id: "vendor_cancellation",
    title: "Key Vendor Cancellation",
    subtitle: "Primary AV or catering partner pulls out 48h prior",
    severityHint: "critical",
  },
  {
    id: "budget_cut_20",
    title: "Budget Reduced by 20%",
    subtitle: "Sponsor drop forces immediate cost compression",
    severityHint: "high",
  },
  {
    id: "guests_plus_30",
    title: "Guest Count +30%",
    subtitle: "Surprise RSVPs strain seating, food & check-in",
    severityHint: "high",
  },
  {
    id: "power_failure",
    title: "Power Grid Failure",
    subtitle: "Main utility outage hits stage, AV & Wi-Fi",
    severityHint: "critical",
  },
  {
    id: "venue_unavailable",
    title: "Primary Venue Unavailable",
    subtitle: "Emergency hall closure requires rapid relocation",
    severityHint: "critical",
  },
  {
    id: "catering_shortage",
    title: "Catering 25% Shortage",
    subtitle: "Food supply falls short during peak lunch hour",
    severityHint: "high",
  },
  {
    id: "delayed_2_hours",
    title: "Event Delayed by 2 Hours",
    subtitle: "Morning transit / VIP delay shifts entire run-of-show",
    severityHint: "medium",
  },
];

export function buildDemoDisasterSimulation(
  eventPlan: EventPlan,
  scenario: DisasterScenario
): DisasterSimulationResult {
  const { input, currentPlan } = eventPlan;
  const budget = currentPlan.budgetBreakdown;
  const sched = currentPlan.eventDaySchedule;

  const shiftTime = (hhmm: string, addMinutes: number) => {
    const [h, m] = hhmm.split(":").map(Number);
    const total = h * 60 + m + addMinutes;
    const nh = Math.floor(((total % 1440) + 1440) % 1440 / 60);
    const nm = ((total % 1440) + 1440) % 1440 % 60;
    return `${String(nh).padStart(2, "0")}:${String(nm).padStart(2, "0")}`;
  };

  let additionalCostMajor = 12000;
  let riskSeverity: DisasterSimulationResult["riskSeverity"] = "high";
  let affectedSummary: string[] = [];
  let scheduleImpact = "";
  let recoveryActionPlan: string[] = [];
  let alternativeArrangements: string[] = [];
  let revisedSchedule = sched.map((s) => ({ ...s }));
  let revisedBudget = budget.map((b) => ({ ...b }));
  const newEmergencyTasks: ChecklistTask[] = [];

  switch (scenario.presetId) {
    case "heavy_rain": {
      additionalCostMajor = 11500;
      riskSeverity = "high";
      affectedSummary = [
        "Courtyard Pavilion Robotics Demo Expo (11:00) exposed to water damage.",
        "Courtyard Dining Zone lunch queue (12:30) requires indoor relocation.",
        "Attendee arrival may lag by 15–20 minutes due to Pune traffic.",
      ];
      scheduleImpact =
        "Relocates Courtyard sessions indoors into Atrium Lobby & Seminar Rooms B1–B2; staggers lunch into two 30-min batches.";
      recoveryActionPlan = [
        "Activate pre-reserved indoor Atrium Lobby + Rooms B1–B2 4 hours prior.",
        "Deploy covered walkway tarps between Main Auditorium and Atrium.",
        "Split 300-guest lunch into Batch A (12:30–13:00) and Batch B (13:00–13:30).",
        "Cover all outdoor power distribution strips with waterproof enclosures.",
      ];
      alternativeArrangements = [
        "Move Robotics Demo booths into Auditorium Foyer & Rooms B1–B2.",
        "Use ₹11,500 from ₹14,000 Emergency Reserve for waterproof canopies & mats.",
      ];
      revisedSchedule = sched.map((s) =>
        s.location.toLowerCase().includes("courtyard")
          ? {
              ...s,
              location: "Atrium & Seminar Hall B1 (Indoor Rain Fallback)",
              notes: "[Simulated Recovery] Relocated indoors due to heavy rain.",
            }
          : s
      );
      newEmergencyTasks.push({
        id: "sim-rain-1",
        title: "Deploy waterproof cable mats & Atrium booth layout",
        description: "Re-map 12 robotics stalls indoors and verify dry power routing.",
        category: "logistics",
        priority: "critical",
        deadline: input.eventDate,
        assignedRole: "Operations Lead",
        dependencies: [],
        completed: false,
      });
      break;
    }

    case "budget_cut_20": {
      additionalCostMajor = 0;
      riskSeverity = "high";
      const targetBudget = Math.round(input.totalBudgetMinor * 0.8);
      affectedSummary = [
        `Total budget shrinks by 20% from ₹2,00,000 to ₹1,60,000 (-₹40,000).`,
        "Decoration, Marketing, and Catering unit spend must absorb compression.",
        "Emergency Reserve adjusted to ₹10,000 (6.25% of compressed budget).",
      ];
      scheduleImpact =
        "No session cancellations needed; swap hot multi-course lunch for streamlined boxed gourmet meal + hi-tea.";
      recoveryActionPlan = [
        "Switch physical decor & printed banners to digital projector slides (-₹9,000).",
        "Negotiate single-entree combo meal box at ₹175/guest instead of ₹226 (-₹15,500).",
        "Use student media club in-house photography (-₹7,000).",
        "Trim printed swag & move certificates 100% digital (-₹8,500).",
      ];
      alternativeArrangements = [
        "Pitch 1 local tech sponsor for ₹25,000 meal co-branding.",
        "Retain ₹10,000 Emergency Reserve despite 20% budget cut.",
      ];
      revisedBudget = recalculateBudgetPercentages(
        budget.map((b) => {
          const factors: Record<string, number> = {
            Venue: 0.95,
            Catering: 0.77,
            Decoration: 0.4,
            Equipment: 0.9,
            Marketing: 0.4,
            Photography: 0.3,
            Staffing: 0.9,
            "Emergency Reserve": 0.72,
          };
          const f = factors[b.name] ?? 0.8;
          return {
            ...b,
            allocatedMinor: Math.round(b.allocatedMinor * f),
            explanation: `[20% Cut Recovery] ${b.explanation}`,
          };
        }),
        targetBudget
      );
      newEmergencyTasks.push({
        id: "sim-cut-1",
        title: "Renegotiate catering menu to ₹175/plate combo",
        description: "Lock compressed menu to save ₹15,500 without lowering guest count.",
        category: "catering",
        priority: "critical",
        deadline: input.eventDate,
        assignedRole: "Catering Lead",
        dependencies: [],
        completed: false,
      });
      break;
    }

    case "guests_plus_30": {
      additionalCostMajor = 28500;
      riskSeverity = "high";
      affectedSummary = [
        "Guest count rises 30% from 300 to 390 (+90 attendees).",
        "Auditorium seating (300 capacity) hits overflow; requires 90-seat live-stream overflow room.",
        "Catering requires +90 plates (~₹20,400) + extra badges/Wi-Fi capacity (~₹8,100).",
      ];
      scheduleImpact =
        "Adds dual-zone check-in desks and staggered lunch windows; live-stream keynote to Seminar Hall B1.";
      recoveryActionPlan = [
        "Open Seminar Hall B1 with low-latency HDMI stream for 90 overflow guests.",
        "Add 90 extra catering meals via standby clause (+₹20,400).",
        "Open 2 additional QR check-in lanes at Atrium Lobby.",
        "Split Innovation Lab sprint into 2 adjacent rooms to prevent crowding.",
      ];
      alternativeArrangements = [
        "Draw ₹14,000 from Emergency Reserve; cover remaining ₹14,500 via late-bird ticket fee (₹200 × 90 = ₹18,000).",
      ];
      revisedBudget = recalculateBudgetPercentages(
        budget.map((b) =>
          b.name === "Catering"
            ? {
                ...b,
                allocatedMinor: b.allocatedMinor + toMinorUnits(20400),
                explanation: "[+30% Guests] Scaled from 300 to 390 plates.",
              }
            : b.name === "Marketing"
              ? {
                  ...b,
                  allocatedMinor: b.allocatedMinor + toMinorUnits(4100),
                  explanation: "[+30% Guests] Extra QR badges & signage.",
                }
              : b
        ),
        input.totalBudgetMinor
      );
      newEmergencyTasks.push({
        id: "sim-guests-1",
        title: "Configure 90-seat live-stream overflow room in Hall B1",
        description: "Route keynote AV feed and assign 2 extra registration volunteers.",
        category: "venue",
        priority: "critical",
        deadline: input.eventDate,
        assignedRole: "Production Lead",
        dependencies: [],
        completed: false,
      });
      break;
    }

    case "power_failure": {
      additionalCostMajor = 8500;
      riskSeverity = "critical";
      affectedSummary = [
        "Main Auditorium AV, projector, and Innovation Lab Wi-Fi routers lose grid power.",
        "2-Hour Rapid AI Build Sprint faces immediate disruption without backup power.",
      ];
      scheduleImpact =
        "5-minute switchover window during DG startup; keynote slides switch to local laptop + UPS audio.";
      recoveryActionPlan = [
        "Trigger 30kVA campus DG set within 60 seconds (UPS keeps stage router alive).",
        "Prioritize essential circuits: Stage Audio, Projector, Network Rack, Emergency Lights.",
        "Direct builders in Innovation Labs to run on laptop batteries + power banks for 15 mins during load balancing.",
      ];
      alternativeArrangements = [
        "Keep battery-powered Bluetooth PA speaker ready at podium.",
        "Allocate ₹8,500 from Emergency Reserve for extra DG diesel & 2kVA UPS rental.",
      ];
      newEmergencyTasks.push({
        id: "sim-pwr-1",
        title: "Verify DG fuel tank & UPS auto-failover 24h before doors open",
        description: "Test live grid cutoff drill with Production Lead.",
        category: "logistics",
        priority: "critical",
        deadline: input.eventDate,
        assignedRole: "Production Lead",
        dependencies: [],
        completed: false,
      });
      break;
    }

    case "delayed_2_hours": {
      additionalCostMajor = 4000;
      riskSeverity = "medium";
      affectedSummary = [
        "Morning start shifts from 09:00 to 11:00 (+120 minutes).",
        "Lunch compresses to 45 mins and Build Sprint tightens from 120 to 90 mins to finish by 18:15.",
      ];
      scheduleImpact =
        "Entire Event-Day schedule shifts +2 hours with streamlined 45-min lunch & 90-min sprint.",
      recoveryActionPlan = [
        "Broadcast instant SMS/WhatsApp schedule update to all 300 registered attendees.",
        "Serve light tea/biscuits at 11:00 arrival so attendees stay energized until 13:15 lunch.",
        "Trim Build Sprint from 120 to 90 minutes and Jury Q&A to 3 mins/team.",
      ];
      alternativeArrangements = [
        "Extend auditorium booking by 75 mins (17:00 → 18:15) using ₹4,000 from Emergency Reserve.",
      ];
      revisedSchedule = sched.map((s) => ({
        ...s,
        startTime: shiftTime(s.startTime, 120),
        endTime: shiftTime(s.endTime, 120),
        notes: `[Delayed +2h Recovery] Shifted from ${s.startTime}–${s.endTime}.`,
      }));
      newEmergencyTasks.push({
        id: "sim-delay-1",
        title: "Send updated 11:00 arrival alert & revise catering service clock",
        description: "Notify all 300 guests and push hot lunch service to 13:15.",
        category: "event_day",
        priority: "critical",
        deadline: input.eventDate,
        assignedRole: "Operations Lead",
        dependencies: [],
        completed: false,
      });
      break;
    }

    default: {
      const label = scenario.customDescription || scenario.title;
      additionalCostMajor = 14000;
      riskSeverity = "high";
      affectedSummary = [
        `Scenario "${label}" impacts primary vendor logistics and event-day run-of-show.`,
        "Requires activating backup vendor roster and drawing from the ₹14,000 Emergency Reserve.",
      ];
      scheduleImpact =
        "Introduces 30-minute transition buffer on affected sessions while protecting keynote and finals.";
      recoveryActionPlan = [
        "Convene 10-minute incident huddle with Event Director, Production Lead, and Catering Lead.",
        "Activate standby vendor / venue agreement listed in Contingency Plans.",
        "Release up to ₹14,000 from ring-fenced Emergency Reserve upon Event Director sign-off.",
        "Communicate revised room/time updates via QR pass portal & WhatsApp broadcast.",
      ];
      alternativeArrangements = [
        "Deploy modular indoor/hybrid fallback without cancelling core keynote or awards.",
      ];
      newEmergencyTasks.push({
        id: "sim-custom-1",
        title: `Execute recovery drill for: ${scenario.title}`,
        description: `Assign owner to verify backup vendor/venue readiness for "${label}".`,
        category: "planning",
        priority: "critical",
        deadline: input.eventDate,
        assignedRole: "Event Director",
        dependencies: [],
        completed: false,
      });
      break;
    }
  }

  const additionalCostMinor = toMinorUnits(additionalCostMajor);
  const simulatedPlan: WorkhorseOutput = {
    ...currentPlan,
    budgetBreakdown: revisedBudget,
    eventDaySchedule: revisedSchedule,
    checklist: [...newEmergencyTasks, ...currentPlan.checklist],
  };

  const updatedScore = calculateReadinessScore({
    plan: simulatedPlan,
    input,
    unresolvedIssues: eventPlan.agentMeta.finalAudit.issues,
    workflowStatus: eventPlan.agentMeta.workflowStatus,
  });

  return {
    id: `demo-sim-${scenario.presetId}-${Date.now()}`,
    scenario,
    createdAt: new Date().toISOString(),
    isDemo: true,
    riskSeverity,
    estimatedAdditionalCostMinor: additionalCostMinor,
    affectedTaskIds: currentPlan.checklist.slice(0, 3).map((t) => t.id),
    affectedScheduleIds: sched.slice(2, 5).map((s) => s.id),
    affectedSummary,
    scheduleImpact,
    recoveryActionPlan,
    alternativeArrangements,
    newEmergencyTasks,
    revisedBudgetBreakdown: revisedBudget,
    revisedEventDaySchedule: revisedSchedule,
    originalReadinessScore: eventPlan.readinessScore.total,
    updatedReadinessScore: updatedScore.total,
    summaryComparison: {
      originalBudgetMinor: input.totalBudgetMinor,
      simulatedRequiredMinor:
        scenario.presetId === "budget_cut_20"
          ? Math.round(input.totalBudgetMinor * 0.8)
          : input.totalBudgetMinor + additionalCostMinor,
      originalConflicts: 0,
      simulatedScheduleShifts: revisedSchedule.filter(
        (s, i) => s.startTime !== sched[i]?.startTime || s.location !== sched[i]?.location
      ).length,
    },
  };
}
