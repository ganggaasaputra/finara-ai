"use client";

import { useState, useTransition } from "react";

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
  const [on, setOn] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function toggle() {
    const next = !on;
    setOn(next);
    setError("");
    start(async () => {
      const res = await save(next);
      if (res.error) {
        setOn(!next);
        setError(res.error);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        aria-busy={pending}
        disabled={!available}
        onClick={toggle}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 active:scale-95 disabled:opacity-40 ${on ? "bg-accent" : "bg-line"}`}
      >
        <span
          aria-hidden="true"
          className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform duration-300 ease-out ${on ? "translate-x-5" : ""}`}
        />
      </button>
      {error && (
        <p role="alert" className="rise absolute right-0 top-full mt-1 text-xs text-over">
          {error}
        </p>
      )}
    </>
  );
}
