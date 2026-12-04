import { Suspense } from "react";
import type { Metadata } from "next";
import { PlayExperience } from "@/components/play/PlayExperience";

export const metadata: Metadata = {
  title: "Practice",
  description:
    "Build all 1,000 Fry words with a faithful 16-cube tray, audio dictation, or real blocks. Touchscreen and iPad friendly.",
};

export default function PlayPage() {
  return (
    <Suspense
      fallback={
        <main id="main-content" className="page-shell">
          <p className="eyebrow">Preparing your cubes…</p>
        </main>
      }
    >
      <PlayExperience />
    </Suspense>
  );
}
