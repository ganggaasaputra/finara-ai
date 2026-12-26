import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "@/components/link";
import { FlashAlert } from "@/components/timed-alert";
import { readFlash } from "@/lib/flash";
import { CategoryIcon, CategoryLabel, PencilIcon, PlusIcon, TagIcon, TrashIcon } from "@/components/ui";
import { ConfirmDelete } from "@/components/confirm-delete";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { MAX_CUSTOM_CATEGORIES } from "@/lib/finance/category-style";
import { isDefaultCategory } from "@/lib/finance/queries";
import { getT } from "@/lib/i18n/server";
import { deleteCategory, saveCategory } from "./actions";
import { CategoryForm } from "./category-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Kategori kustom") };
}

const iconButton = "grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper transition active:scale-90";

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ new?: string; edit?: string }> }) {
  const t = await getT();
  const user = await requireUser();
  const sp = await searchParams;

  const db = getDb();
  const [categories, counts] = await Promise.all([
    db.category.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } }),
    db.transaction.groupBy({ by: ["categoryId"], where: { userId: user.id, categoryId: { not: null } }, _count: { _all: true } }),
  ]);
  const countOf = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  const custom = categories.filter((c) => !isDefaultCategory(c.name));
  const builtIn = categories.filter((c) => isDefaultCategory(c.name));

  const editing = sp.edit ? custom.find((c) => c.id === sp.edit && c.emoji) : undefined;
  const showForm = Boolean(editing) || (sp.new === "1" && custom.length < MAX_CUSTOM_CATEGORIES);
  const txLabel = (n: number) => (n === 0 ? t("Belum ada transaksi") : n === 1 ? t("1 transaksi") : t("{count} transaksi", { count: n }));

  return (
    // Layar lebar: formulirnya selebar halaman, lalu kategori kustom dan bawaan berdampingan.
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      <PageHeader title={t("Kategori kustom")} />

      <FlashAlert flash={readFlash(await cookies())} />

      {showForm && (
        <CategoryForm
          key={editing?.id ?? "new"}
          action={saveCategory}
          editing={editing ? { id: editing.id, name: editing.name, kind: editing.kind, emoji: editing.emoji! } : undefined}
        />
      )}

      <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start md:gap-5">
        <section aria-labelledby="custom-title" className="card p-4 md:p-5">
          <div className="flex items-center gap-2.5 px-1 pb-4">
            <TagIcon width={20} height={20} className="text-accent" />
            <h2 id="custom-title" className="flex-1 text-sm font-semibold md:text-base">
              {t("Kategori kustom")}
            </h2>
            {custom.length < MAX_CUSTOM_CATEGORIES && (
              <Link
                href="/account/categories?new=1"
                aria-label={t("Tambah kategori")}
                className="grid h-9 w-9 place-items-center rounded-xl glass-accent transition active:scale-90"
              >
                <PlusIcon width={20} height={20} />
              </Link>
            )}
          </div>

          {custom.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center">
              <p className="text-sm font-semibold">{t("Belum ada kategori kustom")}</p>
              <p className="mt-1 text-xs text-muted">{t("Tekan + untuk menambah, misalnya Kopi atau Hewan Peliharaan.")}</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {custom.map((c, i) => (
                <li
                  key={c.id}
                  className="rise flex items-center gap-2 rounded-2xl border border-line p-2.5 min-[400px]:gap-3 min-[400px]:p-3"
                  style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
                >
                  <CategoryIcon name={c.name} emoji={c.emoji} />
                  <div className="min-w-0 flex-1">
                    <p className="wrap-anywhere text-sm font-semibold">{c.name}</p>
                    <p className="text-xs text-muted">
                      {c.kind === "INCOME" ? t("Pemasukan") : t("Pengeluaran")} · {txLabel(countOf.get(c.id) ?? 0)}
                    </p>
                  </div>
                  <Link href={`/account/categories?edit=${c.id}`} aria-label={t("Ubah {name}", { name: c.name })} className={`${iconButton} text-muted`}>
                    <PencilIcon width={16} height={16} />
                  </Link>
                  <ConfirmDelete
                    label={t("Hapus {name}", { name: c.name })}
                    title={t("Hapus kategori?")}
                    description={t("{name} dihapus. Transaksinya tetap ada tanpa kategori, dan budget kategori ini ikut terhapus.", { name: c.name })}
                    action={deleteCategory}
                    fields={{ id: c.id }}
                    className={`${iconButton} text-over`}
                  >
                    <TrashIcon width={16} height={16} />
                  </ConfirmDelete>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="builtin-title" className="card p-4 md:p-5">
          <h2 id="builtin-title" className="px-1 text-sm font-semibold md:text-base md:leading-9">
            {t("Kategori bawaan")}
          </h2>
          <p className="mt-1 px-1 text-xs text-muted md:mt-0">{t("Kategori bawaan tidak bisa diubah atau dihapus.")}</p>
          <ul className="mt-3 flex flex-wrap gap-2 md:mt-4">
            {builtIn.map((c) => (
              <li key={c.id} className="rounded-full bg-paper px-3 py-1.5 text-xs font-medium md:text-sm">
                <CategoryLabel name={c.name} emoji={c.emoji}>{t(c.name)}</CategoryLabel>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
