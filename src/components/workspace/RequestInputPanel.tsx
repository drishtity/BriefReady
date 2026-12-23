"use client";

import { useState } from "react";
import {
  AlertCircle,
  FlaskConical,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  MAX_REQUEST_LENGTH,
  MIN_REQUEST_LENGTH,
  SAMPLE_SCENARIOS,
} from "@/lib/constants";
import type { AnalysisMode } from "@/lib/types";

interface RequestInputPanelProps {
  value: string;
  onChange: (value: string) => void;
  onAnalyze: (mode: AnalysisMode) => void;
  onClear: () => void;
  onReset: () => void;
  isLoading: boolean;
  validationError: string | null;
  hasAnalysis: boolean;
  aiConfigured: boolean | null;
  aiProviderName: string | null;
  aiModelName: string | null;
  preferredMode: AnalysisMode;
  onPreferredModeChange: (mode: AnalysisMode) => void;
}

export function RequestInputPanel({
  value,
  onChange,
  onAnalyze,
  onClear,
  onReset,
  isLoading,
  validationError,
  hasAnalysis,
  aiConfigured,
  aiProviderName,
  aiModelName,
  preferredMode,
  onPreferredModeChange,
}: RequestInputPanelProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const charCount = value.length;
  const isOverLimit = charCount > MAX_REQUEST_LENGTH;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    onAnalyze(preferredMode);
  };

  return (
    <section
      aria-labelledby="workspace-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1
            id="workspace-heading"
            className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
          >
            Let&rsquo;s make your project requirements clear.
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Paste a client message, email, or rough inquiry below. BriefReady
            separates confirmed facts from unclear wording, conflicts, and
            missing decisions—without inventing details.
          </p>
        </div>

        {/* Honest provider status badge */}
        <div className="shrink-0">
          {aiConfigured === true ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              AI Ready · {aiProviderName ?? "Configured"}
              {aiModelName ? ` (${aiModelName})` : ""}
            </span>
          ) : aiConfigured === false ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              No API Key · Demo Mode Ready
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-500">
              Checking server status…
            </span>
          )}
        </div>
      </div>

      {/* Clearly labelled sample scenarios — never auto-run analysis */}
      <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Example Scenarios (click to load — does not auto-analyse)
          </span>
          <span className="rounded bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
            Sample Data
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {SAMPLE_SCENARIOS.map((scenario) => (
            <button
              key={scenario.id}
              type="button"
              onClick={() => {
                onChange(scenario.request);
                setConfirmClear(false);
              }}
              disabled={isLoading}
              className="group flex flex-col items-start rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 group-hover:text-[#1D4ED8]">
                  {scenario.label}
                </span>
                <Sparkles
                  className="h-3 w-3 shrink-0 text-[#2563EB]"
                  aria-hidden="true"
                />
              </span>
              <span className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500">
                {scenario.description}
              </span>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="client-request-input"
              className="text-sm font-medium text-slate-800"
            >
              Original Client Request
            </label>
            {confirmClear ? (
              <div className="inline-flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs">
                <span className="font-medium text-rose-800">Clear input?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    setConfirmClear(false);
                  }}
                  className="font-semibold text-rose-700 underline hover:text-rose-900"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                disabled={isLoading || value.length === 0}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear Input
              </button>
            )}
          </div>

          <textarea
            id="client-request-input"
            name="clientRequest"
            rows={7}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              if (confirmClear) setConfirmClear(false);
            }}
            disabled={isLoading}
            placeholder="Paste an unstructured email, chat message, or project inquiry here..."
            aria-describedby="request-input-meta request-validation-error"
            aria-invalid={Boolean(validationError || isOverLimit)}
            className={`block w-full resize-y rounded-lg border bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
              validationError || isOverLimit
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                : "border-slate-300"
            }`}
          />

          <div
            id="request-input-meta"
            className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"
          >
            <span>
              Minimum {MIN_REQUEST_LENGTH} characters · Original wording is
              preserved for exact evidence highlighting.
            </span>
            <span
              className={`tabular-nums font-medium ${
                isOverLimit ? "text-rose-600" : "text-slate-500"
              }`}
            >
              {charCount.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()}{" "}
              characters
            </span>
          </div>
        </div>

        {validationError && (
          <div
            id="request-validation-error"
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
              aria-hidden="true"
            />
            <span>{validationError}</span>
          </div>
        )}

        {/* Mode selector + submit actions */}
        <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
          <fieldset className="flex flex-wrap items-center gap-3">
            <legend className="sr-only">Analysis Mode</legend>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <input
                type="radio"
                name="analysisMode"
                value="ai"
                checked={preferredMode === "ai"}
                onChange={() => onPreferredModeChange("ai")}
                disabled={isLoading}
                className="accent-[#2563EB]"
              />
              <span>Server AI Analysis</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <input
                type="radio"
                name="analysisMode"
                value="demo"
                checked={preferredMode === "demo"}
                onChange={() => onPreferredModeChange("demo")}
                disabled={isLoading}
                className="accent-amber-600"
              />
              <FlaskConical
                className="h-3.5 w-3.5 text-amber-600"
                aria-hidden="true"
              />
              <span>Deterministic Demo Mode</span>
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                NOT AI-GENERATED
              </span>
            </label>
          </fieldset>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasAnalysis &&
              (confirmReset ? (
                <div className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs">
                  <span className="font-medium text-rose-800">
                    Reset all tabs?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onReset();
                      setConfirmReset(false);
                    }}
                    className="font-semibold text-rose-700 underline hover:text-rose-900"
                  >
                    Yes, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  disabled={isLoading}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reset Workspace
                </button>
              ))}
            <button
              type="submit"
              disabled={isLoading || isOverLimit}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Analysing Request…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {hasAnalysis ? "Reanalyse Request" : "Analyse Request"}
                </>
              )}
            </button>
          </div>
        </div>

        {preferredMode === "demo" && (
          <p className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-900">
            <strong>NOT AI-GENERATED (Deterministic Demo Mode):</strong> Uses
            local rule-based extraction, contextual ambiguity checks, conflict
            detection, and verbatim evidence verification—never an external AI
            model.
          </p>
        )}

        {preferredMode === "ai" && aiConfigured === true && (
          <p className="rounded-lg border border-blue-100 bg-[#EFF6FF]/60 px-3.5 py-2 text-xs text-slate-700">
            Server AI Analysis sends your pasted request solely to the
            configured provider (<strong>{aiProviderName}</strong>
            {aiModelName ? ` · ${aiModelName}` : ""}) for structured extraction.
            Requests are not stored in a database.
          </p>
        )}

        {preferredMode === "ai" && aiConfigured === false && (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
            No AI API key is currently configured on the server. Add{" "}
            <code className="rounded bg-slate-200/70 px-1 py-0.5 text-[11px]">
              GEMINI_API_KEY
            </code>{" "}
            (recommended) or{" "}
            <code className="rounded bg-slate-200/70 px-1 py-0.5 text-[11px]">
              OPENAI_API_KEY
            </code>{" "}
            to enable real AI analysis, or switch to{" "}
            <strong className="text-slate-800">Deterministic Demo Mode</strong>.
          </p>
        )}
      </form>
    </section>
  );
}
