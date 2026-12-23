"use client";

import Link from "@/components/link";
import { useId, useState } from "react";
import { useFormStatus } from "react-dom";
import { CategoryAvatar } from "@/components/ui";
import { CATEGORY_COLORS, CATEGORY_EMOJIS } from "@/lib/finance/category-style";
import { useT } from "@/lib/i18n/provider";

type Kind = "EXPENSE" | "INCOME";

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  /** Terisi saat mengubah kategori yang sudah ada. Jenisnya tidak bisa diganti. */
  editing?: { id: string; name: string; kind: Kind; emoji: string; color: string };
};

const label = "text-xs font-medium text-muted";
const box =
  "mt-2 flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15";
const bare = "bare-input h-12 w-full min-w-0 bg-transparent text-base placeholder:text-muted/60";

function Submit({ disabled, editing }: { disabled: boolean; editing: boolean }) {
  const t = useT();
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary flex-1" disabled={disabled || pending}>
      {pending ? (
        <>
          <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          {t("Menyimpan")}
        </>
      ) : editing ? (
        t("Simpan perubahan")
      ) : (
        t("Tambah kategori")
      )}
    </button>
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
        <label htmlFor={`${id}-name`} className={label}>
          {t("Nama kategori")}
        </label>
        <div className={box}>
          <input
            id={`${id}-name`}
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            autoComplete="off"
            placeholder={t("Misalnya Kopi atau Hewan Peliharaan")}
            className={bare}
          />
        </div>
      </div>

      {!editing && (
        <div role="radiogroup" aria-label={t("Jenis")} className="grid grid-cols-2 gap-1 rounded-2xl bg-paper p-1 text-sm font-semibold">
          {(["EXPENSE", "INCOME"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={`rounded-xl py-2.5 transition active:scale-95 ${kind === k ? "bg-accent text-accent-ink shadow" : "text-muted"}`}
            >
              {k === "EXPENSE" ? t("Pengeluaran") : t("Pemasukan")}
            </button>
          ))}
        </div>
      )}

      <div>
        <p className={label} id={`${id}-emoji`}>
          {t("Ikon")}
        </p>
        <div role="radiogroup" aria-labelledby={`${id}-emoji`} className="mt-2 grid grid-cols-8 gap-1.5">
          {CATEGORY_EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              role="radio"
              aria-checked={emoji === e}
              aria-label={e}
              onClick={() => setEmoji(e)}
              className={`grid aspect-square place-items-center rounded-xl text-xl transition active:scale-90 ${
                emoji === e ? "bg-accent-soft ring-2 ring-accent" : "bg-paper"
              }`}
            >
              {e}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className={label} id={`${id}-color`}>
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

      <div className="flex gap-2">
        <Link href="/account/categories" className="btn btn-quiet">
          {t("Batal")}
        </Link>
        <Submit disabled={!ready} editing={Boolean(editing)} />
      </div>
    </form>
  );
}
