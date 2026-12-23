import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Quote,
} from "lucide-react";

export function Hero() {
  return (
    <section
      id="home"
      className="relative border-b border-slate-200/80 bg-white pt-16 pb-20 sm:pt-24 sm:pb-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left copy */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-[#EFF6FF] px-3 py-1 text-xs font-medium text-[#1D4ED8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
              Clarity Before Commitment
            </div>

            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.12]">
              Turn Vague Requests Into Clear Project Briefs.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Stop guessing what clients mean. Identify missing requirements,
              clarify expectations, and create actionable project briefs before
              work begins.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/workspace"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
              >
                Create Your Brief
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="#how-it-works"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50"
              >
                See How It Works
              </Link>
            </div>

            <p className="mt-5 text-xs text-slate-500">
              Evidence-backed extraction · No login required · Drafts never
              invent confirmed facts
            </p>
          </div>

          {/* Right illustrative product preview */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm">
              {/* Mock window header */}
              <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                  <span className="ml-2 text-xs font-medium text-slate-500">
                    Example Analysis Output
                  </span>
                </div>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  Illustrative Preview
                </span>
              </div>

              <div className="space-y-4 p-5">
                {/* Source quote */}
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <Quote className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                    Client Request
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-800">
                    &ldquo;We need a{" "}
                    <mark className="rounded bg-amber-100 px-1 py-0.5 text-amber-900">
                      modern website
                    </mark>{" "}
                    with a{" "}
                    <mark className="rounded bg-emerald-100 px-1 py-0.5 text-emerald-900">
                      contact page
                    </mark>
                    .&rdquo;
                  </p>
                </div>

                {/* Three status breakdown */}
                <div className="space-y-2.5">
                  <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-white p-3.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700">
                          CONFIRMED
                        </span>
                        <span className="text-xs font-medium text-slate-900">
                          Contact page required
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Evidence:{" "}
                        <span className="font-mono text-[11px] text-slate-800">
                          &ldquo;contact page&rdquo;
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-white p-3.5">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-amber-700">
                          UNCLEAR
                        </span>
                        <span className="text-xs font-medium text-slate-900">
                          Design style is undefined
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Evidence:{" "}
                        <span className="font-mono text-[11px] text-slate-800">
                          &ldquo;modern website&rdquo;
                        </span>{" "}
                        — needs reference sites or style direction.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-white p-3.5">
                    <HelpCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-rose-700">
                          MISSING
                        </span>
                        <span className="text-xs font-medium text-slate-900">
                          Content ownership &amp; deadline
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Evidence:{" "}
                        <span className="italic text-slate-500">
                          Not provided in the original request.
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
