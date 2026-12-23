import { ClipboardPaste, FileText, MessageCircleQuestion, SearchCheck } from "lucide-react";

const STEPS = [
  {
    step: "01",
    icon: ClipboardPaste,
    title: "Paste your request",
    description:
      "Drop in an email, message, or rough inquiry directly from a client. No account or setup needed.",
  },
  {
    step: "02",
    icon: SearchCheck,
    title: "Analyse the requirements",
    description:
      "Every item is classified as Confirmed, Unclear, or Missing—with exact source phrases verified against your text.",
  },
  {
    step: "03",
    icon: MessageCircleQuestion,
    title: "Clarify missing information",
    description:
      "Review prioritised, client-friendly questions ordered by scope, timeline, ownership, and acceptance criteria.",
  },
  {
    step: "04",
    icon: FileText,
    title: "Generate your project brief",
    description:
      "Edit a safe 10-section brief where only confirmed facts are stated as agreed and open items remain To be confirmed.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-b border-slate-200/80 bg-white py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            How It Works
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            Four steps from vague message to reviewable brief.
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative flex flex-col rounded-xl border border-slate-200 bg-[#F8FAFC] p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-slate-400">
                    Step {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
