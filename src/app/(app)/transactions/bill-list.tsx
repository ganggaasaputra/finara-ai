import { BillsCard } from "@/components/bills-card";
import { ConfirmDelete } from "@/components/confirm-delete";
import { PayBillButton } from "@/components/pay-bill-button";
import { TrashIcon } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import type { BillItem } from "@/lib/finance/installments";
import type { Source } from "@/lib/finance/sources";
import type { T } from "@/lib/i18n/translate";
import { deleteBill, payBill } from "./bill-saving-actions";
import { EditBill } from "./edit-bill";

/** Tagihan dan cicilan yang bisa dibayar, diubah, dan dihapus, di atas riwayat pembayarannya. */
export function BillList({ bills, sources, t, tag }: { bills: BillItem[]; sources: Source[]; t: T; tag: string }) {
  return (
    <BillsCard
      heading="h3"
      bills={bills}
      t={t}
      tag={tag}
      edit={(b) => <EditBill bill={b} />}
      pay={(b) => <PayBillButton bill={{ id: b.id, name: b.name, amount: b.amount }} sources={sources} action={payBill} />}
      remove={(b) => (
        <ConfirmDelete
          action={deleteBill}
          fields={{ id: b.id }}
          label={t(b.plan ? "Hapus cicilan {name}" : "Hapus tagihan {name}", { name: b.name })}
          title={b.plan ? t("Hapus cicilan?") : t("Hapus tagihan?")}
          description={t(
            b.plan
              ? "Cicilan {name} ({amount}) dihapus dari daftar. Pengeluaran yang sudah dicatat tidak ikut terhapus."
              : "Tagihan {name} ({amount}) dihapus dari daftar. Pengeluaran yang sudah dicatat tidak ikut terhapus.",
            { name: b.name, amount: formatRupiah(b.amount) },
          )}
          className="-mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-over-soft hover:text-over active:scale-90"
        >
          <TrashIcon width={18} height={18} />
        </ConfirmDelete>
      )}
    >
      <p className="mt-2 text-xs text-muted">{t("Bayar mencatat pengeluaran kategori Tagihan. Tidak ada uang yang dikirim.")}</p>
    </BillsCard>
  );
}
