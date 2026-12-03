import type { WalkthroughDefinition } from "@/app/lib/walkthroughs/types";

export const REGISTER_NEW_PATIENT_WALKTHROUGH: WalkthroughDefinition = {
  id: "register-new-patient",
  title: "Register a New Patient",
  category: "patient-management",
  keywords: [
    "register",
    "new patient",
    "add patient",
    "create patient",
    "onboarding",
    "demographics",
    "fhir patient",
  ],
  description:
    "Step-by-step interactive guide to registering a new HL7 FHIR R4 patient from the practitioner dashboard.",
  steps: [
    {
      id: "open-register-modal",
      route: "/",
      selector: '[data-guide="register-patient-btn"]',
      title: "Open Patient Registration",
      description:
        "Click Register New Patient to open the HL7 FHIR R4 patient registration modal.",
      advanceOn: "click",
      side: "bottom",
      align: "end",
    },
    {
      id: "enter-given-name",
      selector: '[data-guide="patient-given-name"]',
      title: "Enter Given Name",
      description:
        "Type the patient's first and middle names. Multiple names are automatically split into FHIR HumanName.given[].",
      advanceOn: "next",
      side: "bottom",
      align: "start",
    },
    {
      id: "enter-family-name",
      selector: '[data-guide="patient-family-name"]',
      title: "Enter Family Name",
      description:
        "Enter the patient's legal surname (mapped to FHIR HumanName.family).",
      advanceOn: "next",
      side: "bottom",
      align: "start",
    },
    {
      id: "select-gender",
      selector: '[data-guide="patient-gender"]',
      title: "Select Administrative Gender",
      description:
        "Choose the patient's HL7 FHIR R4 administrative gender (male, female, other, or unknown).",
      advanceOn: "next",
      side: "top",
      align: "start",
    },
    {
      id: "enter-birth-date",
      selector: '[data-guide="patient-birth-date"]',
      title: "Set Date of Birth",
      description:
        "Pick a valid calendar date in the past. Future dates are automatically blocked by validation.",
      advanceOn: "next",
      side: "top",
      align: "start",
    },
    {
      id: "submit-patient-form",
      selector: '[data-guide="patient-submit-btn"]',
      title: "Create Patient Record",
      description:
        "Click Create Patient to validate the form and save the new Patient resource to the FHIR R4 server.",
      advanceOn: "submit",
      side: "top",
      align: "end",
    },
  ],
};

export const SEARCH_AND_FILTER_PATIENTS_WALKTHROUGH: WalkthroughDefinition = {
  id: "search-and-filter-patients",
  title: "Search & Filter Patients",
  category: "patient-management",
  keywords: [
    "search patient",
    "find patient",
    "filter",
    "gender",
    "directory",
    "patient list",
    "lookup",
  ],
  description:
    "Learn how to search the FHIR R4 patient directory by name and filter records by status or gender.",
  steps: [
    {
      id: "patients-search",
      route: "/patients",
      selector: '[data-guide="patients-search-input"]',
      title: "Search by Patient Name",
      description:
        "Type any part of a patient's given or family name to query the FHIR R4 server in real time.",
      advanceOn: "next",
      side: "bottom",
      align: "end",
    },
    {
      id: "patients-filters",
      selector: '[data-guide="patients-filter-tabs"]',
      title: "Filter by Status & Gender",
      description:
        "Use these pill tabs to narrow the directory to Active, Male, Female, or Other / Unknown patients.",
      advanceOn: "next",
      side: "bottom",
      align: "start",
    },
    {
      id: "patients-table-overview",
      selector: '[data-guide="patients-table"]',
      title: "Browse & Manage Records",
      description:
        "Review demographics, profile completeness, and click Edit or View on any patient row.",
      advanceOn: "next",
      side: "top",
      align: "center",
    },
  ],
};

export const REVIEW_PATIENT_VITALS_WALKTHROUGH: WalkthroughDefinition = {
  id: "review-patient-vitals-and-chart",
  title: "Review Patient Vitals & Chart",
  category: "clinical-review",
  keywords: [
    "vitals",
    "blood pressure",
    "heart rate",
    "chart",
    "conditions",
    "medications",
    "medical history",
    "patient details",
    "table view",
  ],
  description:
    "Open a patient's clinical chart to inspect vital sign trends, conditions, and active medications.",
  steps: [
    {
      id: "open-patient-chart",
      route: "/patients",
      selector: '[data-guide="patient-view-btn"]',
      title: "Open a Patient Chart",
      description:
        "Click View on any patient row to open their full HL7 FHIR R4 clinical summary.",
      advanceOn: "click",
      side: "left",
      align: "center",
    },
    {
      id: "toggle-vitals-view",
      selector: '[data-guide="vitals-view-toggle"]',
      title: "Switch Chart & Table Views",
      description:
        "Toggle between time-series vital sign charts and a detailed chronological readings table.",
      advanceOn: "next",
      side: "bottom",
      align: "end",
    },
    {
      id: "inspect-conditions",
      selector: '[data-guide="conditions-card"]',
      title: "Review Conditions & Diagnoses",
      description:
        "Inspect active and historical diagnoses with onset dates and clinical status badges.",
      advanceOn: "next",
      side: "top",
      align: "start",
    },
    {
      id: "inspect-medications",
      selector: '[data-guide="medications-card"]',
      title: "Check Current Medications",
      description:
        "Review active prescriptions, dosage instructions, and authored dates.",
      advanceOn: "next",
      side: "top",
      align: "end",
    },
  ],
};

