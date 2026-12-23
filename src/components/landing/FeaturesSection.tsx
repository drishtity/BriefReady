import {
  AlertTriangle,
  CopyCheck,
  FileEdit,
  ListChecks,
  Quote,
  SearchX,
} from "lucide-react";

const FEATURES = [
  {
    icon: Quote,
    title: "Evidence-Based Extraction",
    description:
      "Every Confirmed and Unclear item must cite an exact verbatim substring from the original request. Unverified quotes are automatically rejected.",
  },
  {
    icon: AlertTriangle,
    title: "Ambiguity Detection",
    description:
      "Contextual checks catch vague terms like modern, simple, quickly, ASAP, scalable, and user-friendly so subjective language is never treated as concrete scope.",
  },
  {
    icon: SearchX,
    title: "Missing-Decision Identification",
    description:
      "Surfaces unaddressed essentials—content ownership, asset supply, deadlines, approvals, and acceptance criteria—without fabricating quotes.",
  },
  {
    icon: ListChecks,
    title: "Prioritised Clarification Questions",
    description:
      "Generates practical, client-friendly questions ordered by risk (scope, timeline, ownership, acceptance) that you can edit, add to, or remove.",
  },
  {
    icon: FileEdit,
    title: "Editable Project Briefs",
    description:
      "Builds a 10-section brief strictly from confirmed facts. Unclear and missing decisions stay clearly marked as “To be confirmed.”",
  },
  {
    icon: CopyCheck,
    title: "Copy-Ready Handoff Output",
    description:
      "Copy the complete brief, individual sections, all clarification questions, or the pre-project checklist directly into email or docs.",
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="border-b border-slate-200/80 bg-[#F8FAFC] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            Core Capabilities
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            Designed around accuracy, traceability, and safe handoff.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Every feature enforces BriefReady&rsquo;s core rule: extract what
            is stated, expose what is unclear, identify what is missing, and
            never turn assumptions into confirmed facts.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-100 bg-[#EFF6FF] text-[#2563EB]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
