import { useEffect, type RefObject } from "react";

/** Sama dengan batas lembar bawah di globals.css. Di layar yang lebih lebar dialognya tampil di tengah dan tidak bisa ditarik. */
const PHONE = "(width < 48rem)";

type Drag = { x: number; y: number; moving: boolean; pull: number; lastY: number; lastAt: number; speed: number };

/**
 * Gerakan lembar bawah di HP: ditarik turun untuk menutup, dan naik mengikuti keyboard.
 * Posisinya ditulis langsung ke elemennya, bukan lewat state, supaya mengikuti jari di setiap frame.
 */
export function useSheetGestures(ref: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const sheet = ref.current;
    if (!sheet) return;
    const phone = window.matchMedia(PHONE);
    const events = new AbortController();
    const { signal } = events;
    let drag: Drag | null = null;

    function start(target: EventTarget | null, x: number, y: number) {
      drag = null;
      // Dialog lain yang dibuka dari dalam lembar ini punya gerakannya sendiri.
      if (!phone.matches || !(target instanceof Element) || target.closest("dialog") !== sheet) return;
      // Isi yang sudah tergulir digulir dulu sampai atas, baru lembarnya ikut turun.
      for (let el: Element | null = target; el && el !== sheet; el = el.parentElement) if (el.scrollTop > 0) return;
      drag = { x, y, moving: false, pull: 0, lastY: y, lastAt: 0, speed: 0 };
    }

    /** Mengembalikan true selama gerakannya memang menarik lembar, bukan menggulir isinya. */
    function move(x: number, y: number, at: number) {
      if (!drag) return false;
      if (!drag.moving) {
        const [dx, dy] = [Math.abs(x - drag.x), y - drag.y];
        if (dx === 0 && dy === 0) return false;
        if (dy <= dx) {
          drag = null;
          return false;
        }
        drag = { ...drag, moving: true, y, lastY: y, lastAt: at };
        sheet!.dataset.drag = "";
      }
      drag.pull = Math.max(0, y - drag.y);
      if (at > drag.lastAt) {
        drag.speed = 0.7 * ((y - drag.lastY) / (at - drag.lastAt)) + 0.3 * drag.speed;
        drag.lastY = y;
        drag.lastAt = at;
      }
      sheet!.style.translate = `0 ${drag.pull}px`;
      sheet!.style.setProperty("--pull", String(drag.pull / sheet!.offsetHeight));
      return true;
    }

    function end(at: number, cancelled = false) {
      const last = drag;
      drag = null;
      if (!last?.moving) return;
      const height = sheet!.offsetHeight;
      // Jari yang berhenti dulu sebelum dilepas tidak dihitung sebagai sentakan.
      const speed = at - last.lastAt > 90 ? 0 : last.speed;
      const flicked = speed > 0.5 && last.pull > 12;
      const away = !cancelled && (flicked || (speed > -0.2 && last.pull > Math.min(height * 0.35, 220)));
      // Sentakan yang cepat ditutup secepat jarinya.
      if (away && flicked) sheet!.style.setProperty("--sheet-out", `${Math.round(Math.min(320, Math.max(170, (height - last.pull) / speed)))}ms`);
      delete sheet!.dataset.drag;
      sheet!.style.translate = "";
      sheet!.style.removeProperty("--pull");
      if (away) sheet!.close();
    }

    sheet.addEventListener("touchstart", (e) => (e.touches.length > 1 ? end(e.timeStamp, true) : start(e.target, e.touches[0].clientX, e.touches[0].clientY)), { passive: true, signal });
    sheet.addEventListener(
      "touchmove",
      (e) => {
        if (!drag) return;
        // Browser sudah terlanjur menggulir, jadi gerakannya bukan milik lembar ini lagi.
        if (!e.cancelable) return end(e.timeStamp, true);
        if (move(e.touches[0].clientX, e.touches[0].clientY, e.timeStamp)) e.preventDefault();
      },
      { passive: false, signal },
    );
    sheet.addEventListener("touchend", (e) => end(e.timeStamp), { signal });
    sheet.addEventListener("touchcancel", (e) => end(e.timeStamp, true), { signal });

    // Dengan mouse, yang bisa ditarik hanya kepalanya, supaya isi lembar tetap bisa dipilih seperti biasa.
    sheet.addEventListener(
      "pointerdown",
      (e) => {
        const head = e.target instanceof Element ? e.target.closest("[data-sheet-head]") : null;
        if (e.pointerType === "touch" || e.button !== 0 || !head || (e.target as Element).closest("button")) return;
        start(e.target, e.clientX, e.clientY);
        if (drag) head.setPointerCapture(e.pointerId);
      },
      { signal },
    );
    sheet.addEventListener("pointermove", (e) => e.pointerType !== "touch" && move(e.clientX, e.clientY, e.timeStamp), { signal });
    sheet.addEventListener("pointerup", (e) => e.pointerType !== "touch" && end(e.timeStamp), { signal });
    sheet.addEventListener("pointercancel", (e) => e.pointerType !== "touch" && end(e.timeStamp, true), { signal });

    // Keyboard HP menutupi bagian bawah layar tanpa mengecilkan halamannya, jadi lembarnya dinaikkan sendiri.
    const view = window.visualViewport;
    let keyboard = 0;
    function fit() {
      const hidden = view && phone.matches && view.scale < 1.05 ? Math.round(window.innerHeight - view.height - view.offsetTop) : 0;
      // Selisih kecil berasal dari bilah alamat browser.
      const next = hidden > 120 ? hidden : 0;
      if (next === keyboard) return;
      keyboard = next;
      sheet!.style.setProperty("--keyboard", `${next}px`);
      const field = document.activeElement;
      if (next && field && sheet!.contains(field)) requestAnimationFrame(() => field.scrollIntoView({ block: "nearest" }));
    }
    view?.addEventListener("resize", fit, { signal });
    view?.addEventListener("scroll", fit, { signal });

    return () => events.abort();
  }, [ref]);
}
