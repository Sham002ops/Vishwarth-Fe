import type { Metadata } from "next";
import { ScheduleView } from "@/components/schedule/ScheduleView";

export const metadata: Metadata = {
  title: "Schedule | FHIR Practitioner Platform",
  description:
    "Interactive clinical schedule and calendar view powered by HL7 FHIR R4.",
};

export default function SchedulePage() {
  return (
    <div className="mx-auto max-w-[1440px]">
      <ScheduleView />
    </div>
  );
}
