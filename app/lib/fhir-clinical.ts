import { format, isValid, parseISO } from "date-fns";
import type {
  Condition,
  MedicationRequest,
  Observation,
} from "@/app/types/fhir";

export type VitalKey =
  | "blood-pressure"
  | "heart-rate"
  | "temperature"
  | "respiratory-rate"
  | "oxygen-saturation"
  | "height"
  | "weight"
  | "bmi";

export interface VitalDefinition {
  key: VitalKey;
  label: string;
  loincCode: string;
  defaultUnit: string;
  color: string;
}

export const VITAL_DEFINITIONS: VitalDefinition[] = [
  {
    key: "blood-pressure",
    label: "Blood Pressure",
    loincCode: "85354-9",
    defaultUnit: "mmHg",
    color: "#0F6B54",
  },
  {
    key: "heart-rate",
    label: "Heart Rate",
    loincCode: "8867-4",
    defaultUnit: "bpm",
    color: "#EF5350",
  },
  {
    key: "temperature",
    label: "Temperature",
    loincCode: "8310-5",
    defaultUnit: "°C",
    color: "#F59E0B",
  },
  {
    key: "respiratory-rate",
    label: "Respiratory Rate",
    loincCode: "9279-1",
    defaultUnit: "/min",
    color: "#0EA5E9",
  },
  {
    key: "oxygen-saturation",
    label: "Oxygen Saturation",
    loincCode: "59408-5",
    defaultUnit: "%",
    color: "#2563EB",
  },
  {
    key: "height",
    label: "Height",
    loincCode: "8302-2",
    defaultUnit: "cm",
    color: "#8B5CF6",
  },
  {
    key: "weight",
    label: "Weight",
    loincCode: "29463-7",
    defaultUnit: "kg",
    color: "#10B981",
  },
  {
    key: "bmi",
    label: "BMI",
    loincCode: "39156-5",
    defaultUnit: "kg/m²",
    color: "#EC4899",
  },
];

const LOINC_TO_VITAL_KEY: Record<string, VitalKey> = {
  "85354-9": "blood-pressure",
  "55284-4": "blood-pressure",
  "8480-6": "blood-pressure",
  "8462-4": "blood-pressure",
  "8867-4": "heart-rate",
  "8310-5": "temperature",
  "9279-1": "respiratory-rate",
  "59408-5": "oxygen-saturation",
  "8302-2": "height",
  "29463-7": "weight",
  "39156-5": "bmi",
};

export interface VitalChartPoint {
  id: string;
  timestampMs: number;
  isoDate: string;
  shortDate: string;
  fullDateTime: string;
  value?: number;
  systolic?: number;
  diastolic?: number;
  unit: string;
  loincCode: string;
}

export interface VitalTableRow {
  id: string;
  vitalKey: VitalKey;
  vitalLabel: string;
  loincCode: string;
  timestampMs: number;
  dateTimeLabel: string;
  displayValue: string;
}

export interface ParsedVitalsResult {
  seriesByVital: Record<VitalKey, VitalChartPoint[]>;
  tableRows: VitalTableRow[];
}

function getObservationTimestamp(obs: Observation): string | undefined {
  return obs.effectiveDateTime ?? obs.effectivePeriod?.start ?? obs.issued;
}

function parseTimestamp(iso?: string): {
  ms: number;
  shortDate: string;
  fullDateTime: string;
} {
  if (!iso) {
    return { ms: 0, shortDate: "—", fullDateTime: "—" };
  }
  const parsed = parseISO(iso);
  if (!isValid(parsed)) {
    return { ms: 0, shortDate: iso, fullDateTime: iso };
  }
  return {
    ms: parsed.getTime(),
    shortDate: format(parsed, "MMM d"),
    fullDateTime: format(parsed, "MMM d, yyyy · h:mm a"),
  };
}

function getCodingCodes(obs: Observation): string[] {
  return (
    obs.code?.coding
      ?.map((c) => c.code)
      .filter((code): code is string => Boolean(code)) ?? []
  );
}

/**
 * Parses FHIR R4 Observation resources into chronologically ascending chart series
 * per vital sign and newest-first rows for the table view.
 */
