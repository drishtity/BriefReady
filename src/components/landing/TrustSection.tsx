import Link from "next/link";
import { ArrowRight, Lock, ShieldCheck, UserCheck } from "lucide-react";

const GUARANTEES = [
  {
    icon: UserCheck,
    title: "You Stay in Control",
    description:
      "BriefReady never automatically sends messages to clients, approves requirements, or turns generated drafts into binding contracts.",
  },
  {
    icon: Lock,
    title: "No Default Storage",
    description:
      "Requests stay in your active workspace session. BriefReady does not maintain a database of client messages or log full request text.",
  },
  {
    icon: ShieldCheck,
    title: "Transparent Processing",
    description:
      "Server-side API keys protect credentials, Zod validates every response, and fallback demo mode is always clearly labelled.",
  },
];

export function TrustSection() {
  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-8 sm:p-12">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              Trust &amp; Control
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Reviewable drafts, never automatic commitments.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Generated requirements, questions, briefs, and checklists are
              structured drafts intended for human review before any scope is
              shared or agreed upon.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {GUARANTEES.map((g) => {
              const Icon = g.icon;
              return (
                <div
                  key={g.title}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <Icon
                    className="h-5 w-5 text-[#2563EB]"
                    aria-hidden="true"
                  />
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">
                    {g.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {g.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-9 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-7 sm:flex-row sm:items-center">
            <p className="text-sm font-medium text-slate-700">
              Ready to test BriefReady with a real client message or the judge
              demo example?
            </p>
            <Link
              href="/workspace"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
            >
              Open Analysis Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
