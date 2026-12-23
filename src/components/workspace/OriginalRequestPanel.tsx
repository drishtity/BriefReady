"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Eye, EyeOff, Quote } from "lucide-react";
import { buildEvidenceSpans } from "@/lib/evidence";
import type {
  ConfirmedRequirement,
  ConflictItem,
  UnclearRequirement,
} from "@/lib/types";

interface OriginalRequestPanelProps {
  originalRequest: string;
  confirmed: ConfirmedRequirement[];
  unclear: UnclearRequirement[];
  conflicts: ConflictItem[];
  activeItemId: string | null;
  onSelectSpanItem: (itemId: string) => void;
}

export function OriginalRequestPanel({
  originalRequest,
  confirmed,
  unclear,
  conflicts,
  activeItemId,
  onSelectSpanItem,
}: OriginalRequestPanelProps) {
  const [highlightsEnabled, setHighlightsEnabled] = useState(true);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const spans = useMemo(() => {
    if (!highlightsEnabled) return [];
    return buildEvidenceSpans(
      originalRequest,
      confirmed,
      unclear,
      activeItemId,
      conflicts
    );
  }, [
    originalRequest,
    confirmed,
    unclear,
    conflicts,
    activeItemId,
    highlightsEnabled,
  ]);

  // Smoothly scroll the first matching highlight into view inside the sticky pane
  useEffect(() => {
    if (!activeItemId || !highlightsEnabled || !containerRef.current) return;
    const target = containerRef.current.querySelector<HTMLElement>(
      `[data-evidence-item="${CSS.escape(activeItemId)}"]`
    );
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeItemId, highlightsEnabled]);

  const segments = useMemo(() => {
    if (spans.length === 0) {
      return [{ type: "text" as const, text: originalRequest }];
    }

    const out: Array<
      | { type: "text"; text: string }
      | {
          type: "span";
          text: string;
          status: "CONFIRMED" | "UNCLEAR" | "CONFLICT";
          itemId: string;
          requirement: string;
        }
    > = [];

    let cursor = 0;
    for (const span of spans) {
      if (span.start > cursor) {
        out.push({
          type: "text",
          text: originalRequest.slice(cursor, span.start),
        });
      }
      out.push({
        type: "span",
        text: originalRequest.slice(span.start, span.end),
        status: span.status,
        itemId: span.itemId,
        requirement: span.requirement,
      });
      cursor = span.end;
    }
    if (cursor < originalRequest.length) {
      out.push({ type: "text", text: originalRequest.slice(cursor) });
    }
    return out;
  }, [originalRequest, spans]);

  return (
    <aside
      aria-label="Original Client Request Reference"
      className="rounded-xl border border-slate-200 bg-white shadow-xs lg:sticky lg:top-20"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <Quote className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">
            Original Request
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setHighlightsEnabled((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          {highlightsEnabled ? (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              Hide highlights
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Highlight evidence
            </>
          )}
        </button>
      </div>

      <div
        ref={containerRef}
        className="scroll-pane max-h-[440px] overflow-y-auto px-4 py-4"
      >
        <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-800">
          {segments.map((seg, idx) => {
            if (seg.type === "text") {
              return <span key={idx}>{seg.text}</span>;
            }
            const isActive = seg.itemId === activeItemId;
            const styleClasses =
              seg.status === "CONFIRMED"
                ? isActive
                  ? "bg-emerald-200 text-emerald-950 ring-2 ring-emerald-500"
                  : "bg-emerald-100 text-emerald-900 hover:bg-emerald-200"
                : seg.status === "CONFLICT"
                  ? isActive
                    ? "bg-rose-200 text-rose-950 ring-2 ring-rose-500"
                    : "bg-rose-100 text-rose-900 underline decoration-rose-400 decoration-wavy underline-offset-2 hover:bg-rose-200"
                  : isActive
                    ? "bg-amber-200 text-amber-950 ring-2 ring-amber-500"
                    : "bg-amber-100 text-amber-900 hover:bg-amber-200";

            return (
              <mark
                key={`${seg.itemId}-${idx}`}
                role="button"
                tabIndex={0}
                data-evidence-item={seg.itemId}
                onClick={() => onSelectSpanItem(seg.itemId)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectSpanItem(seg.itemId);
                  }
                }}
                title={`${seg.status}: ${seg.requirement} (Click to jump to requirement card)`}
                className={`cursor-pointer rounded px-1 py-0.5 transition-all ${styleClasses}`}
              >
                {seg.text}
              </mark>
            );
          })}
        </p>
      </div>

      {/* Clear evidence legend */}
      <div className="space-y-1.5 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-200 ring-1 ring-emerald-400" />
            Confirmed evidence
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-200 ring-1 ring-amber-400" />
            Unclear wording
          </span>
          {conflicts.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-200 ring-1 ring-rose-400" />
              Conflict statement
            </span>
          )}
        </div>
        <p className="text-slate-500">
          Missing decisions have no source quotation to highlight and are listed
          separately. Click any highlight or requirement card to cross-navigate.
        </p>
      </div>
    </aside>
  );
}
