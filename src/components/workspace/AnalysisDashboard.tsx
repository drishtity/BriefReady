"use client";

import { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Info,
  RefreshCw,
} from "lucide-react";
import type { AnalysisResult, RequirementItem } from "@/lib/types";
import { OriginalRequestPanel } from "./OriginalRequestPanel";
import { RequirementCard } from "./RequirementCard";

interface AnalysisDashboardProps {
  analysis: AnalysisResult;
  hasEditedAnalysis: boolean;
  onUpdateItem: (updated: RequirementItem) => void;
  onDeleteItem: (itemId: string, status: RequirementItem["status"]) => void;
  onRegenerateOutputs: () => void;
  onProceedToBrief: () => void;
  onReanalyse: () => void;
}

export function AnalysisDashboard({
  analysis,
  hasEditedAnalysis,
  onUpdateItem,
  onDeleteItem,
  onRegenerateOutputs,
  onProceedToBrief,
  onReanalyse,
}: AnalysisDashboardProps) {
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "CONFIRMED" | "UNCLEAR" | "MISSING"
  >("ALL");

  const handleSelectSpanItem = (itemId: string) => {
    setActiveItemId(itemId);
    // Ensure the clicked item's section is visible even if filtered
    if (analysis.confirmed.some((c) => c.id === itemId)) {
      if (statusFilter !== "ALL" && statusFilter !== "CONFIRMED") {
        setStatusFilter("ALL");
      }
    } else if (analysis.unclear.some((u) => u.id === itemId)) {
      if (statusFilter !== "ALL" && statusFilter !== "UNCLEAR") {
        setStatusFilter("ALL");
      }
    }
    setTimeout(() => {
      const el =
        document.getElementById(`item-card-${itemId}`) ??
        document.getElementById(`conflict-card-${itemId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 30);
  };

  const confirmedCount = analysis.confirmed.length;
  const unclearCount = analysis.unclear.length;
  const missingCount = analysis.missing.length;
  const conflictsCount = (analysis.conflicts ?? []).length;

  return (
    <div className="space-y-6">
      {/* Honest source banner */}
      {analysis.source === "deterministic-demo" ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <FlaskConical
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <strong className="font-semibold">
                Deterministic Demo Mode (Rule-Based Analysis)
              </strong>{" "}
              — Results were produced by local pattern, ambiguity, and conflict
              rules, <strong>not</strong> by an external AI model.
            </div>
          </div>
          <span className="shrink-0 rounded bg-amber-200 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-amber-950">
            NOT AI-GENERATED
          </span>
        </div>
      ) : (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-[#EFF6FF] px-4 py-2.5 text-xs text-slate-700"
        >
          <span className="inline-flex items-center gap-1.5 font-medium text-[#1D4ED8]">
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            Live AI Analysis · Provider: {analysis.provider}
            {analysis.model ? ` (${analysis.model})` : ""}
          </span>
          <span className="text-slate-600">
            All Confirmed, Unclear &amp; Conflict quotes verified verbatim
            against source
          </span>
        </div>
      )}

      {/* Pipeline integrity notices */}
      {analysis.warnings.filter((w) => !w.includes("NOT AI-GENERATED")).length >
        0 && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700">
          <p className="font-semibold text-slate-900">
            Evidence &amp; Pipeline Integrity Notices
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {analysis.warnings
              .filter((w) => !w.includes("NOT AI-GENERATED"))
              .map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
          </ul>
        </div>
      )}

      {/* Dynamically calculated summary cards (no fake confidence scores) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "CONFIRMED" ? "ALL" : "CONFIRMED"
            )
          }
          className={`flex items-center justify-between rounded-xl border bg-white p-4 text-left transition-all ${
            statusFilter === "CONFIRMED"
              ? "border-emerald-500 ring-2 ring-emerald-100"
              : "border-slate-200 hover:border-emerald-300"
          }`}
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Confirmed
            </p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900">
              {confirmedCount}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Explicitly stated with evidence
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === "UNCLEAR" ? "ALL" : "UNCLEAR"))
          }
          className={`flex items-center justify-between rounded-xl border bg-white p-4 text-left transition-all ${
            statusFilter === "UNCLEAR"
              ? "border-amber-500 ring-2 ring-amber-100"
              : "border-slate-200 hover:border-amber-300"
          }`}
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              Unclear
            </p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900">
              {unclearCount}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Vague or incomplete wording
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter((prev) => (prev === "MISSING" ? "ALL" : "MISSING"))
          }
          className={`flex items-center justify-between rounded-xl border bg-white p-4 text-left transition-all ${
            statusFilter === "MISSING"
              ? "border-rose-500 ring-2 ring-rose-100"
              : "border-slate-200 hover:border-rose-300"
          }`}
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">
              Missing
            </p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900">
              {missingCount}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Unaddressed decisions{conflictsCount > 0 ? ` · ${conflictsCount} conflict${conflictsCount === 1 ? "" : "s"}` : ""}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
          </span>
        </button>
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-slate-600">Filter view:</span>
          {(["ALL", "CONFIRMED", "UNCLEAR", "MISSING"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                statusFilter === tab
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab === "ALL" ? "All Statuses" : tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasEditedAnalysis && (
            <button
              type="button"
              onClick={onRegenerateOutputs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-[#EFF6FF] px-3 py-1.5 text-xs font-medium text-[#1D4ED8] hover:bg-blue-100"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Sync Questions, Brief &amp; Checklist
            </button>
          )}
          <button
            type="button"
            onClick={onReanalyse}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Reanalyse
          </button>
          <button
            type="button"
            onClick={onProceedToBrief}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8]"
          >
            Review Project Brief
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main split review area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <OriginalRequestPanel
            originalRequest={analysis.originalRequest}
            confirmed={analysis.confirmed}
            unclear={analysis.unclear}
            conflicts={analysis.conflicts ?? []}
            activeItemId={activeItemId}
            onSelectSpanItem={handleSelectSpanItem}
          />
        </div>

        <div className="space-y-8 lg:col-span-7">
          {/* POTENTIAL CONTRADICTIONS / CONFLICTS */}
          {conflictsCount > 0 && statusFilter === "ALL" && (
            <section aria-labelledby="conflicts-heading">
              <div className="mb-3 flex items-center justify-between">
                <h3
                  id="conflicts-heading"
                  className="flex items-center gap-2 text-sm font-semibold text-rose-900"
                >
                  <AlertOctagon
                    className="h-4 w-4 text-rose-600"
                    aria-hidden="true"
                  />
                  Potential Contradictions ({conflictsCount})
                </h3>
                <span className="text-xs text-slate-500">
                  Requires immediate client resolution
                </span>
              </div>
              <div className="space-y-3">
                {analysis.conflicts.map((conflict) => {
                  const isAct = activeItemId === conflict.id;
                  return (
                    <article
                      key={conflict.id}
                      id={`conflict-card-${conflict.id}`}
                      onClick={() =>
                        setActiveItemId((prev) =>
                          prev === conflict.id ? null : conflict.id
                        )
                      }
                      className={`cursor-pointer rounded-xl border bg-rose-50/40 p-4 transition-all ${
                        isAct
                          ? "border-rose-500 ring-2 ring-rose-200"
                          : "border-rose-300 hover:border-rose-400"
                      }`}
                    >
                      <span className="inline-flex rounded border border-rose-300 bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-rose-800">
                        CONFLICT
                      </span>
                      <h4 className="mt-1.5 text-sm font-semibold text-slate-900">
                        {conflict.title}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700">
                        {conflict.description}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="rounded bg-white px-2 py-0.5 font-mono text-rose-900 ring-1 ring-rose-200">
                          &ldquo;{conflict.evidenceA}&rdquo;
                        </span>
                        <span className="font-semibold text-rose-600">vs</span>
                        <span className="rounded bg-white px-2 py-0.5 font-mono text-rose-900 ring-1 ring-rose-200">
                          &ldquo;{conflict.evidenceB}&rdquo;
                        </span>
                      </div>
                      <p className="mt-2.5 rounded-lg bg-white px-3 py-2 text-xs text-slate-700">
                        <strong>Clarification needed:</strong>{" "}
                        {conflict.clarification}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* CONFIRMED SECTION */}
          {(statusFilter === "ALL" || statusFilter === "CONFIRMED") && (
            <section aria-labelledby="confirmed-heading">
              <div className="mb-3 flex items-center justify-between">
                <h3
                  id="confirmed-heading"
                  className="flex items-center gap-2 text-sm font-semibold text-emerald-800"
                >
                  <CheckCircle2
                    className="h-4 w-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  Confirmed Requirements ({confirmedCount})
                </h3>
                <span className="text-xs text-slate-500">
                  Verified verbatim quotes
                </span>
              </div>
              {confirmedCount === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
                  No explicitly confirmed requirements were found in this
                  request. BriefReady will not invent facts to fill this list.
                </div>
              ) : (
                <div className="space-y-3">
                  {analysis.confirmed.map((item) => (
                    <RequirementCard
                      key={item.id}
                      item={item}
                      originalRequest={analysis.originalRequest}
                      isHighlighted={activeItemId === item.id}
                      forceExpand={activeItemId === item.id}
                      onHighlight={(id) =>
                        setActiveItemId((prev) => (prev === id ? null : id))
                      }
                      onUpdate={onUpdateItem}
                      onDelete={onDeleteItem}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* UNCLEAR SECTION */}
          {(statusFilter === "ALL" || statusFilter === "UNCLEAR") && (
            <section aria-labelledby="unclear-heading">
              <div className="mb-3 flex items-center justify-between">
                <h3
                  id="unclear-heading"
                  className="flex items-center gap-2 text-sm font-semibold text-amber-800"
                >
                  <AlertTriangle
                    className="h-4 w-4 text-amber-600"
                    aria-hidden="true"
                  />
                  Unclear Requirements ({unclearCount})
                </h3>
                <span className="text-xs text-slate-500">
                  Needs clarification before commitment
                </span>
              </div>
              {unclearCount === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
                  No ambiguous wording detected in this request.
                </div>
              ) : (
                <div className="space-y-3">
                  {analysis.unclear.map((item) => (
                    <RequirementCard
                      key={item.id}
                      item={item}
                      originalRequest={analysis.originalRequest}
                      isHighlighted={activeItemId === item.id}
                      forceExpand={activeItemId === item.id}
                      onHighlight={(id) =>
                        setActiveItemId((prev) => (prev === id ? null : id))
                      }
                      onUpdate={onUpdateItem}
                      onDelete={onDeleteItem}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* MISSING SECTION */}
          {(statusFilter === "ALL" || statusFilter === "MISSING") && (
            <section aria-labelledby="missing-heading">
              <div className="mb-3 flex items-center justify-between">
                <h3
                  id="missing-heading"
                  className="flex items-center gap-2 text-sm font-semibold text-rose-800"
                >
                  <HelpCircle
                    className="h-4 w-4 text-rose-600"
                    aria-hidden="true"
                  />
                  Missing Decisions ({missingCount})
                </h3>
                <span className="text-xs text-slate-500">
                  No fabricated source quotes
                </span>
              </div>
              {missingCount === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
                  No critical missing decisions flagged.
                </div>
              ) : (
                <div className="space-y-3">
                  {analysis.missing.map((item) => (
                    <RequirementCard
                      key={item.id}
                      item={item}
                      originalRequest={analysis.originalRequest}
                      isHighlighted={activeItemId === item.id}
                      forceExpand={activeItemId === item.id}
                      onHighlight={setActiveItemId}
                      onUpdate={onUpdateItem}
                      onDelete={onDeleteItem}
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
