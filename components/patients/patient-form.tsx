"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, isAfter, isValid, parse, startOfDay } from "date-fns";
import { AlertCircle, Loader2 } from "lucide-react";
import { z } from "zod";
import { PATIENT_GENDER_OPTIONS } from "@/app/lib/constants";
import { cn, extractFhirError } from "@/app/lib/utils";
import type { Patient } from "@/app/types/fhir";

const patientFormSchema = z.object({
  givenName: z
    .string()
    .trim()
    .min(1, "Given name is required."),
  familyName: z
    .string()
    .trim()
    .min(1, "Family name is required."),
  gender: z.enum(["male", "female", "other", "unknown"], {
    message: "Please select a valid gender.",
  }),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be in YYYY-MM-DD format.")
    .refine((value) => {
      const parsed = parse(value, "yyyy-MM-dd", new Date());
      return isValid(parsed) && format(parsed, "yyyy-MM-dd") === value;
    }, "Please enter a valid calendar date.")
    .refine((value) => {
      const parsed = parse(value, "yyyy-MM-dd", new Date());
      return !isAfter(startOfDay(parsed), startOfDay(new Date()));
    }, "Date of birth cannot be in the future."),
});

type PatientFormValues = z.infer<typeof patientFormSchema>;

interface PatientFormProps {
  patient?: Patient | null;
  onSuccess: (savedPatient: Patient) => void;
  onCancel?: () => void;
}

function getInitialValues(patient?: Patient | null): PatientFormValues {
  const primaryName = patient?.name?.[0];
  const givenName = Array.isArray(primaryName?.given)
    ? primaryName.given.join(" ")
    : "";
  const familyName =
    typeof primaryName?.family === "string" ? primaryName.family : "";

  return {
    givenName,
    familyName,
    gender: patient?.gender ?? "unknown",
    birthDate: patient?.birthDate ?? "",
  };
}

const emptySubscribe = () => () => {};

const baseInputClasses =
  "w-full h-10 px-3.5 rounded-xl bg-white/75 border border-[#D8E7E1] text-[13px] text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:outline-none focus:bg-white focus:border-[#0F6B54] focus:ring-2 focus:ring-[#0F6B54]/15 disabled:opacity-60";

const invalidInputClasses =
  "border-rose-300 focus:border-rose-500 focus:ring-rose-500/15";

