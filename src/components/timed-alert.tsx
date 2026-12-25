"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useId, useState, type ComponentProps, type ReactNode } from "react";
import { Collapse } from "@/components/form";
import { Alert } from "@/components/ui";
import { FLASH_COOKIE, type Flash } from "@/lib/flash";

// Pesan yang hilang sendiri. Kesalahan di dalam formulir tetap memakai <Alert> biasa, supaya terbaca sampai diperbaiki.

const SHOW_MS = 5000;
/** Peringatan dan kegagalan tampil lebih lama, karena biasanya perlu dibaca pelan-pelan. */
const SHOW_LONG_MS = 8000;
/** Sama dengan lama animasi <Collapse>. */
const LEAVE_MS = 300;

type AutoHideProps = { ms?: number; onHide: () => void; leaveClass?: string; children: ReactNode };

/** Tampilkan isinya sebentar, tutup dengan halus, lalu panggil `onHide` supaya induknya melepas isinya. */
export function AutoHide({ ms = SHOW_MS, onHide, leaveClass = "", children }: AutoHideProps) {
  const id = useId();
  const [open, setOpen] = useState(true);
  const hide = useEffectEvent(onHide);
  useEffect(() => {
    const leave = setTimeout(() => setOpen(false), ms);
    const done = setTimeout(() => hide(), ms + LEAVE_MS);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, [ms]);
  return (
    <div className={`transition-[margin] duration-300 ease-out ${open ? "" : leaveClass}`}>
      <Collapse id={id} open={open}>
        {children}
      </Collapse>
    </div>
  );
}

type AlertProps = ComponentProps<typeof Alert>;

/** <Alert> yang hilang sendiri. Jaraknya ikut menutup, karena induknya memakai gap-4. */
export function TimedAlert({ onHide, ...alert }: AlertProps & { onHide: () => void }) {
  const long = alert.tone === "warning" || alert.tone === "error";
  return (
    <AutoHide ms={long ? SHOW_LONG_MS : SHOW_MS} onHide={onHide} leaveClass="-mb-4">
      <Alert {...alert} />
    </AutoHide>
  );
}

// Pesan terakhir yang sudah tampil. Tanpa ini pesannya muncul lagi saat pengguna menekan tombol kembali di browser.
let lastSeen = 0;

/** Pesan hasil aksi dari cookie sekali pakai. Cookie-nya langsung dihapus supaya tidak muncul lagi saat dimuat ulang. */
export function FlashAlert({ flash }: { flash: Flash | null }) {
  const [hidden, setHidden] = useState(() => lastSeen);
  useEffect(() => {
    if (!flash) return;
    lastSeen = flash.at;
    document.cookie = `${FLASH_COOKIE}=; path=/; max-age=0`;
  }, [flash]);
  if (!flash || flash.at === hidden) return null;
  return (
    <TimedAlert key={flash.at} tone={flash.tone} onHide={() => setHidden(flash.at)}>
      {flash.text}
    </TimedAlert>
  );
}

/** Pesan dari kode di alamat, misalnya ?drive=connected. Parameternya dihapus supaya tidak muncul lagi saat dimuat ulang. */
export function UrlAlert({ param, ...alert }: AlertProps & { param: string }) {
  const params = useSearchParams();
  if (!params.has(param)) return null;
  function clear() {
    const url = new URL(window.location.href);
    url.searchParams.delete(param);
    window.history.replaceState(null, "", url);
  }
  return <TimedAlert key={params.get(param)} onHide={clear} {...alert} />;
}
