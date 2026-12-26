// Tugasnya hanya satu: menampilkan halaman "tidak ada koneksi" saat halaman gagal dibuka.
// Halaman dan data keuangan pengguna tidak pernah disimpan di sini.
const CACHE = "finara-offline-1";
const OFFLINE_PAGE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_PAGE, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter((key) => key !== CACHE);
      await Promise.all(old.map((key) => caches.delete(key)));
      // Halaman mulai diminta tanpa menunggu berkas ini siap, jadi membukanya tidak lebih lambat.
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    (async () => {
      try {
        return (await event.preloadResponse) ?? (await fetch(event.request));
      } catch {
        return (await caches.match(OFFLINE_PAGE)) ?? Response.error();
      }
    })(),
  );
});