export function PatientForm({
  patient,
  onSuccess,
  onCancel,
}: PatientFormProps) {
  const isEditing = Boolean(patient?.id);
  const [apiError, setApiError] = useState<string | null>(null);
  const todayIso = useSyncExternalStore(
    emptySubscribe,
    () => format(new Date(), "yyyy-MM-dd"),
    () => ""
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PatientFormValues>({
    resolver: zodResolver(patientFormSchema),
    defaultValues: getInitialValues(patient),
  });

  useEffect(() => {
    reset(getInitialValues(patient));
  }, [patient, reset]);

  async function onSubmit(values: PatientFormValues) {
    setApiError(null);

    const givenParts = values.givenName.trim().split(/\s+/).filter(Boolean);
    const family = values.familyName.trim();

    let payload: Patient;

    if (isEditing && patient) {
      const existingNames = Array.isArray(patient.name) ? patient.name : [];
      const [firstName, ...restNames] = existingNames;

      payload = {
        ...patient,
        resourceType: "Patient",
        name: [
          {
            ...(firstName ?? {}),
            given: givenParts,
            family,
          },
          ...restNames,
        ],
        gender: values.gender,
        birthDate: values.birthDate,
      };
    } else {
      payload = {
        resourceType: "Patient",
        name: [
          {
            given: givenParts,
            family,
          },
        ],
        gender: values.gender,
        birthDate: values.birthDate,
      };
    }

    const endpoint =
      isEditing && patient?.id
        ? `/api/fhir/Patient/${encodeURIComponent(patient.id)}`
        : "/api/fhir/Patient";
    const method = isEditing ? "PUT" : "POST";

    try {
      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/fhir+json",
          Accept: "application/fhir+json",
        },
        body: JSON.stringify(payload),
      });

      const responseText = await response.text();
      let responseBody: unknown = null;
      if (responseText) {
        try {
          responseBody = JSON.parse(responseText) as unknown;
        } catch {
          responseBody = responseText;
        }
      }

      if (!response.ok) {
        setApiError(
          extractFhirError(responseBody, response.status, response.statusText)
        );
        return;
      }

      const savedPatient =
        responseBody &&
        typeof responseBody === "object" &&
        (responseBody as { resourceType?: unknown }).resourceType === "Patient"
          ? (responseBody as Patient)
          : payload;

      onSuccess(savedPatient);
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "Network error while saving patient."
      );
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="givenName"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Given Name
            <span className="ml-0.5 text-rose-500">*</span>
          </label>
          <input
            id="givenName"
            type="text"
            placeholder="e.g. Jane Marie"
            data-guide="patient-given-name"
            disabled={isSubmitting}
            {...register("givenName")}
            className={cn(
              baseInputClasses,
              errors.givenName && invalidInputClasses
            )}
          />
          {errors.givenName ? (
            <p className="mt-1 text-[11px] font-medium text-rose-600">
              {errors.givenName.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="familyName"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Family Name
            <span className="ml-0.5 text-rose-500">*</span>
          </label>
          <input
            id="familyName"
            type="text"
            placeholder="e.g. Doe"
            data-guide="patient-family-name"
            disabled={isSubmitting}
            {...register("familyName")}
            className={cn(
              baseInputClasses,
              errors.familyName && invalidInputClasses
            )}
          />
          {errors.familyName ? (
            <p className="mt-1 text-[11px] font-medium text-rose-600">
              {errors.familyName.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="gender"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Gender
            <span className="ml-0.5 text-rose-500">*</span>
          </label>
          <select
            id="gender"
            data-guide="patient-gender"
            disabled={isSubmitting}
            {...register("gender")}
            className={cn(
              baseInputClasses,
              "[color-scheme:light]",
              errors.gender && invalidInputClasses
            )}
          >
            {PATIENT_GENDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors.gender ? (
            <p className="mt-1 text-[11px] font-medium text-rose-600">
              {errors.gender.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="birthDate"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Date of Birth
            <span className="ml-0.5 text-rose-500">*</span>
          </label>
          <input
            id="birthDate"
            type="date"
            data-guide="patient-birth-date"
            max={todayIso || undefined}
            disabled={isSubmitting}
            {...register("birthDate")}
            className={cn(
              baseInputClasses,
              "[color-scheme:light]",
              errors.birthDate && invalidInputClasses
            )}
          />
          {errors.birthDate ? (
            <p className="mt-1 text-[11px] font-medium text-rose-600">
              {errors.birthDate.message}
            </p>
          ) : null}
        </div>
      </div>

      {apiError ? (
        <div
          role="alert"
          className="mx-6 mb-4 flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50/90 px-3.5 py-2.5 text-xs text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{apiError}</span>
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-2.5 border-t border-[#E5EFEA]/80 bg-[#F4F9F7]/65 px-6 py-4">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="h-10 rounded-full border border-slate-200/90 bg-white/80 px-5 text-xs font-semibold text-slate-700 transition hover:bg-white disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
        ) : null}
        <button
          type="submit"
          data-guide="patient-submit-btn"
          disabled={isSubmitting}
          className="flex h-10 items-center gap-2 rounded-full bg-[#0F6B54] px-5 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(15,107,84,0.22)] transition hover:bg-[#0B5341] disabled:opacity-60 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {isEditing ? "Saving Changes..." : "Creating Patient..."}
            </>
          ) : isEditing ? (
            "Save Changes"
          ) : (
            "Create Patient"
          )}
        </button>
      </div>
    </form>
  );
}
