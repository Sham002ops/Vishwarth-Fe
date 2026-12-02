import type { Metadata } from "next";
import { PractitionerProfileView } from "@/components/profile/PractitionerProfileView";

export const metadata: Metadata = {
  title: "Practitioner Profile | FHIR Practitioner Platform",
  description:
    "View active HL7 FHIR R4 practitioner details, clinic info, and live practice metrics.",
};

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-[1440px]">
      <PractitionerProfileView />
    </div>
  );
}
