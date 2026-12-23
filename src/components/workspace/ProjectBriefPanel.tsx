"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileText,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import {
  formatBriefAsText,
  formatSectionAsText,
} from "@/lib/brief-generator";
import { copyTextToClipboard } from "@/lib/clipboard";
import { NOT_SPECIFIED_LABEL } from "@/lib/constants";
import { exportBriefToPdf } from "@/lib/pdf-export";
import type { BriefSection, ProjectBrief } from "@/lib/types";

interface ProjectBriefPanelProps {
  brief: ProjectBrief;
  onChange: (updated: ProjectBrief) => void;
  onResetFromAnalysis: () => void;
}

export function ProjectBriefPanel({
  brief,
  onChange,
  onResetFromAnalysis,
}: ProjectBriefPanelProps) {
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [sessionSavedAt, setSessionSavedAt] = useState<string | null>(null);

  const markSessionUpdated = () => {
    setSessionSavedAt(
      new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    );
  };

  const handleExportPdf = () => {
    try {
      exportBriefToPdf(brief);
      setStatusMessage({
        type: "success",
        text: "Project Brief exported as a downloadable PDF.",
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Could not generate the PDF export. Please try copying the brief as text instead.",
      });
    }
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleCopyBrief = async () => {
    const res = await copyTextToClipboard(formatBriefAsText(brief));
    if (res.success) {
      setCopiedId("ALL");
      setStatusMessage({
        type: "success",
        text: "Complete project brief copied to clipboard.",
      });
    } else {
      setStatusMessage({
        type: "error",
        text: res.error ?? "Failed to copy brief.",
      });
    }
    setTimeout(() => {
      setCopiedId(null);
      setStatusMessage(null);
    }, 3500);
  };

  const handleCopySection = async (section: BriefSection) => {
    const res = await copyTextToClipboard(formatSectionAsText(section));
    if (res.success) {
      setCopiedId(section.id);
      setStatusMessage({
        type: "success",
        text: `Copied "${section.title}".`,
      });
    } else {
      setStatusMessage({
        type: "error",
        text: res.error ?? "Failed to copy section.",
      });
    }
    setTimeout(() => {
      setCopiedId(null);
      setStatusMessage(null);
    }, 3000);
  };

  const handleTitleChange = (title: string) => {
    onChange({ ...brief, title });
    markSessionUpdated();
  };

  const handleSectionChange = (id: string, content: string) => {
    onChange({
      ...brief,
      sections: brief.sections.map((s) =>
        s.id === id ? { ...s, content } : s
      ),
    });
    markSessionUpdated();
  };

  const handleSectionTitleChange = (id: string, title: string) => {
    onChange({
      ...brief,
      sections: brief.sections.map((s) => (s.id === id ? { ...s, title } : s)),
    });
    markSessionUpdated();
  };

  const handleRemoveSection = (id: string) => {
    onChange({
      ...brief,
      sections: brief.sections.filter((s) => s.id !== id),
    });
    markSessionUpdated();
  };

  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newSectionTitle.trim();
    if (!title) return;
    const nextNumber = brief.sections.length + 1;
    onChange({
      ...brief,
      sections: [
        ...brief.sections,
        {
          id: `custom-${Date.now()}`,
          title: `${nextNumber}. ${title}`,
          content: NOT_SPECIFIED_LABEL,
          isConfirmedOnly: false,
          hasConfirmedFacts: false,
          removable: true,
        },
      ],
    });
    setNewSectionTitle("");
    markSessionUpdated();
  };

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Editable 14-Section Project Brief
              </span>
              {sessionSavedAt && (
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  Edited in session ({sessionSavedAt})
                </span>
              )}
            </div>

            <label htmlFor="brief-title-input" className="sr-only">
              Project Brief Title
            </label>
            <input
              id="brief-title-input"
              type="text"
              value={brief.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              className="mt-2 w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-xl font-semibold text-slate-900 hover:border-slate-200 focus:border-[#2563EB] focus:bg-white"
            />
            <p className="mt-1 text-xs text-slate-500">
              Edits persist in this browser session (no permanent database
              storage).
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onResetFromAnalysis}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Regenerate
            </button>
            <button
              type="button"
              onClick={handleCopyBrief}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              {copiedId === "ALL" ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Copied Brief
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy Text
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-[#1D4ED8]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export PDF
            </button>
          </div>
        </div>

        {/* Safety reminder */}
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-blue-200 bg-[#EFF6FF] px-3.5 py-2.5 text-xs text-slate-700">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]"
            aria-hidden="true"
          />
          <span>
            <strong>Evidence-First Brief:</strong> Unavailable fields strictly
            read <strong>&ldquo;{NOT_SPECIFIED_LABEL}&rdquo;</strong> Confirmed
            client clarifications are tagged{" "}
            <code className="rounded bg-white px-1 py-0.5 text-[11px]">
              [Confirmed via Clarification]
            </code>{" "}
            so they remain distinguishable from original request quotes.
          </span>
        </div>
      </div>

      {statusMessage && (
        <p
          role="status"
          className={`rounded-lg border px-3.5 py-2 text-xs font-medium ${
            statusMessage.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {statusMessage.text}
        </p>
      )}

      {/* Editable sections */}
      <div className="space-y-4">
        {brief.sections.map((section) => (
          <section
            key={section.id}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={section.title}
                  onChange={(e) =>
                    handleSectionTitleChange(section.id, e.target.value)
                  }
                  aria-label={`Section heading for ${section.title}`}
                  className="min-w-[200px] flex-1 rounded border border-transparent px-1 py-0.5 text-sm font-semibold text-slate-900 hover:border-slate-200 focus:border-[#2563EB]"
                />
                {section.isConfirmedOnly &&
                  !section.hasConfirmedFacts &&
                  !section.hasClarifiedFacts && (
                    <span className="shrink-0 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                      Not Specified
                    </span>
                  )}
                {section.isConfirmedOnly && section.hasConfirmedFacts && (
                  <span className="shrink-0 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                    Confirmed Facts
                  </span>
                )}
                {section.hasClarifiedFacts && (
                  <span className="shrink-0 rounded border border-blue-200 bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-medium text-[#1D4ED8]">
                    Includes Clarification
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopySection(section)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                >
                  {copiedId === section.id ? (
                    <>
                      <Check
                        className="h-3 w-3 text-emerald-600"
                        aria-hidden="true"
                      />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
                {section.removable && (
                  <button
                    type="button"
                    onClick={() => handleRemoveSection(section.id)}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Remove section ${section.title}`}
                    title="Remove section"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <textarea
              rows={Math.max(
                2,
                Math.min(10, section.content.split("\n").length + 1)
              )}
              value={section.content}
              onChange={(e) => handleSectionChange(section.id, e.target.value)}
              aria-label={`Content for ${section.title}`}
              className="mt-3 block w-full resize-y rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-[#2563EB] focus:bg-white"
            />
          </section>
        ))}
      </div>

      {/* Add custom section */}
      <form
        onSubmit={handleAddSection}
        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={newSectionTitle}
          onChange={(e) => setNewSectionTitle(e.target.value)}
          placeholder="Add a custom brief section (e.g., Post-Launch Support)"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB]"
        />
        <button
          type="submit"
          disabled={!newSectionTitle.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Section
        </button>
      </form>
    </div>
  );
}
