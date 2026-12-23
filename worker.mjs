// Pintu masuk Worker di Cloudflare: semua permintaan web tetap ditangani Next.js (hasil build OpenNext),
// ditambah penjadwal harian yang memanggil /api/cron/reminders untuk mengirim email pengingat tagihan.
// wrangler.jsonc menunjuk "main" ke berkas ini, dan jadwalnya ada di "triggers.crons".
import openNext from "./.open-next/worker.js";

// Kelas Durable Object bawaan OpenNext harus tetap diekspor dari pintu masuk Worker.
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

const worker = {
  fetch: openNext.fetch,

  async scheduled(controller, env, ctx) {
    if (!env.CRON_SECRET) throw new Error("CRON_SECRET belum diisi di Cloudflare");

    // Dipanggil langsung ke handler Next.js di dalam Worker yang sama, jadi tidak butuh alamat domain.
    const request = new Request("https://internal.invalid/api/cron/reminders", {
      headers: { authorization: `Bearer ${env.CRON_SECRET}` },
    });
    const response = await openNext.fetch(request, env, ctx);
    const body = await response.text();

    // Gagal dibuat terlihat di dashboard Cloudflare (Cron Events), bukan diam-diam.
    if (!response.ok) throw new Error(`Pengingat gagal (${response.status}): ${body.slice(0, 300)}`);
    console.log("Pengingat tagihan selesai:", body.slice(0, 500));
  },
};

export default worker;
