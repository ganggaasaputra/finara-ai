"use client";

import { useRouter } from "next/navigation";
import { useSheet } from "@/components/modal";
import { attempt } from "@/lib/attempt";
import type { Fund, Source } from "@/lib/finance/sources";
import { useT } from "@/lib/i18n/provider";
import { editTransaction } from "./actions";
import { TransactionDialog, type Category, type Draft } from "./transaction-dialog";

type Props = {
  id: string;
  /** Nama yang terlihat di barisnya, untuk pembaca layar. */
  title: string;
  draft: Draft;
  fund: Fund;
  bill: boolean;
  categories: Category[];
  sources: Source[];
  /** Dibuka dari tautan "Ubah" setelah scan struk. */
  startOpen: boolean;
};

/** Menutupi satu baris riwayat, jadi barisnya bisa ditekan di mana saja untuk diperbaiki. Tombol lain di baris itu harus `relative`. */
export function EditTransaction({ id, title, draft, fund, bill, categories, sources, startOpen }: Props) {
  const t = useT();
  const router = useRouter();
  const sheet = useSheet<true>(() => startOpen || null);

  function closed() {
    sheet.closed();
    // Tanpa ini, memuat ulang halaman membuka dialognya lagi.
    if (startOpen) router.replace("/transactions#riwayat", { scroll: false });
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={t("Ubah {title}", { title })}
        onClick={() => sheet.open(true)}
        className="absolute inset-x-0 inset-y-1 -mx-2 rounded-2xl transition hover:bg-accent-soft/40 active:bg-accent-soft/60"
      />
      {sheet.value && (
        <TransactionDialog
          key={sheet.key}
          title={bill ? t("Ubah pembayaran") : t("Ubah transaksi")}
          draft={draft}
          bill={bill}
          categories={categories}
          fund={{ sources, initial: fund }}
          onSave={(next, paidWith) => attempt(editTransaction(id, next, paidWith), t)}
          onClosed={closed}
        />
      )}
    </>
  );
}
