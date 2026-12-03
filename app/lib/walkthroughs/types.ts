export type AdvanceTrigger = "next" | "click" | "input" | "submit";

export interface WalkthroughStep {
  id: string;
  route?: string; // e.g. "/" or "/patients" (auto-navigates if not on route)
  selector: string; // stable [data-guide="..."] selector
  title: string;
  description: string;
  advanceOn: AdvanceTrigger; // whether clicking/typing advances automatically
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
}

export interface WalkthroughDefinition {
  id: string;
  title: string;
  category: "patient-management" | "clinical-review" | "scheduling";
  keywords: string[]; // used later for RAG / AI retrieval
  description: string;
  steps: WalkthroughStep[];
}
