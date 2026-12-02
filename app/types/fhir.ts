export type PatientGender = "male" | "female" | "other" | "unknown";

export interface HumanName {
  use?: "usual" | "official" | "temp" | "nickname" | "anonymous" | "old" | "maiden";
  text?: string;
  family?: string;
  given?: string[];
  prefix?: string[];
  suffix?: string[];
}

export interface Identifier {
  use?: string;
  system?: string;
  value?: string;
}

export interface ContactPoint {
  system?: "phone" | "fax" | "email" | "pager" | "url" | "sms" | "other";
  value?: string;
  use?: "home" | "work" | "temp" | "old" | "mobile";
}

export interface Address {
  use?: "home" | "work" | "temp" | "old" | "billing";
  type?: "postal" | "physical" | "both";
  text?: string;
  line?: string[];
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface ResourceMeta {
  versionId?: string;
  lastUpdated?: string;
  source?: string;
  profile?: string[];
}

export interface Patient {
  resourceType: "Patient";
  id?: string;
  meta?: ResourceMeta;
  identifier?: Identifier[];
  active?: boolean;
  name?: HumanName[];
  telecom?: ContactPoint[];
  gender?: PatientGender;
  birthDate?: string;
  address?: Address[];
  [key: string]: unknown;
}

export interface BundleLink {
  relation: string;
  url: string;
}

export interface BundleEntry<T = Patient> {
  fullUrl?: string;
  resource?: T;
  search?: {
    mode?: "match" | "include" | "outcome";
    score?: number;
  };
}

export interface Bundle<T = Patient> {
  resourceType: "Bundle";
  id?: string;
  type:
    | "document"
    | "message"
    | "transaction"
    | "transaction-response"
    | "batch"
    | "batch-response"
    | "history"
    | "searchset"
    | "collection";
  total?: number;
  link?: BundleLink[];
  entry?: BundleEntry<T>[];
}

export interface CodeableConcept {
  coding?: Array<{
    system?: string;
    code?: string;
    display?: string;
  }>;
  text?: string;
}

export interface OperationOutcomeIssue {
  severity: "fatal" | "error" | "warning" | "information";
  code: string;
  details?: CodeableConcept;
  diagnostics?: string;
  location?: string[];
  expression?: string[];
}

export interface OperationOutcome {
  resourceType: "OperationOutcome";
  id?: string;
  issue: OperationOutcomeIssue[];
}

export interface Quantity {
  value?: number;
  unit?: string;
  system?: string;
  code?: string;
}

export interface Reference {
  reference?: string;
  display?: string;
  type?: string;
}

export interface Period {
  start?: string;
  end?: string;
}

export interface ObservationComponent {
  code?: CodeableConcept;
  valueQuantity?: Quantity;
  valueString?: string;
}

export interface Observation {
  resourceType: "Observation";
  id?: string;
  meta?: ResourceMeta;
  status?: string;
  category?: CodeableConcept[];
  code?: CodeableConcept;
  subject?: Reference;
  effectiveDateTime?: string;
  effectivePeriod?: Period;
  issued?: string;
  valueQuantity?: Quantity;
  valueString?: string;
  component?: ObservationComponent[];
  [key: string]: unknown;
}

export interface Condition {
  resourceType: "Condition";
  id?: string;
  meta?: ResourceMeta;
  clinicalStatus?: CodeableConcept;
  verificationStatus?: CodeableConcept;
  category?: CodeableConcept[];
  severity?: CodeableConcept;
  code?: CodeableConcept;
  subject?: Reference;
  onsetDateTime?: string;
  onsetString?: string;
  recordedDate?: string;
  [key: string]: unknown;
}

export interface Dosage {
  text?: string;
  timing?: unknown;
  route?: CodeableConcept;
  doseAndRate?: Array<{
    doseQuantity?: Quantity;
  }>;
}

export interface MedicationRequest {
  resourceType: "MedicationRequest";
  id?: string;
  meta?: ResourceMeta;
  status?: string;
  intent?: string;
  medicationCodeableConcept?: CodeableConcept;
  medicationReference?: Reference;
  subject?: Reference;
  authoredOn?: string;
  dosageInstruction?: Dosage[];
  [key: string]: unknown;
}

export interface Extension {
  url: string;
  valueString?: string;
  valueCode?: string;
  valueBoolean?: boolean;
  valueDecimal?: number;
  valueInteger?: number;
  [key: string]: unknown;
}

export interface Practitioner {
  resourceType: "Practitioner";
  id?: string;
  meta?: ResourceMeta;
  identifier?: Identifier[];
  active?: boolean;
  name?: HumanName[];
  telecom?: ContactPoint[];
  address?: Address[];
  gender?: PatientGender;
  extension?: Extension[];
  [key: string]: unknown;
}

export type AppointmentStatus =
  | "proposed"
  | "pending"
  | "booked"
  | "arrived"
  | "fulfilled"
  | "cancelled"
  | "noshow"
  | "entered-in-error"
  | "checked-in"
  | "waitlist";

export interface AppointmentParticipant {
  type?: CodeableConcept[];
  actor?: Reference;
  required?: "required" | "optional" | "information-only";
  status: "accepted" | "declined" | "tentative" | "needs-action";
}

export interface Appointment {
  resourceType: "Appointment";
  id?: string;
  meta?: ResourceMeta;
  status: AppointmentStatus | string;
  description?: string;
  start?: string;
  end?: string;
  minutesDuration?: number;
  participant?: AppointmentParticipant[];
  [key: string]: unknown;
}
