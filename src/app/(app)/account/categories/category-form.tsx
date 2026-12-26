"use client";

import Link from "@/components/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Field, fieldLabel, Segmented, SubmitButton } from "@/components/form";
import { CategoryIcon } from "@/components/ui";
import { CATEGORY_EMOJI_GROUPS, CATEGORY_EMOJIS } from "@/lib/finance/category-style";
import { useT } from "@/lib/i18n/provider";

type Kind = "EXPENSE" | "INCOME";

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  /** Terisi saat mengubah kategori yang sudah ada. Jenisnya tidak bisa diganti. */
  editing?: { id: string; name: string; kind: Kind; emoji: string };
};

/** Pilihan emoji per tema dalam kotak yang bisa digulir. Satu perhentian Tab, lalu tombol panah untuk berpindah. */
function EmojiPicker({ value, onChange, labelledBy }: { value: string; onChange: (emoji: string) => void; labelledBy: string }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const index = Math.max(0, CATEGORY_EMOJIS.indexOf(value));

  // Saat mengubah kategori, pilihan yang tersimpan bisa berada jauh di bawah.
  useEffect(() => {
    const el = box.current;
    const selected = el?.querySelector<HTMLElement>("[aria-checked=true]");
    if (el && selected) el.scrollTop = selected.offsetTop - (el.clientHeight - selected.offsetHeight) / 2;
  }, []);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (index + step + CATEGORY_EMOJIS.length) % CATEGORY_EMOJIS.length;
    onChange(CATEGORY_EMOJIS[next]);
    e.currentTarget.querySelectorAll<HTMLElement>("[role=radio]")[next].focus();
  }

  return (
    <div
      ref={box}
      role="radiogroup"
      aria-labelledby={labelledBy}
      onKeyDown={onKeyDown}
      className="relative mt-2 flex max-h-72 flex-col gap-4 overflow-y-auto rounded-2xl border border-line p-3"
    >
      {CATEGORY_EMOJI_GROUPS.map((g) => (
        <div key={g.label} role="group" aria-label={t(g.label)}>
          <p aria-hidden="true" className="text-xs font-medium text-muted">
            {t(g.label)}
          </p>
          <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1.5">
            {g.emojis.map((e) => (
              <button
                key={e}
                type="button"
                role="radio"
                aria-checked={value === e}
                aria-label={e}
                tabIndex={CATEGORY_EMOJIS[index] === e ? 0 : -1}
                onClick={() => onChange(e)}
                className={`grid aspect-square place-items-center rounded-xl text-xl transition active:scale-90 ${
                  value === e ? "bg-accent-soft ring-2 ring-accent" : "bg-paper"
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Form tambah atau ubah kategori kustom: nama, jenis, dan emoji, dengan pratinjau langsung.
 * Layar lebar: pilihan ikon pindah ke kolom kanan. Baris 1fr menampung sisa tingginya, supaya jarak kolom kiri tetap rapat.
 */
export function CategoryForm({ action, editing }: Props) {
  const t = useT();
  const id = useId();
  const [name, setName] = useState(editing?.name ?? "");
  const [kind, setKind] = useState<Kind>(editing?.kind ?? "EXPENSE");
  const [emoji, setEmoji] = useState<string>(editing?.emoji ?? CATEGORY_EMOJIS[0]);
  const ready = name.trim().length >= 2;

  return (
    <form
      action={action}
      className="rise card flex flex-col gap-4 p-4 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:grid-rows-[repeat(4,auto)_1fr_auto] md:gap-x-8 md:gap-y-5 md:p-6"
    >
      <h2 className="font-display text-base font-semibold md:col-span-2 md:text-lg">{editing ? t("Ubah kategori") : t("Kategori baru")}</h2>
      {editing && <input type="hidden" name="id" value={editing.id} />}
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="emoji" value={emoji} />

      <div className="flex items-center gap-3">
        <CategoryIcon name={name} emoji={emoji} />
        <p className="min-w-0 flex-1 truncate font-semibold">{name.trim() || t("Nama kategori")}</p>
      </div>

      <div>
        <Field
          id={`${id}-name`}
          label={t("Nama kategori")}
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={24}
          placeholder={t("Misalnya Kopi atau Hewan Peliharaan")}
        />
      </div>

      {!editing && (
        <Segmented
          label={t("Jenis")}
          value={kind}
          onChange={setKind}
          options={[
            { value: "EXPENSE", text: t("Pengeluaran") },
            { value: "INCOME", text: t("Pemasukan") },
          ]}
        />
      )}

      <div className="md:col-start-2 md:row-span-4 md:row-start-2">
        <p className={fieldLabel} id={`${id}-emoji`}>
          {t("Ikon")}
        </p>
        <EmojiPicker value={emoji} onChange={setEmoji} labelledBy={`${id}-emoji`} />
      </div>

      <div className="flex flex-wrap gap-2 md:col-span-2 md:row-start-6 md:justify-end md:gap-3">
        <Link href="/account/categories" className="btn btn-quiet flex-auto md:min-w-36 md:flex-none">
          {t("Batal")}
        </Link>
        <SubmitButton disabled={!ready} className="flex-[3_1_auto] md:min-w-52 md:flex-none">
          {editing ? t("Simpan perubahan") : t("Tambah kategori")}
        </SubmitButton>
      </div>
    </form>
  );
}
