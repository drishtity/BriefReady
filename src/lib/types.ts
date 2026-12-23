import type { RequirementCategory } from "./constants";

export type RequirementStatus = "CONFIRMED" | "UNCLEAR" | "MISSING";

export type AnalysisMode = "ai" | "demo";

export type AnalysisSource = "ai" | "deterministic-demo";

export interface ConfirmedRequirement {
  id: string;
  requirement: string;
  category: RequirementCategory;
  evidence: string;
  additionalEvidence?: string[];
  status: "CONFIRMED";
  sourceStart?: number;
  sourceEnd?: number;
  manuallyReviewed?: boolean;
}

export interface UnclearRequirement {
  id: string;
  requirement: string;
  category: RequirementCategory;
  evidence: string;
  additionalEvidence?: string[];
  reason: string;
  clarification: string;
  status: "UNCLEAR";
  sourceStart?: number;
  sourceEnd?: number;
  manuallyReviewed?: boolean;
}

export interface MissingRequirement {
  id: string;
  requirement: string;
  category: RequirementCategory;
  evidence: null;
  reason: string;
  clarification: string;
  status: "MISSING";
  manuallyReviewed?: boolean;
}

export type RequirementItem =
  | ConfirmedRequirement
  | UnclearRequirement
  | MissingRequirement;

export interface ConflictItem {
  id: string;
  title: string;
  description: string;
  evidenceA: string;
  evidenceB: string;
  clarification: string;
}

export interface RawAnalysisPayload {
  confirmed: Array<{
    id?: string;
    requirement: string;
    category: RequirementCategory;
    evidence: string;
    additionalEvidence?: string[];
    status: "CONFIRMED";
  }>;
  unclear: Array<{
    id?: string;
    requirement: string;
    category: RequirementCategory;
    evidence: string;
    additionalEvidence?: string[];
    reason: string;
    clarification: string;
    status: "UNCLEAR";
  }>;
  missing: Array<{
    id?: string;
    requirement: string;
    category: RequirementCategory;
    evidence?: null | string;
    reason: string;
    clarification: string;
    status: "MISSING";
  }>;
  conflicts?: Array<{
    id?: string;
    title: string;
    description: string;
    evidenceA: string;
    evidenceB: string;
    clarification: string;
  }>;
}

export interface AnalysisSummary {
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  conflictsCount: number;
  totalCount: number;
  droppedUnverifiedCount: number;
  deterministicFlagsAdded: number;
}

export interface AnalysisResult {
  originalRequest: string;
  confirmed: ConfirmedRequirement[];
  unclear: UnclearRequirement[];
  missing: MissingRequirement[];
  conflicts: ConflictItem[];
  summary: AnalysisSummary;
  source: AnalysisSource;
  provider: string;
  model: string | null;
  warnings: string[];
  analyzedAt: string;
}

export type QuestionPriority = "CRITICAL" | "IMPORTANT" | "OPTIONAL";

export type QuestionResolutionStatus =
  | "UNANSWERED"
  | "ANSWERED_UNCONFIRMED"
  | "RESOLVED";

export interface ClarificationQuestion {
  id: string;
  question: string;
  category: RequirementCategory;
  priority: QuestionPriority;
  reason: string;
  relatedRequirement: string;
  sourceStatus: "UNCLEAR" | "MISSING" | "CONFLICT" | "CUSTOM";
  linkedItemId?: string;
  answer: string;
  resolutionStatus: QuestionResolutionStatus;
  resolvedAt?: string;
}

export interface BriefSection {
  id: string;
  title: string;
  content: string;
  isConfirmedOnly: boolean;
  hasConfirmedFacts: boolean;
  hasClarifiedFacts?: boolean;
  removable: boolean;
}

export interface ProjectBrief {
  title: string;
  generatedAt: string;
  source: AnalysisSource;
  provider: string;
  model: string | null;
  sections: BriefSection[];
}

export interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  /** Alias kept for simplicity in formatting helpers */
  text: string;
  group: string;
  priority: QuestionPriority;
  checked: boolean;
  awaitingClarification: boolean;
  relatedRequirement: string;
  sourceStatus: "UNCLEAR" | "MISSING" | "CONFLICT" | "CONFIRMED" | "CUSTOM";
  linkedItemId?: string;
  linkedQuestionId?: string;
}

export interface AnalysisErrorResponse {
  error: {
    code:
      | "INVALID_INPUT"
      | "AI_NOT_CONFIGURED"
      | "AI_UNAVAILABLE"
      | "AI_RATE_LIMITED"
      | "AI_TIMEOUT"
      | "AI_INVALID_RESPONSE"
      | "SCHEMA_VALIDATION_FAILED"
      | "INTERNAL_ERROR";
    message: string;
    details?: string[];
    canUseDemoMode: boolean;
  };
}

export interface EvidenceSpan {
  start: number;
  end: number;
  status: "CONFIRMED" | "UNCLEAR" | "CONFLICT";
  itemId: string;
  requirement: string;
  evidence: string;
}
