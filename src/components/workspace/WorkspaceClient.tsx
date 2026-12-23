"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  FileText,
  FlaskConical,
  ListChecks,
  MessageCircleQuestion,
  RefreshCw,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import { generateProjectBrief } from "@/lib/brief-generator";
import { generateChecklist } from "@/lib/checklist-generator";
import { MAX_REQUEST_LENGTH, MIN_REQUEST_LENGTH } from "@/lib/constants";
import { generateClarificationQuestions } from "@/lib/questions";
import type {
  AnalysisErrorResponse,
  AnalysisMode,
  AnalysisResult,
  ChecklistItem,
  ClarificationQuestion,
  ProjectBrief,
  RequirementItem,
} from "@/lib/types";
import { AnalysisDashboard } from "./AnalysisDashboard";
import { ChecklistPanel } from "./ChecklistPanel";
import { ClarificationQuestionsPanel } from "./ClarificationQuestionsPanel";
import { ProjectBriefPanel } from "./ProjectBriefPanel";
import { RequestInputPanel } from "./RequestInputPanel";

type WorkspaceTab = "analysis" | "questions" | "brief" | "checklist";

export function WorkspaceClient() {
  const [requestText, setRequestText] = useState("");
  const [preferredMode, setPreferredMode] = useState<AnalysisMode>("ai");
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiProviderName, setAiProviderName] = useState<string | null>(null);
  const [aiModelName, setAiModelName] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<
    AnalysisErrorResponse["error"] | null
  >(null);

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [questions, setQuestions] = useState<ClarificationQuestion[]>([]);
  const [brief, setBrief] = useState<ProjectBrief | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [hasEditedAnalysis, setHasEditedAnalysis] = useState(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("analysis");
  const [guardMessage, setGuardMessage] = useState<string | null>(null);

  const inFlightRef = useRef(false);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.ai) return;
        setAiConfigured(Boolean(data.ai.configured));
        setAiProviderName(data.ai.provider ?? null);
        setAiModelName(data.ai.model ?? null);
      })
      .catch(() => {
        if (!cancelled) {
          setAiConfigured(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const flashSyncToast = (msg: string) => {
    setSyncToast(msg);
    setTimeout(() => setSyncToast(null), 3500);
  };

  const hydrateDerivedOutputs = (result: AnalysisResult) => {
    const generatedQuestions = generateClarificationQuestions(result);
    setQuestions(generatedQuestions);
    setBrief(generateProjectBrief(result, generatedQuestions));
    setChecklist(generateChecklist(result, generatedQuestions));
    setHasEditedAnalysis(false);
  };

  const syncAfterQuestionChange = (
    currentAnalysis: AnalysisResult,
    nextQuestions: ClarificationQuestion[]
  ) => {
    setQuestions(nextQuestions);
    // Keep Project Brief live-updated with confirmed client clarifications
    setBrief(generateProjectBrief(currentAnalysis, nextQuestions));
    // Update checklist awaitingClarification status WITHOUT ever auto-checking completed items
    const qById = new Map(nextQuestions.map((q) => [q.id, q]));
    const qByItemId = new Map<string, ClarificationQuestion>();
    for (const q of nextQuestions) {
      if (q.linkedItemId) qByItemId.set(q.linkedItemId, q);
    }
    setChecklist((prev) =>
      prev.map((item) => {
        const linked =
          (item.linkedQuestionId ? qById.get(item.linkedQuestionId) : undefined) ??
          (item.linkedItemId ? qByItemId.get(item.linkedItemId) : undefined);
        if (!linked) return item;
        return {
          ...item,
          awaitingClarification: linked.resolutionStatus !== "RESOLVED",
        };
      })
    );
  };

  const handleSaveQuestionAnswer = (questionId: string, answer: string) => {
    if (!analysis) return;
    const next = questions.map((q) =>
      q.id === questionId
        ? {
            ...q,
            answer,
            resolutionStatus: "ANSWERED_UNCONFIRMED" as const,
            resolvedAt: undefined,
          }
        : q
    );
    syncAfterQuestionChange(analysis, next);
  };

  const handleConfirmQuestionResolved = (questionId: string) => {
    if (!analysis) return;
    const next = questions.map((q) =>
      q.id === questionId && q.answer.trim().length > 0
        ? {
            ...q,
            resolutionStatus: "RESOLVED" as const,
            resolvedAt: new Date().toISOString(),
          }
        : q
    );
    syncAfterQuestionChange(analysis, next);
    flashSyncToast(
      "Clarification confirmed! Project Brief and Pre-Project Checklist have been updated."
    );
  };

  const handleReopenQuestion = (questionId: string) => {
    if (!analysis) return;
    const next = questions.map((q) =>
      q.id === questionId
        ? {
            ...q,
            resolutionStatus:
              q.answer.trim().length > 0
                ? ("ANSWERED_UNCONFIRMED" as const)
                : ("UNANSWERED" as const),
            resolvedAt: undefined,
          }
        : q
    );
    syncAfterQuestionChange(analysis, next);
  };

  const runAnalysis = async (modeToUse: AnalysisMode) => {
    if (inFlightRef.current) return;

    const trimmed = requestText.trim();
    if (trimmed.length === 0) {
      setValidationError(
        "Please paste a project request before analysing. Empty or whitespace-only input cannot be analysed."
      );
      setApiError(null);
      return;
    }
    if (trimmed.length < MIN_REQUEST_LENGTH) {
      setValidationError(
        `Please enter at least ${MIN_REQUEST_LENGTH} characters so BriefReady has enough text to analyse.`
      );
      setApiError(null);
      return;
    }
    if (trimmed.length > MAX_REQUEST_LENGTH) {
      setValidationError(
        `Project request exceeds the ${MAX_REQUEST_LENGTH.toLocaleString()}-character limit.`
      );
      setApiError(null);
      return;
    }

    setValidationError(null);
    setApiError(null);
    setGuardMessage(null);
    setIsLoading(true);
    inFlightRef.current = true;

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: requestText, mode: modeToUse }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const errPayload = (data as AnalysisErrorResponse | null)?.error;
        setApiError(
          errPayload ?? {
            code: "INTERNAL_ERROR",
            message: `Analysis failed (HTTP ${response.status}). Please try again.`,
            canUseDemoMode: true,
          }
        );
        return;
      }

      const validatedResult = data as AnalysisResult;
      if (
        !validatedResult ||
        !Array.isArray(validatedResult.confirmed) ||
        !Array.isArray(validatedResult.unclear) ||
        !Array.isArray(validatedResult.missing)
      ) {
        setApiError({
          code: "AI_INVALID_RESPONSE",
          message: "Received an unexpected response format from the server.",
          canUseDemoMode: true,
        });
        return;
      }

      const normalizedResult: AnalysisResult = {
        ...validatedResult,
        conflicts: Array.isArray(validatedResult.conflicts)
          ? validatedResult.conflicts
          : [],
      };

      setAnalysis(normalizedResult);
      hydrateDerivedOutputs(normalizedResult);
      setActiveTab("analysis");

      setTimeout(() => {
        resultsRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    } catch {
      setApiError({
        code: "AI_UNAVAILABLE",
        message:
          "Network error while contacting the analysis API. Please check your connection and try again.",
        canUseDemoMode: true,
      });
    } finally {
      setIsLoading(false);
      inFlightRef.current = false;
    }
  };

  const handleClear = () => {
    setRequestText("");
    setValidationError(null);
    setApiError(null);
  };

  const handleReset = () => {
    setRequestText("");
    setValidationError(null);
    setApiError(null);
    setGuardMessage(null);
    setSyncToast(null);
    setAnalysis(null);
    setQuestions([]);
    setBrief(null);
    setChecklist([]);
    setHasEditedAnalysis(false);
    setActiveTab("analysis");
  };

  const handleUpdateItem = (updated: RequirementItem) => {
    if (!analysis) return;

    const confirmed =
      updated.status === "CONFIRMED"
        ? analysis.confirmed.map((c) => (c.id === updated.id ? updated : c))
        : analysis.confirmed;
    const unclear =
      updated.status === "UNCLEAR"
        ? analysis.unclear.map((u) => (u.id === updated.id ? updated : u))
        : analysis.unclear;
    const missing =
      updated.status === "MISSING"
        ? analysis.missing.map((m) => (m.id === updated.id ? updated : m))
        : analysis.missing;

    const nextAnalysis: AnalysisResult = {
      ...analysis,
      confirmed,
      unclear,
      missing,
      summary: {
        ...analysis.summary,
        confirmedCount: confirmed.length,
        unclearCount: unclear.length,
        missingCount: missing.length,
        totalCount: confirmed.length + unclear.length + missing.length,
      },
    };
    setAnalysis(nextAnalysis);
    setHasEditedAnalysis(true);
    flashSyncToast(
      "Requirement updated and marked Manually Reviewed. Click Sync to refresh downstream tabs."
    );
  };

  const handleDeleteItem = (
    itemId: string,
    status: RequirementItem["status"]
  ) => {
    if (!analysis) return;
    const confirmed =
      status === "CONFIRMED"
        ? analysis.confirmed.filter((c) => c.id !== itemId)
        : analysis.confirmed;
    const unclear =
      status === "UNCLEAR"
        ? analysis.unclear.filter((u) => u.id !== itemId)
        : analysis.unclear;
    const missing =
      status === "MISSING"
        ? analysis.missing.filter((m) => m.id !== itemId)
        : analysis.missing;

    setAnalysis({
      ...analysis,
      confirmed,
      unclear,
      missing,
      summary: {
        ...analysis.summary,
        confirmedCount: confirmed.length,
        unclearCount: unclear.length,
        missingCount: missing.length,
        totalCount: confirmed.length + unclear.length + missing.length,
      },
    });
    setHasEditedAnalysis(true);
  };

  const handleTabSelect = (tab: WorkspaceTab) => {
    if (!analysis && tab !== "analysis") {
      setGuardMessage(
        "Please analyse a project request first before reviewing generated questions, brief, or checklist."
      );
      return;
    }
    setGuardMessage(null);
    setActiveTab(tab);
  };

  const tabs: Array<{
    id: WorkspaceTab;
    label: string;
    icon: typeof SearchCheck;
    count?: number;
  }> = [
    {
      id: "analysis",
      label: "Analysis & Evidence",
      icon: SearchCheck,
      count: analysis?.summary.totalCount,
    },
    {
      id: "questions",
      label: "Clarification Questions",
      icon: MessageCircleQuestion,
      count: analysis ? questions.length : undefined,
    },
    {
      id: "brief",
      label: "Project Brief",
      icon: FileText,
    },
    {
      id: "checklist",
      label: "Pre-Project Checklist",
      icon: ListChecks,
      count: analysis ? checklist.length : undefined,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-6">
        <RequestInputPanel
          value={requestText}
          onChange={(val) => {
            setRequestText(val);
            if (validationError) setValidationError(null);
          }}
          onAnalyze={(mode) => runAnalysis(mode)}
          onClear={handleClear}
          onReset={handleReset}
          isLoading={isLoading}
          validationError={validationError}
          hasAnalysis={Boolean(analysis)}
          aiConfigured={aiConfigured}
          aiProviderName={aiProviderName}
          aiModelName={aiModelName}
          preferredMode={preferredMode}
          onPreferredModeChange={(mode) => {
            setPreferredMode(mode);
            setApiError(null);
          }}
        />

        {/* Honest API error state with retry & explicit Demo Mode button */}
        {apiError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold text-rose-950">
                  Analysis could not be completed ({apiError.code})
                </h2>
                <p className="mt-1 leading-relaxed text-rose-800">
                  {apiError.message}
                </p>
                {apiError.details && apiError.details.length > 0 && (
                  <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-rose-700">
                    {apiError.details.slice(0, 5).map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-xs text-rose-700">
                  Your original request has been preserved above. No fabricated
                  results were displayed.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => runAnalysis(preferredMode)}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-800"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry Analysis
                  </button>
                  {apiError.canUseDemoMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setPreferredMode("demo");
                        runAnalysis("demo");
                      }}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100"
                    >
                      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                      Switch to Deterministic Demo Mode (NOT AI-GENERATED)
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {syncToast && (
          <div
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
          >
            {syncToast}
          </div>
        )}

        {guardMessage && (
          <div
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            {guardMessage}
          </div>
        )}

        {/* Loading indicator */}
        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-blue-200 bg-white p-8 text-center shadow-xs"
          >
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#EFF6FF]">
              <RefreshCw
                className="h-5 w-5 animate-spin text-[#2563EB]"
                aria-hidden="true"
              />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              Validating requirements &amp; verifying evidence…
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Checking schema integrity, verbatim source quotes, ambiguity
              patterns, contradictions, and missing decisions.
            </p>
          </div>
        )}

        {/* Results workspace tabs */}
        {!isLoading && analysis && (
          <div ref={resultsRef} className="space-y-6 pt-2">
            <div className="overflow-x-auto border-b border-slate-200">
              <div
                role="tablist"
                aria-label="BriefReady Output Views"
                className="flex min-w-max gap-1"
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleTabSelect(tab.id)}
                      className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                        active
                          ? "border-[#2563EB] text-[#2563EB]"
                          : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{tab.label}</span>
                      {tab.count !== undefined && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                            active
                              ? "bg-blue-50 text-[#1D4ED8]"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeTab === "analysis" && (
              <AnalysisDashboard
                analysis={analysis}
                hasEditedAnalysis={hasEditedAnalysis}
                onUpdateItem={handleUpdateItem}
                onDeleteItem={handleDeleteItem}
                onRegenerateOutputs={() => {
                  hydrateDerivedOutputs(analysis);
                  flashSyncToast(
                    "Questions, Project Brief, and Checklist regenerated from your reviewed requirements."
                  );
                }}
                onProceedToBrief={() => setActiveTab("brief")}
                onReanalyse={() => runAnalysis(preferredMode)}
              />
            )}

            {activeTab === "questions" && (
              <ClarificationQuestionsPanel
                questions={questions}
                onChange={(next) => syncAfterQuestionChange(analysis, next)}
                onSaveAnswer={handleSaveQuestionAnswer}
                onConfirmResolved={handleConfirmQuestionResolved}
                onReopenQuestion={handleReopenQuestion}
              />
            )}

            {activeTab === "brief" && brief && (
              <ProjectBriefPanel
                brief={brief}
                onChange={setBrief}
                onResetFromAnalysis={() =>
                  setBrief(generateProjectBrief(analysis, questions))
                }
              />
            )}

            {activeTab === "checklist" && (
              <ChecklistPanel items={checklist} onChange={setChecklist} />
            )}
          </div>
        )}

        {/* Privacy note */}
        <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]"
            aria-hidden="true"
          />
          <p>
            <strong>Privacy &amp; Security:</strong> BriefReady does not store
            pasted requests in a database or log raw request text on the server.
            When Server AI Analysis is selected, requests are sent solely to the
            configured provider (Google Gemini or OpenAI). In Deterministic Demo
            Mode, analysis runs locally with rule-based checks.
          </p>
        </div>
      </div>
    </div>
  );
}
