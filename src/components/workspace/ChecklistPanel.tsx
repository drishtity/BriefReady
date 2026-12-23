"use client";

import { useState } from "react";
import {
  Check,
  Clock,
  Copy,
  ListChecks,
  Plus,
  Trash2,
} from "lucide-react";
import { formatChecklistAsText } from "@/lib/checklist-generator";
import { copyTextToClipboard } from "@/lib/clipboard";
import type { ChecklistItem, QuestionPriority } from "@/lib/types";

interface ChecklistPanelProps {
  items: ChecklistItem[];
  onChange: (items: ChecklistItem[]) => void;
}

const DEFAULT_GROUPS = [
  "PROJECT SCOPE",
  "TIMELINE",
  "OWNERSHIP & DEPENDENCIES",
  "DESIGN & UX",
  "TECHNICAL & BUDGET",
  "FINAL APPROVAL",
];

const PRIORITY_BADGE: Record<QuestionPriority, string> = {
  CRITICAL: "bg-rose-50 text-rose-700 border-rose-200",
  IMPORTANT: "bg-amber-50 text-amber-800 border-amber-200",
  OPTIONAL: "bg-slate-100 text-slate-700 border-slate-200",
};

export function ChecklistPanel({ items, onChange }: ChecklistPanelProps) {
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newGroup, setNewGroup] = useState("PROJECT SCOPE");
  const [newPriority, setNewPriority] = useState<QuestionPriority>("IMPORTANT");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const completedCount = items.filter((i) => i.checked).length;
  const awaitingCount = items.filter((i) => i.awaitingClarification).length;
  const pct =
    items.length === 0 ? 0 : Math.round((completedCount / items.length) * 100);

  const grouped = new Map<string, ChecklistItem[]>();
  for (const item of items) {
    const list = grouped.get(item.group) ?? [];
    list.push(item);
    grouped.set(item.group, list);
  }

  const handleToggle = (id: string) => {
    onChange(
      items.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const handleRemove = (id: string) => {
    onChange(items.filter((item) => item.id !== id));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    onChange([
      ...items,
      {
        id: `chk-custom-${Date.now()}`,
        title,
        description: newDesc.trim() || "Added manually during project review.",
        text: title,
        group: newGroup,
        priority: newPriority,
        checked: false,
        awaitingClarification: false,
        relatedRequirement: "Custom pre-project task",
        sourceStatus: "CUSTOM",
      },
    ]);
    setNewTitle("");
    setNewDesc("");
  };

  const handleCopy = async () => {
    const res = await copyTextToClipboard(formatChecklistAsText(items));
    setFeedback(
      res.success
        ? { type: "success", text: "Checklist copied to clipboard." }
        : { type: "error", text: res.error ?? "Could not copy checklist." }
    );
    setTimeout(() => setFeedback(null), 3500);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <ListChecks className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
              Pre-Project Checklist
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Actionable tasks generated from your requirements. Tasks blocked
              on unanswered client questions are flagged{" "}
              <strong className="text-amber-800">Awaiting clarification</strong>{" "}
              and are never auto-completed.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            disabled={items.length === 0}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {feedback?.type === "success" ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            Copy Checklist
          </button>
        </div>

        {/* Completion progress bar */}
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold tabular-nums text-slate-800">
              {completedCount} / {items.length} completed ({pct}%)
            </span>
            {awaitingCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {awaitingCount} task{awaitingCount === 1 ? "" : "s"} awaiting
                client clarification
              </span>
            )}
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {feedback && (
        <p
          role="status"
          className={`rounded-lg border px-3.5 py-2 text-xs font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.text}
        </p>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">
          No checklist items yet. Add custom tasks below if needed.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {Array.from(grouped.entries()).map(([group, groupItems]) => (
            <section
              key={group}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {group}
              </h3>
              <ul className="mt-3 space-y-3">
                {groupItems.map((item) => (
                  <li
                    key={item.id}
                    className={`rounded-lg border p-3 transition-colors ${
                      item.checked
                        ? "border-slate-100 bg-slate-50/70"
                        : item.awaitingClarification
                          ? "border-amber-200/80 bg-amber-50/20"
                          : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => handleToggle(item.id)}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#2563EB]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${PRIORITY_BADGE[item.priority]}`}
                            >
                              {item.priority}
                            </span>
                            {item.awaitingClarification && (
                              <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                                <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                                Awaiting clarification
                              </span>
                            )}
                          </div>
                          <p
                            className={`mt-1.5 text-sm font-medium leading-snug ${
                              item.checked
                                ? "text-slate-400 line-through"
                                : "text-slate-900"
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {item.description}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500">
                            Related: {item.relatedRequirement}
                          </p>
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        className="shrink-0 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Remove checklist item ${item.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <form
        onSubmit={handleAdd}
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
      >
        <h3 className="text-sm font-semibold text-slate-900">
          Add Checklist Task
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Task title (e.g., Confirm domain registrar access)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] sm:col-span-5"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Short description (optional)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] sm:col-span-3"
          />
          <select
            value={newGroup}
            onChange={(e) => setNewGroup(e.target.value)}
            aria-label="Checklist group"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] sm:col-span-2"
          >
            {DEFAULT_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value as QuestionPriority)}
            aria-label="Checklist priority"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] sm:col-span-1"
          >
            <option value="CRITICAL">Crit</option>
            <option value="IMPORTANT">Imp</option>
            <option value="OPTIONAL">Opt</option>
          </select>
          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40 sm:col-span-1"
            aria-label="Add task"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </form>
    </div>
  );
}
