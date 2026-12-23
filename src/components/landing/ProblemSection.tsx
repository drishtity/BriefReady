import { AlertCircle, Clock, GitPullRequestDraft, MessageSquareWarning } from "lucide-react";

const PAIN_POINTS = [
  {
    icon: MessageSquareWarning,
    title: "Hidden Misunderstandings",
    description:
      'Words like "modern", "simple", or "professional" mean something different to every client and builder.',
  },
  {
    icon: GitPullRequestDraft,
    title: "Unplanned Scope Creep",
    description:
      "Missing decisions about pages, features, and asset ownership turn into unpaid extra work halfway through delivery.",
  },
  {
    icon: Clock,
    title: "Avoidable Delays",
    description:
      'Urgency phrases like "ASAP" or "quickly" hide missing deadlines, causing mismatched delivery expectations.',
  },
  {
    icon: AlertCircle,
    title: "Unclear Approval & Done Criteria",
    description:
      "Without naming who supplies content and who signs off, projects stall right before launch.",
  },
];

export function ProblemSection() {
  return (
    <section className="border-b border-slate-200/80 bg-[#F8FAFC] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            The Problem
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            Most project failures start with an unclear first message.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            When freelancers and small teams receive a request like{" "}
            <span className="font-medium text-slate-900">
              &ldquo;Build a modern website quickly&rdquo;
            </span>
            , assumptions quietly fill the gaps. BriefReady surfaces those gaps
            before commitment.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PAIN_POINTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-slate-900">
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