export const BOOK_NEW_APPOINTMENT_WALKTHROUGH: WalkthroughDefinition = {
  id: "book-new-appointment",
  title: "Book a New Appointment",
  category: "scheduling",
  keywords: [
    "book appointment",
    "new appointment",
    "schedule visit",
    "create appointment",
    "add slot",
  ],
  description:
    "Schedule a new HL7 FHIR R4 appointment for a patient under the active practitioner.",
  steps: [
    {
      id: "click-new-appointment",
      route: "/appointments",
      selector: '[data-guide="btn-new-appointment"]',
      title: "Start New Appointment",
      description:
        "Click + New Appointment to open the appointment scheduling modal.",
      advanceOn: "click",
      side: "bottom",
      align: "end",
    },
    {
      id: "select-appt-patient",
      selector: '[data-guide="appt-patient-select"]',
      title: "Select Patient",
      description:
        "Choose the patient for this visit from your live FHIR R4 directory.",
      advanceOn: "next",
      side: "bottom",
      align: "start",
    },
    {
      id: "enter-appt-reason",
      selector: '[data-guide="appt-reason-input"]',
      title: "Enter Visit Reason",
      description:
        "Describe the clinical reason for the appointment (e.g., Hypertension Follow-up).",
      advanceOn: "next",
      side: "bottom",
      align: "start",
    },
    {
      id: "pick-appt-date",
      selector: '[data-guide="appt-date-input"]',
      title: "Choose Date & Time",
      description:
        "Pick the appointment date; start time and duration are configured right alongside it.",
      advanceOn: "next",
      side: "top",
      align: "start",
    },
    {
      id: "submit-appt",
      selector: '[data-guide="appt-submit-btn"]',
      title: "Confirm & Schedule",
      description:
        "Click Schedule Appointment to save the FHIR Appointment resource.",
      advanceOn: "submit",
      side: "top",
      align: "end",
    },
  ],
};

export const APPROVE_APPOINTMENT_REQUESTS_WALKTHROUGH: WalkthroughDefinition = {
  id: "approve-appointment-requests",
  title: "Approve Appointment Requests",
  category: "scheduling",
  keywords: [
    "approve request",
    "pending appointments",
    "decline",
    "appointment requests",
    "proposed",
    "review requests",
  ],
  description:
    "Filter appointments by date and approve or decline incoming pending appointment requests.",
  steps: [
    {
      id: "filter-by-date-strip",
      route: "/appointments",
      selector: '[data-guide="appointment-date-strip"]',
      title: "Filter by Date",
      description:
        "Use the 14-day date strip to focus on a specific day or view All Dates.",
      advanceOn: "next",
      side: "bottom",
      align: "center",
    },
    {
      id: "review-requests-panel",
      selector: '[data-guide="appointment-requests-panel"]',
      title: "Pending Requests Queue",
      description:
        "All pending, proposed, and waitlist requests appear here for quick triage.",
      advanceOn: "next",
      side: "left",
      align: "start",
    },
    {
      id: "approve-request-btn",
      selector: '[data-guide="btn-approve-request"]',
      title: "Approve or Decline",
      description:
        "Click Approve to confirm the appointment as Booked in FHIR, or Decline to cancel it.",
      advanceOn: "next",
      side: "top",
      align: "start",
    },
  ],
};

export const VIEW_WEEKLY_SCHEDULE_WALKTHROUGH: WalkthroughDefinition = {
  id: "view-weekly-schedule",
  title: "View Weekly & Daily Schedule",
  category: "scheduling",
  keywords: [
    "schedule",
    "calendar",
    "weekly view",
    "daily view",
    "today",
    "time slots",
    "doctor schedule",
  ],
  description:
    "Navigate the monthly mini-calendar, switch between Daily and Weekly timelines, and inspect time slots.",
  steps: [
    {
      id: "mini-calendar-nav",
      route: "/schedule",
      selector: '[data-guide="schedule-mini-calendar"]',
      title: "Monthly Mini-Calendar",
      description:
        "Jump to any date or month; dots indicate days with scheduled FHIR appointments.",
      advanceOn: "next",
      side: "right",
      align: "start",
    },
    {
      id: "daily-weekly-toggle",
      selector: '[data-guide="schedule-view-toggle"]',
      title: "Switch Daily & Weekly Views",
      description:
        "Toggle between a 7-day weekly overview and a focused single-day timeline.",
      advanceOn: "next",
      side: "bottom",
      align: "end",
    },
    {
      id: "calendar-grid-inspect",
      selector: '[data-guide="schedule-calendar-grid"]',
      title: "Inspect & Edit Time Slots",
      description:
        "Click any appointment block to view details or edit upcoming visits.",
      advanceOn: "next",
      side: "top",
      align: "center",
    },
  ],
};

export const WALKTHROUGHS: WalkthroughDefinition[] = [
  REGISTER_NEW_PATIENT_WALKTHROUGH,
  SEARCH_AND_FILTER_PATIENTS_WALKTHROUGH,
  REVIEW_PATIENT_VITALS_WALKTHROUGH,
  BOOK_NEW_APPOINTMENT_WALKTHROUGH,
  APPROVE_APPOINTMENT_REQUESTS_WALKTHROUGH,
  VIEW_WEEKLY_SCHEDULE_WALKTHROUGH,
];

export const WALKTHROUGH_REGISTRY = WALKTHROUGHS;

export function getWalkthroughById(
  id: string
): WalkthroughDefinition | undefined {
  return WALKTHROUGHS.find((w) => w.id === id);
}
