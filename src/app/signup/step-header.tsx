import { ViewTransition } from "react";
import { BackLink } from "@/components/back";
import { getT } from "@/lib/i18n/server";

const TOTAL = 2;

/** Tombol kembali dan garis kemajuan di atas tiap langkah pendaftaran. Garisnya memanjang halus saat pindah langkah. */
export async function StepHeader({ back, step }: { back: string; step: 1 | 2 }) {
  const t = await getT();
  return (
    <div className="mb-6 lg:mb-8">
      <div className="flex items-center justify-between">
        <BackLink href={back} />
        <p className="text-xs font-medium text-muted">{t("Langkah {n} dari {total}", { n: step, total: TOTAL })}</p>
      </div>
      <ViewTransition name="signup-track" share="auth-steps" default="none">
        <div
          className="mt-2 h-1 rounded-full bg-line"
          role="progressbar"
          aria-label={t("Langkah pendaftaran")}
          aria-valuemin={1}
          aria-valuemax={TOTAL}
          aria-valuenow={step}
        >
          <ViewTransition name="signup-progress" share="auth-steps" default="none">
            <div className="h-full rounded-full bg-accent" style={{ width: `${(step / TOTAL) * 100}%` }} />
          </ViewTransition>
        </div>
      </ViewTransition>
    </div>
  );
}
