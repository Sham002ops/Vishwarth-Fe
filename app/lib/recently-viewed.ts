const RECENTLY_VIEWED_KEY = "vishvarth_recently_viewed_patients";
const MAX_RECENT_PATIENTS = 12;

export function getRecentlyViewedPatientIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string" && id.length > 0);
  } catch {
    return [];
  }
}

export function recordRecentlyViewedPatient(patientId: string): void {
  if (typeof window === "undefined" || !patientId) return;
  try {
    const current = getRecentlyViewedPatientIds();
    const updated = [
      patientId,
      ...current.filter((id) => id !== patientId),
    ].slice(0, MAX_RECENT_PATIENTS);
    window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}
