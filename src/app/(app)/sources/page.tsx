import type { Metadata } from "next";
import { BackHistory } from "@/components/back";
import { ConfirmDelete } from "@/components/confirm-delete";
import { SourceAvatar } from "@/components/source";
import { TrashIcon } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatRupiah } from "@/lib/dates";
import { sourceUsage } from "@/lib/finance/source-store";
import { MAX_SOURCES } from "@/lib/finance/sources";
import { getT } from "@/lib/i18n/server";
import { deleteSource } from "./actions";
import { AddSourceButton } from "./add-source-button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Sumber dana") };
}

const EXAMPLES = [
  { kind: "bank", brand: "bca" },
  { kind: "bank", brand: "mandiri" },
  { kind: "ewallet", brand: "gopay" },
  { kind: "ewallet", brand: "ovo" },
  { kind: "ewallet", brand: "dana" },
  { kind: "ewallet", brand: "shopeepay" },
] as const;

/** Bank, dompet digital, dan kartu yang bisa dipilih saat mencatat, beserta pengeluarannya bulan ini. */
export default async function SourcesPage() {
  const t = await getT();
  const user = await requireUser();
  const rows = await sourceUsage(user.id, t);
  // Baris pertama dompet tunai, yang selalu ada.
  const count = rows.length - 1;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-6">
      <header className="relative flex min-h-10 items-center justify-center md:justify-between md:gap-6">
        <BackHistory className="absolute left-0 md:hidden" />
        <div className="md:min-w-0">
          <h1 className="font-display text-lg font-semibold md:text-2xl">{t("Sumber dana")}</h1>
          <p className="hidden text-sm text-muted md:mt-1 md:block">{t("Bank, dompet digital, dan kartu yang bisa kamu pilih saat mencatat.")}</p>
        </div>
        {count > 0 && count < MAX_SOURCES && <AddSourceButton className="hidden! shrink-0 md:inline-flex!" />}
      </header>

      {count === 0 ? (
        <section className="card flex flex-col items-center gap-4 px-5 py-10 text-center md:py-16">
          <div aria-hidden="true" className="flex flex-wrap justify-center gap-2.5">
            {EXAMPLES.map((e) => (
              <SourceAvatar key={e.brand} {...e} size={44} />
            ))}
          </div>
          <div className="max-w-sm">
            <h2 className="font-display text-xl font-semibold">{t("Tambahkan bank dan dompet digitalmu")}</h2>
            <p className="mt-2 text-sm text-muted">{t("Setelah itu tinggal pilih saat mencatat, dan riwayatmu menunjukkan uangnya lewat mana: tunai, QRIS, atau transfer.")}</p>
          </div>
          <AddSourceButton />
        </section>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
            {rows.map((s, i) => (
              <li key={s.id || "cash"} className="rise card flex items-center gap-3 p-3.5 md:p-4" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                <SourceAvatar kind={s.kind} brand={s.brand} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{s.name}</p>
                  <p className="truncate text-xs text-muted">{s.detail}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {s.spent > 0 ? t("{amount} keluar bulan ini", { amount: formatRupiah(s.spent) }) : t("Belum dipakai bulan ini")}
                  </p>
                </div>
                {s.id && (
                  <ConfirmDelete
                    action={deleteSource}
                    fields={{ id: s.id }}
                    label={t("Hapus {name}", { name: s.name })}
                    title={t("Hapus sumber dana?")}
                    description={t("{name} tidak bisa dipilih lagi. Transaksi yang sudah dicatat dengannya tetap ada di riwayat.", { name: s.name })}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted transition hover:bg-over-soft hover:text-over active:scale-90"
                  >
                    <TrashIcon width={18} height={18} />
                  </ConfirmDelete>
                )}
              </li>
            ))}
          </ul>
          {count < MAX_SOURCES && <AddSourceButton className="md:hidden!" />}
        </>
      )}
    </div>
  );
}
