"use client";

import { useState, useTransition } from "react";
import { Switch } from "@/components/form";
import { attempt } from "@/lib/attempt";
import { useT } from "@/lib/i18n/provider";

type Props = {
  initial: boolean;
  /** False bila fiturnya belum bisa dipakai (mis. server belum punya RESEND_API_KEY untuk email). */
  available?: boolean;
  /** Nama saklar untuk pembaca layar; sudah diterjemahkan. */
  label: string;
  save: (on: boolean) => Promise<{ error?: string }>;
};

/** Saklar untuk kartu Preferensi. Berubah langsung, dikembalikan bila gagal disimpan. */
export function PrefSwitch({ initial, available = true, label, save }: Props) {
  const t = useT();
  const [on, setOn] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function toggle() {
    const next = !on;
    setOn(next);
    setError("");
    start(async () => {
      const result = await attempt(save(next), t);
      if (!result.error) return;
      setOn(!next);
      setError(result.error);
    });
  }

  return (
    <>
      <Switch on={on} onToggle={toggle} label={label} busy={pending} disabled={!available} />
      {error && (
        <p role="alert" className="rise absolute right-0 top-full mt-1 text-xs text-over">
          {error}
        </p>
      )}
    </>
  );
}
