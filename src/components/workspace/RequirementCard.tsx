"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Pencil,
  Quote,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import {
  REQUIREMENT_CATEGORIES,
  type RequirementCategory,
} from "@/lib/constants";
import { verifyEvidencePhrase } from "@/lib/evidence";
import type { RequirementItem } from "@/lib/types";

interface RequirementCardProps {
  item: RequirementItem;
  originalRequest: string;
  isHighlighted: boolean;
  forceExpand?: boolean;
  onHighlight: (itemId: string) => void;
  onUpdate: (updated: RequirementItem) => void;
  onDelete: (itemId: string, status: RequirementItem["status"]) => void;
}

export function RequirementCard({
  item,
  originalRequest,
  isHighlighted,
  forceExpand,
  onHighlight,
  onUpdate,
  onDelete,
}: RequirementCardProps) {
  const [expanded, setExpanded] = useState(true);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [draftReq, setDraftReq] = useState(item.requirement);
  const [draftCat, setDraftCat] = useState<RequirementCategory>(item.category);
  const [draftEvidence, setDraftEvidence] = useState(
    item.status === "MISSING" ? "" : item.evidence
  );
  const [draftReason, setDraftReason] = useState(
    item.status === "CONFIRMED" ? "" : item.reason
  );
  const [draftClarification, setDraftClarification] = useState(
    item.status === "CONFIRMED" ? "" : item.clarification
  );
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (forceExpand) setExpanded(true);
  }, [forceExpand]);

  const statusMeta =
    item.status === "CONFIRMED"
      ? {
          icon: CheckCircle2,
          badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
          border: isHighlighted
            ? "border-emerald-500 ring-2 ring-emerald-200"
            : "border-emerald-200/80 hover:border-emerald-300",
          iconColor: "text-emerald-600",
        }
      : item.status === "UNCLEAR"
        ? {
            icon: AlertTriangle,
            badge: "bg-amber-50 text-amber-800 border-amber-200",
            border: isHighlighted
              ? "border-amber-500 ring-2 ring-amber-200"
              : "border-amber-200/80 hover:border-amber-300",
            iconColor: "text-amber-600",
          }
        : {
            icon: HelpCircle,
            badge: "bg-rose-50 text-rose-700 border-rose-200",
            border: isHighlighted
              ? "border-rose-500 ring-2 ring-rose-200"
              : "border-rose-200/80 hover:border-rose-300",
            iconColor: "text-rose-600",
          };

  const StatusIcon = statusMeta.icon;

  const startEdit = () => {
    setDraftReq(item.requirement);
    setDraftCat(item.category);
    setDraftEvidence(item.status === "MISSING" ? "" : item.evidence);
    setDraftReason(item.status === "CONFIRMED" ? "" : item.reason);
    setDraftClarification(item.status === "CONFIRMED" ? "" : item.clarification);
    setEditError(null);
    setEditing(true);
    setExpanded(true);
  };

  const handleSave = () => {
    const reqTrim = draftReq.trim();
    if (reqTrim.length < 2) {
      setEditError("Requirement description cannot be empty.");
      return;
    }

    if (item.status === "MISSING") {
      if (draftReason.trim().length < 5 || draftClarification.trim().length < 5) {
        setEditError("Please provide both a reason and a clarification question.");
        return;
      }
      onUpdate({
        ...item,
        requirement: reqTrim,
        category: draftCat,
        evidence: null,
        reason: draftReason.trim(),
        clarification: draftClarification.trim(),
        manuallyReviewed: true,
      });
    } else {
      const verified = verifyEvidencePhrase(originalRequest, draftEvidence);
      if (!verified) {
        setEditError(
          "Evidence must be an exact verbatim phrase from the original request."
        );
        return;
      }
      if (item.status === "CONFIRMED") {
        onUpdate({
          ...item,
          requirement: reqTrim,
          category: draftCat,
          evidence: verified.exactQuote,
          sourceStart: verified.start,
          sourceEnd: verified.end,
          manuallyReviewed: true,
        });
      } else {
        if (draftReason.trim().length < 5 || draftClarification.trim().length < 5) {
          setEditError("Please provide both a reason and a clarification question.");
          return;
        }
        onUpdate({
          ...item,
          requirement: reqTrim,
          category: draftCat,
          evidence: verified.exactQuote,
          sourceStart: verified.start,
          sourceEnd: verified.end,
          reason: draftReason.trim(),
          clarification: draftClarification.trim(),
          manuallyReviewed: true,
        });
      }
    }

    setEditError(null);
    setEditing(false);
  };

  const allEvidence =
    item.status === "MISSING"
      ? []
      : [item.evidence, ...(item.additionalEvidence ?? [])];

  return (
    <article
      id={`item-card-${item.id}`}
      className={`rounded-xl border bg-white p-4 transition-all ${statusMeta.border}`}
    >
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (item.status !== "MISSING") {
              onHighlight(item.id);
            }
            setExpanded((prev) => !prev);
          }}
          className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
          aria-expanded={expanded}
        >
          <StatusIcon
            className={`mt-0.5 h-4 w-4 shrink-0 ${statusMeta.iconColor}`}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${statusMeta.badge}`}
              >
                {item.status}
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {item.category}
              </span>
              {item.manuallyReviewed && (
                <span className="inline-flex items-center gap-1 rounded border border-blue-200 bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
                  <UserCheck className="h-2.5 w-2.5" aria-hidden="true" />
                  Manually Reviewed
                </span>
              )}
            </div>
            <h4 className="mt-1.5 text-sm font-medium leading-snug text-slate-900">
              {item.requirement}
            </h4>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          {!editing && !confirmDelete && (
            <>
              <button
                type="button"
                onClick={startEdit}
                className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                aria-label={`Edit ${item.requirement}`}
                title="Edit item"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                aria-label={`Remove ${item.requirement}`}
                title="Remove item"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
          {confirmDelete && (
            <div className="inline-flex items-center gap-1.5 rounded border border-rose-200 bg-rose-50 px-2 py-1 text-[11px]">
              <button
                type="button"
                onClick={() => onDelete(item.id, item.status)}
                className="font-semibold text-rose-700 hover:underline"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label={expanded ? "Collapse details" : "Expand details"}
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {expanded && !editing && (
        <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3 pl-6 text-xs leading-relaxed">
          <div>
            <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
              <Quote className="h-3 w-3" aria-hidden="true" />
              Source Evidence:
            </span>{" "}
            {item.status === "MISSING" ? (
              <span className="italic text-slate-500">
                Not specified in the original client request.
              </span>
            ) : (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {allEvidence.map((ev, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onHighlight(item.id)}
                    className="inline rounded bg-slate-100 px-1.5 py-0.5 text-left font-mono text-[11px] text-slate-800 hover:bg-blue-50 hover:text-[#1D4ED8]"
                    title="Click to highlight in original request"
                  >
                    &ldquo;{ev}&rdquo;
                  </button>
                ))}
              </div>
            )}
          </div>

          {item.status !== "CONFIRMED" && (
            <>
              <div>
                <span className="font-semibold text-slate-500">
                  {item.status === "UNCLEAR"
                    ? "Why it is unclear:"
                    : "Why it matters:"}
                </span>{" "}
                <span className="text-slate-700">{item.reason}</span>
              </div>
              <div className="rounded-lg bg-slate-50 px-3 py-2">
                <span className="font-semibold text-slate-700">
                  Suggested clarification:
                </span>{" "}
                <span className="text-slate-700">{item.clarification}</span>
              </div>
            </>
          )}
        </div>
      )}

      {editing && (
        <div className="mt-3 space-y-3 border-t border-slate-100 pt-3 text-xs">
          <div>
            <label className="mb-1 block font-medium text-slate-700">
              Requirement
            </label>
            <input
              type="text"
              value={draftReq}
              onChange={(e) => setDraftReq(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-slate-700">
              Category
            </label>
            <select
              value={draftCat}
              onChange={(e) => setDraftCat(e.target.value as RequirementCategory)}
              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-[#2563EB]"
            >
              {REQUIREMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {item.status !== "MISSING" && (
            <div>
              <label className="mb-1 block font-medium text-slate-700">
                Exact Source Evidence (preserved &amp; verified against original
                request)
              </label>
              <input
                type="text"
                value={draftEvidence}
                onChange={(e) => setDraftEvidence(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-[#2563EB]"
              />
            </div>
          )}

          {item.status !== "CONFIRMED" && (
            <>
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  {item.status === "UNCLEAR"
                    ? "Why it is unclear"
                    : "Why it matters"}
                </label>
                <textarea
                  rows={2}
                  value={draftReason}
                  onChange={(e) => setDraftReason(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  Clarification Question
                </label>
                <textarea
                  rows={2}
                  value={draftClarification}
                  onChange={(e) => setDraftClarification(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#2563EB]"
                />
              </div>
            </>
          )}

          {editError && (
            <p role="alert" className="font-medium text-rose-600">
              {editError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setEditError(null);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1 rounded-md bg-[#2563EB] px-3 py-1.5 font-medium text-white hover:bg-[#1D4ED8]"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Save Review
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
