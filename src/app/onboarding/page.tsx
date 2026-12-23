import type { Metadata } from "next";
import { PageTransition } from "@/components/auth-transition";
import { OnboardingSlides } from "./onboarding-slides";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Kenalan dengan Finara AI") };
}

export default function OnboardingPage() {
  return (
    <PageTransition>
      <main className="flex flex-1 flex-col">
        <OnboardingSlides />
      </main>
    </PageTransition>
  );
}
