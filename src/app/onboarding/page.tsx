import type { Metadata } from "next";
import { OnboardingSlides } from "./onboarding-slides";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Kenalan dengan Finara AI") };
}

export default function OnboardingPage() {
  return (
    <main
      className="flex flex-1 flex-col bg-(--ob-bg) text-ink [--ob-bg:#fff] [--ob-blue:var(--accent)] dark:[--ob-bg:var(--paper)]"
    >
      <OnboardingSlides />
    </main>
  );
}
