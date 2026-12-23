import Link from "next/link";
import { FileCheck2, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer id="about" className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-slate-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#2563EB] text-white">
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold tracking-tight">
                BriefReady
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
              Clarity Before Commitment. Built by <strong>Team CodeX</strong> to
              turn vague project requests into evidence-backed, reviewable
              project briefs before work begins.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/workspace" className="hover:text-slate-900">
                  Analysis Workspace
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-slate-900">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-slate-900">
                  Features
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-900">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
              Privacy Notice
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              BriefReady does not store pasted requests in a database or log
              full request text on the server. When an external AI provider
              (OpenAI or Google Gemini) is configured, your submitted text is
              sent to that provider solely for analysis. When running in
              Deterministic Demo Mode, requests are analysed locally by
              rule-based checks without calling an external AI API.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} BriefReady · Team CodeX</p>
          <p>
            Draft assistance only — BriefReady does not create contracts or
            approve scope automatically.
          </p>
        </div>
      </div>
    </footer>
  );
}
