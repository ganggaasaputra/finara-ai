import Link from "@/components/link";
import { ChevronIcon } from "@/components/ui";
import { getT } from "@/lib/i18n/server";

/** Tombol kembali dan garis kemajuan di atas tiap langkah pendaftaran. */
export async function StepHeader({ back, step }: { back: string; step: 1 | 2 | 3 }) {
  const t = await getT();
  return (
    <div className="mb-6">
      <Link href={back} aria-label={t("Kembali")} className="-ml-2 inline-grid h-10 w-10 place-items-center rounded-full">
        <ChevronIcon width={22} height={22} className="rotate-180" />
      </Link>
      <div
        className="mt-2 h-1 rounded-full bg-line"
        role="progressbar"
        aria-label={t("Langkah pendaftaran")}
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={step}
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${(step / 3) * 100}%` }} />
      </div>
    </div>
  );
}
