import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WorkspaceClient } from "@/components/workspace/WorkspaceClient";

export const metadata: Metadata = {
  title: "Analysis Workspace — BriefReady | Team CodeX",
  description:
    "Paste a client project request to extract confirmed requirements with verbatim evidence, flag unclear wording, identify missing decisions, and generate an editable project brief.",
};

export default function WorkspacePage() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <WorkspaceClient />
      </main>
      <Footer />
    </>
  );
}
