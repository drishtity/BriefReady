"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MessageCircleQuestion,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { copyTextToClipboard } from "@/lib/clipboard";
import {
  REQUIREMENT_CATEGORIES,
  type RequirementCategory,
} from "@/lib/constants";
import type {
  ClarificationQuestion,
  QuestionPriority,
} from "@/lib/types";

interface ClarificationQuestionsPanelProps {
  questions: ClarificationQuestion[];
  onChange: (questions: ClarificationQuestion[]) => void;
  onSaveAnswer: (questionId: string, answer: string) => void;
  onConfirmResolved: (questionId: string) => void;
  onReopenQuestion: (questionId: string) => void;
}

const PRIORITY_STYLES: Record<QuestionPriority, string> = {
  CRITICAL: "bg-rose-50 text-rose-700 border-rose-200",
  IMPORTANT: "bg-amber-50 text-amber-800 border-amber-200",
  OPTIONAL: "bg-slate-100 text-slate-700 border-slate-200",
};

const PRIORITY_ORDER: readonly QuestionPriority[] = [
  "CRITICAL",
  "IMPORTANT",
  "OPTIONAL",
];

export function ClarificationQuestionsPanel({
  questions,
  onChange,
  onSaveAnswer,
  onConfirmResolved,
  onReopenQuestion,
}: ClarificationQuestionsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftQuestionText, setDraftQuestionText] = useState("");
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  const [newQuestion, setNewQuestion] = useState("");
  const [newCategory, setNewCategory] = useState<RequirementCategory>(
    "Scope and Deliverables"
  );
  const [newPriority, setNewPriority] = useState<QuestionPriority>("IMPORTANT");
  const [copyFeedback, setCopyFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const resolvedCount = questions.filter(
    (q) => q.resolutionStatus === "RESOLVED"
  ).length;
  const awaitingConfirmCount = questions.filter(
    (q) => q.resolutionStatus === "ANSWERED_UNCONFIRMED"
  ).length;

  const handleCopyAll = async () => {
    const text = questions
      .map((q, i) => {
        const answerLine =
          q.answer.trim().length > 0
            ? `\n   Answer (${q.resolutionStatus}): ${q.answer.trim()}`
            : "";
        return `${i + 1}. [${q.priority} · ${q.category}] ${q.question}\n   Related: ${q.relatedRequirement}\n   Why it matters: ${q.reason}${answerLine}`;
      })
      .join("\n\n");
    const res = await copyTextToClipboard(text);
    setCopyFeedback(
      res.success
        ? { type: "success", message: "All clarification questions copied." }
        : { type: "error", message: res.error ?? "Could not copy questions." }
    );
    setTimeout(() => setCopyFeedback(null), 3500);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    const formatted = trimmed.endsWith("?") ? trimmed : `${trimmed}?`;
    onChange([
      ...questions,
      {
        id: `q-custom-${Date.now()}`,
        question: formatted,
        category: newCategory,
        priority: newPriority,
        reason: "Added manually during review.",
        relatedRequirement: "Custom project clarification",
        sourceStatus: "CUSTOM",
        answer: "",
        resolutionStatus: "UNANSWERED",
      },
    ]);
    setNewQuestion("");
  };

  const handleSaveQuestionText = (id: string) => {
    const trimmed = draftQuestionText.trim();
    if (!trimmed) return;
    onChange(
      questions.map((q) => (q.id === id ? { ...q, question: trimmed } : q))
    );
    setEditingId(null);
  };

  const handleRemove = (id: string) => {
    onChange(questions.filter((q) => q.id !== id));
  };

  const handleAnswerSaveClick = (q: ClarificationQuestion) => {
    const text = (draftAnswers[q.id] ?? q.answer).trim();
    if (!text) return;
    onSaveAnswer(q.id, text);
    setSavedNoticeId(q.id);
    setTimeout(() => setSavedNoticeId(null), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header & progress summary */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <MessageCircleQuestion
                className="h-5 w-5 text-[#2563EB]"
                aria-hidden="true"
              />
              Client Clarification Workflow ({questions.length})
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Record client answers below. Confirmed answers remain clearly
              distinguishable from the original request and automatically update
              the Project Brief and Pre-Project Checklist.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyAll}
            disabled={questions.length === 0}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            Copy Questions
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {resolvedCount} Resolved &amp; Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-800">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {awaitingConfirmCount} Answered (Needs Confirmation)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
            {questions.length - resolvedCount - awaitingConfirmCount} Unanswered
          </span>
        </div>
      </div>

      {copyFeedback && (
        <p
          role="status"
          className={`rounded-lg border px-3.5 py-2 text-xs font-medium ${
            copyFeedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {copyFeedback.message}
        </p>
      )}

      {questions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">
          No open clarification questions remain. You can add custom questions
          below if needed.
        </div>
      ) : (
        <div className="space-y-6">
          {PRIORITY_ORDER.map((priority) => {
            const group = questions.filter((q) => q.priority === priority);
            if (group.length === 0) return null;

            return (
              <section key={priority} className="space-y-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-bold tracking-wide ${PRIORITY_STYLES[priority]}`}
                  >
                    {priority}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {group.length} question{group.length === 1 ? "" : "s"}
                  </span>
                </div>

                {group.map((q) => {
                  const isEditingQuestion = editingId === q.id;
                  const currentDraft = draftAnswers[q.id] ?? q.answer;
                  const isResolved = q.resolutionStatus === "RESOLVED";
                  const isPendingConfirm =
                    q.resolutionStatus === "ANSWERED_UNCONFIRMED";

                  return (
                    <article
                      key={q.id}
                      className={`rounded-xl border bg-white p-5 transition-colors ${
                        isResolved
                          ? "border-emerald-200 bg-emerald-50/20"
                          : isPendingConfirm
                            ? "border-amber-300"
                            : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${PRIORITY_STYLES[q.priority]}`}
                            >
                              {q.priority}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              {q.category}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                              {q.sourceStatus}
                            </span>
                            {isResolved && (
                              <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                <CheckCircle2
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                Confirmed Resolved
                              </span>
                            )}
                            {isPendingConfirm && (
                              <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                Awaiting Your Confirmation
                              </span>
                            )}
                          </div>

                          {isEditingQuestion ? (
                            <div className="mt-2 space-y-2">
                              <textarea
                                rows={2}
                                value={draftQuestionText}
                                onChange={(e) =>
                                  setDraftQuestionText(e.target.value)
                                }
                                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB]"
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700"
                                >
                                  <X className="h-3 w-3" aria-hidden="true" />
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveQuestionText(q.id)}
                                  className="inline-flex items-center gap-1 rounded-md bg-[#2563EB] px-2.5 py-1 text-xs font-medium text-white"
                                >
                                  <Check className="h-3 w-3" aria-hidden="true" />
                                  Save Question
                                </button>
                              </div>
                            </div>
                          ) : (
                            <h3 className="mt-2 text-sm font-semibold text-slate-900">
                              {q.question}
                            </h3>
                          )}

                          <p className="mt-1 text-xs text-slate-600">
                            <span className="font-medium text-slate-700">
                              Related requirement:
                            </span>{" "}
                            {q.relatedRequirement}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">
                            <span className="font-medium text-slate-700">
                              Why it matters:
                            </span>{" "}
                            {q.reason}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(q.id);
                              setDraftQuestionText(q.question);
                            }}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            aria-label="Edit question text"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemove(q.id)}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Remove question"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Interactive answer & explicit confirmation controls */}
                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <label
                          htmlFor={`answer-${q.id}`}
                          className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                          Client Clarification Answer (kept separate from
                          original client evidence)
                        </label>
                        <textarea
                          id={`answer-${q.id}`}
                          rows={2}
                          disabled={isResolved}
                          value={currentDraft}
                          onChange={(e) =>
                            setDraftAnswers((prev) => ({
                              ...prev,
                              [q.id]: e.target.value,
                            }))
                          }
                          placeholder="Enter the client's reply once confirmed..."
                          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] disabled:bg-emerald-50/50 disabled:text-slate-700"
                        />

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs text-slate-500">
                            {savedNoticeId === q.id && (
                              <span className="font-medium text-emerald-700">
                                Answer saved. Please confirm resolution to sync
                                into Brief &amp; Checklist.
                              </span>
                            )}
                            {isResolved && q.resolvedAt && (
                              <span className="text-emerald-700">
                                Confirmed resolved at{" "}
                                {new Date(q.resolvedAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}{" "}
                                · Synced to Project Brief
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {!isResolved && (
                              <button
                                type="button"
                                onClick={() => handleAnswerSaveClick(q)}
                                disabled={!currentDraft.trim()}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Save Answer
                              </button>
                            )}

                            {isPendingConfirm && (
                              <button
                                type="button"
                                onClick={() => onConfirmResolved(q.id)}
                                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <CheckCircle2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Confirm as Resolved
                              </button>
                            )}

                            {isResolved && (
                              <button
                                type="button"
                                onClick={() => onReopenQuestion(q.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                <RotateCcw
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                Reopen
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            );
          })}
        </div>
      )}

      {/* Add custom question */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <h3 className="text-sm font-semibold text-slate-900">
          Add a Custom Clarification Question
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            type="text"
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            placeholder="e.g., Will you need multi-language support at launch?"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] sm:col-span-6"
          />
          <select
            value={newCategory}
            onChange={(e) =>
              setNewCategory(e.target.value as RequirementCategory)
            }
            aria-label="Question category"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] sm:col-span-3"
          >
            {REQUIREMENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            value={newPriority}
            onChange={(e) =>
              setNewPriority(e.target.value as QuestionPriority)
            }
            aria-label="Question priority"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] sm:col-span-2"
          >
            <option value="CRITICAL">Critical</option>
            <option value="IMPORTANT">Important</option>
            <option value="OPTIONAL">Optional</option>
          </select>
          <button
            type="submit"
            disabled={!newQuestion.trim()}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40 sm:col-span-1"
            aria-label="Add question"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </form>
    </div>
  );
}
