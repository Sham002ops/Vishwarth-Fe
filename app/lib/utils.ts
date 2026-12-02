import { clsx, type ClassValue } from "clsx";
import { differenceInMonths, differenceInYears, format, isValid, parseISO } from "date-fns";
import { twMerge } from "tailwind-merge";
import type { Appointment, OperationOutcome, Patient, Practitioner } from "@/app/types/fhir";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Formats a FHIR R4 Patient's primary name from `name[0].given` and `name[0].family`,
 * falling back to `name[0].text` or `"Unnamed Patient"` when missing.
 */
export function formatPatientName(patient: Pick<Patient, "name">): string {
  const primaryName = patient.name?.[0];
  if (!primaryName) {
    return "Unnamed Patient";
  }

  const given = Array.isArray(primaryName.given)
    ? primaryName.given.map((part) => part.trim()).filter(Boolean).join(" ")
    : "";
  const family =
    typeof primaryName.family === "string" ? primaryName.family.trim() : "";

  const combined = [given, family].filter(Boolean).join(" ");
  if (combined) {
    return combined;
  }

  if (typeof primaryName.text === "string" && primaryName.text.trim()) {
    return primaryName.text.trim();
  }

  return "Unnamed Patient";
}

/**
 * Formats a FHIR date string (`YYYY-MM-DD`) or ISO timestamp for display.
 */
export function formatBirthDate(birthDate?: string): string {
  if (!birthDate) {
    return "—";
  }

  const parsed = parseISO(birthDate);
  if (!isValid(parsed)) {
    return birthDate;
  }

  return format(parsed, "MMM d, yyyy");
}

/**
 * Calculates a human-readable age string from a FHIR `birthDate` (`YYYY-MM-DD`).
 */
export function calculatePatientAge(birthDate?: string): string {
  if (!birthDate) {
    return "—";
  }

  const parsed = parseISO(birthDate);
  if (!isValid(parsed)) {
    return "—";
  }

  const now = new Date();
  const years = differenceInYears(now, parsed);
  if (years >= 1) {
    return `${years} ${years === 1 ? "yr" : "yrs"}`;
  }

  const months = differenceInMonths(now, parsed);
  if (months >= 0) {
    return `${months} ${months === 1 ? "mo" : "mos"}`;
  }

  return "—";
}

/**
 * Derives up to 2 uppercase initials from a formatted patient name.
 */
export function getPatientInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "PT";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Formats a FHIR R4 Practitioner's display name (e.g., "Dr. Jim Goyette")
 * using `prefix`, `given`, and `family` from `name[0]`.
 */
export function formatPractitionerName(
  practitioner: Pick<Practitioner, "name">
): string {
  const primaryName = practitioner.name?.[0];
  if (!primaryName) {
    return "Practitioner";
  }

  const prefix = Array.isArray(primaryName.prefix)
    ? primaryName.prefix.map((p) => p.trim()).filter(Boolean).join(" ")
    : "";
  const given = Array.isArray(primaryName.given)
    ? primaryName.given.map((g) => g.trim()).filter(Boolean).join(" ")
    : "";
  const family =
    typeof primaryName.family === "string" ? primaryName.family.trim() : "";

  const combined = [prefix, given, family].filter(Boolean).join(" ");
  if (combined) {
    return combined;
  }

  if (typeof primaryName.text === "string" && primaryName.text.trim()) {
    return primaryName.text.trim();
  }

  return "Practitioner";
}

/**
 * Extracts 2-letter uppercase initials for a FHIR R4 Practitioner (ignoring prefix like "Dr.").
 */
export function getPractitionerInitials(
  practitioner: Pick<Practitioner, "name">
): string {
  const primaryName = practitioner.name?.[0];
  if (!primaryName) {
    return "PR";
  }

  const given = Array.isArray(primaryName.given)
    ? primaryName.given.map((g) => g.trim()).filter(Boolean)
    : [];
  const family =
    typeof primaryName.family === "string" ? primaryName.family.trim() : "";

  if (given.length > 0 && family) {
    return `${given[0][0]}${family[0]}`.toUpperCase();
  }

  const fallback = formatPractitionerName(practitioner).replace(
    /^(Dr\.?|MD)\s+/i,
    ""
  );
  return getPatientInitials(fallback);
}

export function getPractitionerEmail(
  practitioner: Pick<Practitioner, "telecom">
): string | null {
  const emailEntry = practitioner.telecom?.find(
    (t) => t.system === "email" && typeof t.value === "string" && t.value.trim()
  );
  if (emailEntry?.value) return emailEntry.value.trim();

  const anyEntry = practitioner.telecom?.find(
    (t) => typeof t.value === "string" && t.value.includes("@")
  );
  return anyEntry?.value?.trim() ?? null;
}

export function getPractitionerNpi(
  practitioner: Pick<Practitioner, "identifier">
): string | null {
  if (!Array.isArray(practitioner.identifier) || practitioner.identifier.length === 0) {
    return null;
  }

  const npiEntry = practitioner.identifier.find((id) =>
    id.system?.toLowerCase().includes("us-npi")
  );
  if (npiEntry?.value?.trim()) return npiEntry.value.trim();

  const firstWithVal = practitioner.identifier.find(
    (id) => typeof id.value === "string" && id.value.trim()
  );
  return firstWithVal?.value?.trim() ?? null;
}

export function formatPractitionerAddress(
  practitioner: Pick<Practitioner, "address">
): string | null {
  const addr = practitioner.address?.[0];
  if (!addr) return null;

  if (addr.text?.trim()) return addr.text.trim();

  const lines = Array.isArray(addr.line)
    ? addr.line.map((l) => l.trim()).filter(Boolean).join(", ")
    : "";
  const cityStateZip = [addr.city, addr.state, addr.postalCode]
    .map((v) => v?.trim())
    .filter(Boolean)
    .join(", ");

  const full = [lines, cityStateZip, addr.country?.trim()]
    .filter(Boolean)
    .join(" · ");

  return full || null;
}

/**
 * Returns true if an appointment is in the past (end/start before now)
 * or has a terminal status (fulfilled, cancelled, noshow).
 */
export function isPastAppointment(appt: Pick<Appointment, "status" | "start" | "end">): boolean {
  if (["fulfilled", "cancelled", "noshow", "entered-in-error"].includes(appt.status)) {
    return true;
  }

  const refIso = appt.end ?? appt.start;
  if (!refIso) return false;

  const parsed = parseISO(refIso);
  if (!isValid(parsed)) return false;

  return parsed.getTime() < Date.now();
}

function isOperationOutcome(value: unknown): value is OperationOutcome {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { resourceType?: unknown }).resourceType === "OperationOutcome" &&
    Array.isArray((value as { issue?: unknown }).issue)
  );
}

/**
 * Extracts a human-readable error message from a FHIR OperationOutcome,
 * proxy error JSON payload, or HTTP status.
 */
export function extractFhirError(
  payload: unknown,
  status?: number,
  statusText?: string
): string {
  if (isOperationOutcome(payload)) {
    const messages = payload.issue
      .map((issue) => issue.diagnostics || issue.details?.text)
      .filter((msg): msg is string => Boolean(msg && msg.trim()));

    if (messages.length > 0) {
      return messages.join("; ");
    }
  }

  if (
    typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof (payload as { error?: unknown }).error === "string"
  ) {
    return (payload as { error: string }).error;
  }

  if (typeof payload === "string" && payload.trim()) {
    return payload.trim();
  }

  if (status) {
    return `Request failed with HTTP ${status}${statusText ? ` (${statusText})` : ""}`;
  }

  return "An unexpected error occurred while communicating with the FHIR server.";
}