export function parseVitalObservations(
  observations: Observation[]
): ParsedVitalsResult {
  const seriesByVital: Record<VitalKey, VitalChartPoint[]> = {
    "blood-pressure": [],
    "heart-rate": [],
    temperature: [],
    "respiratory-rate": [],
    "oxygen-saturation": [],
    height: [],
    weight: [],
    bmi: [],
  };

  const tableRows: VitalTableRow[] = [];

  const standaloneSystolicByTs = new Map<string, number>();
  const standaloneDiastolicByTs = new Map<string, number>();
  const standaloneBpUnitsByTs = new Map<string, string>();
  const standaloneBpIdsByTs = new Map<string, string>();

  for (const obs of observations) {
    if (obs.resourceType !== "Observation") continue;

    const codes = getCodingCodes(obs);
    const matchedCode = codes.find((code) => code in LOINC_TO_VITAL_KEY);
    if (!matchedCode) continue;

    const vitalKey = LOINC_TO_VITAL_KEY[matchedCode];
    const vitalDef = VITAL_DEFINITIONS.find((d) => d.key === vitalKey);
    const rawTs = getObservationTimestamp(obs);
    const { ms, shortDate, fullDateTime } = parseTimestamp(rawTs);
    const obsId = obs.id ?? `${matchedCode}-${ms}-${tableRows.length}`;

    if (vitalKey === "blood-pressure") {
      if (
        (matchedCode === "85354-9" || matchedCode === "55284-4") &&
        Array.isArray(obs.component)
      ) {
        const sysComp = obs.component.find((comp) =>
          comp.code?.coding?.some((c) => c.code === "8480-6")
        );
        const diaComp = obs.component.find((comp) =>
          comp.code?.coding?.some((c) => c.code === "8462-4")
        );

        const systolic = sysComp?.valueQuantity?.value;
        const diastolic = diaComp?.valueQuantity?.value;
        const unit =
          sysComp?.valueQuantity?.unit ??
          sysComp?.valueQuantity?.code ??
          diaComp?.valueQuantity?.unit ??
          diaComp?.valueQuantity?.code ??
          "mmHg";

        if (typeof systolic === "number" || typeof diastolic === "number") {
          seriesByVital["blood-pressure"].push({
            id: obsId,
            timestampMs: ms,
            isoDate: rawTs ?? "",
            shortDate,
            fullDateTime,
            systolic,
            diastolic,
            unit,
            loincCode: matchedCode,
          });

          const displayValue =
            typeof systolic === "number" && typeof diastolic === "number"
              ? `${systolic} / ${diastolic} ${unit}`
              : typeof systolic === "number"
                ? `${systolic} (Sys) ${unit}`
                : `${diastolic} (Dia) ${unit}`;

          tableRows.push({
            id: obsId,
            vitalKey: "blood-pressure",
            vitalLabel: "Blood Pressure",
            loincCode: matchedCode,
            timestampMs: ms,
            dateTimeLabel: fullDateTime,
            displayValue,
          });
        }
      } else if (
        (matchedCode === "8480-6" || matchedCode === "8462-4") &&
        typeof obs.valueQuantity?.value === "number"
      ) {
        const tsKey = rawTs ?? obsId;
        const unit =
          obs.valueQuantity.unit ?? obs.valueQuantity.code ?? "mmHg";
        if (matchedCode === "8480-6") {
          standaloneSystolicByTs.set(tsKey, obs.valueQuantity.value);
        } else {
          standaloneDiastolicByTs.set(tsKey, obs.valueQuantity.value);
        }
        standaloneBpUnitsByTs.set(tsKey, unit);
        if (!standaloneBpIdsByTs.has(tsKey)) {
          standaloneBpIdsByTs.set(tsKey, obsId);
        }
      }
      continue;
    }

    const numericValue = obs.valueQuantity?.value;
    if (typeof numericValue !== "number" || Number.isNaN(numericValue)) {
      continue;
    }

    const unit =
      obs.valueQuantity?.unit ??
      obs.valueQuantity?.code ??
      vitalDef?.defaultUnit ??
      "";

    const roundedValue = Math.round(numericValue * 100) / 100;

    seriesByVital[vitalKey].push({
      id: obsId,
      timestampMs: ms,
      isoDate: rawTs ?? "",
      shortDate,
      fullDateTime,
      value: roundedValue,
      unit,
      loincCode: matchedCode,
    });

    tableRows.push({
      id: obsId,
      vitalKey,
      vitalLabel: vitalDef?.label ?? vitalKey,
      loincCode: matchedCode,
      timestampMs: ms,
      dateTimeLabel: fullDateTime,
      displayValue: `${roundedValue}${unit ? ` ${unit}` : ""}`,
    });
  }

  // Merge any standalone 8480-6 / 8462-4 observations
  for (const [tsKey, obsId] of standaloneBpIdsByTs.entries()) {
    const systolic = standaloneSystolicByTs.get(tsKey);
    const diastolic = standaloneDiastolicByTs.get(tsKey);
    const unit = standaloneBpUnitsByTs.get(tsKey) ?? "mmHg";
    const { ms, shortDate, fullDateTime } = parseTimestamp(tsKey);

    seriesByVital["blood-pressure"].push({
      id: obsId,
      timestampMs: ms,
      isoDate: tsKey,
      shortDate,
      fullDateTime,
      systolic,
      diastolic,
      unit,
      loincCode: "55284-4",
    });

    const displayValue =
      typeof systolic === "number" && typeof diastolic === "number"
        ? `${systolic} / ${diastolic} ${unit}`
        : typeof systolic === "number"
          ? `${systolic} (Sys) ${unit}`
          : `${diastolic} (Dia) ${unit}`;

    tableRows.push({
      id: obsId,
      vitalKey: "blood-pressure",
      vitalLabel: "Blood Pressure",
      loincCode: "55284-4",
      timestampMs: ms,
      dateTimeLabel: fullDateTime,
      displayValue,
    });
  }

  // Sort chart series chronologically ascending
  for (const key of Object.keys(seriesByVital) as VitalKey[]) {
    seriesByVital[key].sort((a, b) => a.timestampMs - b.timestampMs);
  }

  // Sort table rows newest-first
  tableRows.sort((a, b) => b.timestampMs - a.timestampMs);

  return { seriesByVital, tableRows };
}

