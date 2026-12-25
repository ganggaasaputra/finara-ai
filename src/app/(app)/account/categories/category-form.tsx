"use client";

import Link from "@/components/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Field, fieldLabel, Segmented, SubmitButton } from "@/components/form";
import { CategoryAvatar } from "@/components/ui";
import { CATEGORY_COLORS, CATEGORY_EMOJI_GROUPS, CATEGORY_EMOJIS } from "@/lib/finance/category-style";
import { useT } from "@/lib/i18n/provider";

type Kind = "EXPENSE" | "INCOME";

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  /** Terisi saat mengubah kategori yang sudah ada. Jenisnya tidak bisa diganti. */
  editing?: { id: string; name: string; kind: Kind; emoji: string; color: string };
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

/** Form tambah atau ubah kategori kustom: nama, jenis, emoji, dan warna, dengan pratinjau langsung. */
export function CategoryForm({ action, editing }: Props) {
  const t = useT();
  const id = useId();
  const [name, setName] = useState(editing?.name ?? "");
  const [kind, setKind] = useState<Kind>(editing?.kind ?? "EXPENSE");
  const [emoji, setEmoji] = useState<string>(editing?.emoji ?? CATEGORY_EMOJIS[0]);
  const [color, setColor] = useState<string>(editing?.color ?? CATEGORY_COLORS[0]);
  const ready = name.trim().length >= 2;

  return (
    <form action={action} className="rise card flex flex-col gap-4 p-4">
      <h2 className="font-display text-base font-semibold">{editing ? t("Ubah kategori") : t("Kategori baru")}</h2>
      {editing && <input type="hidden" name="id" value={editing.id} />}
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="emoji" value={emoji} />
      <input type="hidden" name="color" value={color} />

      <div className="flex items-center gap-3">
        <CategoryAvatar name={name || "?"} emoji={emoji} color={color} size={48} />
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

      <div>
        <p className={fieldLabel} id={`${id}-emoji`}>
          {t("Ikon")}
        </p>
        <EmojiPicker value={emoji} onChange={setEmoji} labelledBy={`${id}-emoji`} />
      </div>

      <div>
        <p className={fieldLabel} id={`${id}-color`}>
          {t("Warna")}
        </p>
        <div role="radiogroup" aria-labelledby={`${id}-color`} className="mt-2 flex flex-wrap gap-2.5">
          {CATEGORY_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              aria-label={c}
              onClick={() => setColor(c)}
              // Cincin berwarna sama dengan pilihan supaya terlihat di mode terang dan gelap.
              style={{ background: c, outline: color === c ? `2px solid ${c}` : "none", outlineOffset: 3 }}
              className="h-9 w-9 rounded-full transition active:scale-90"
            />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/account/categories" className="btn btn-quiet flex-auto">
          {t("Batal")}
        </Link>
        <SubmitButton disabled={!ready} className="flex-[3_1_auto]">
          {editing ? t("Simpan perubahan") : t("Tambah kategori")}
        </SubmitButton>
      </div>
    </form>
  );
}