export interface ParsedCondition {
  id: string;
  name: string;
  onsetDate: string;
  clinicalStatus: string;
  isActive: boolean;
}

export function parseCondition(condition: Condition, index: number): ParsedCondition {
  const name =
    condition.code?.text?.trim() ||
    condition.code?.coding?.[0]?.display?.trim() ||
    "Unnamed Condition";

  const rawOnset =
    condition.onsetDateTime ?? condition.onsetString ?? condition.recordedDate;
  let onsetDate = "—";
  if (rawOnset) {
    const parsed = parseISO(rawOnset);
    onsetDate = isValid(parsed) ? format(parsed, "MMM d, yyyy") : rawOnset;
  }

  const clinicalStatus =
    condition.clinicalStatus?.coding?.[0]?.code?.trim() ||
    condition.clinicalStatus?.text?.trim() ||
    "unknown";

  return {
    id: condition.id ?? `condition-${index}`,
    name,
    onsetDate,
    clinicalStatus: clinicalStatus.toLowerCase(),
    isActive: clinicalStatus.toLowerCase() === "active",
  };
}

export interface ParsedMedication {
  id: string;
  name: string;
  status: string;
  isActive: boolean;
  authoredDate: string;
  dosageText: string | null;
}

export function parseMedicationRequest(
  med: MedicationRequest,
  index: number
): ParsedMedication {
  const name =
    med.medicationCodeableConcept?.text?.trim() ||
    med.medicationCodeableConcept?.coding?.[0]?.display?.trim() ||
    med.medicationReference?.display?.trim() ||
    "Unnamed Medication";

  const status = (med.status?.trim() || "unknown").toLowerCase();

  let authoredDate = "—";
  if (med.authoredOn) {
    const parsed = parseISO(med.authoredOn);
    authoredDate = isValid(parsed)
      ? format(parsed, "MMM d, yyyy")
      : med.authoredOn;
  }

  const dosageText = med.dosageInstruction?.[0]?.text?.trim() || null;

  return {
    id: med.id ?? `medication-${index}`,
    name,
    status,
    isActive: status === "active",
    authoredDate,
    dosageText,
  };
}
