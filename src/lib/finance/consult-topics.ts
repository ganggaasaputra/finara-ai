import { tr } from "@/lib/i18n/translate";

// Topik Konsultan Keuangan. Murni daftar, jadi bisa dipakai halaman, server, dan AI.

export const CONSULT_TOPICS = [
  { id: "hemat", title: tr("Mengurangi pengeluaran"), hint: tr("Mana yang bisa dipangkas tanpa menyiksa"), about: "mengurangi pengeluaran: kategori mana yang paling masuk akal dipangkas, berapa, dan caranya" },
  { id: "gaji", title: tr("Membagi gaji"), hint: tr("Kebutuhan, keinginan, dan tabungan"), about: "membagi pemasukan bulanan ke kebutuhan, keinginan, tagihan, dan tabungan sesuai keadaannya" },
  { id: "darurat", title: tr("Dana darurat"), hint: tr("Berapa yang pas dan mulai dari mana"), about: "menyiapkan dana darurat: berapa jumlah yang pas, berapa per bulan, dan kapan tercapai" },
  { id: "target", title: tr("Mengejar target"), hint: tr("Supaya targetmu tercapai tepat waktu"), about: "mencapai target keuangannya tepat waktu: apa yang diprioritaskan dan berapa yang disetor" },
  { id: "cicilan", title: tr("Utang dan cicilan"), hint: tr("Urutan melunasi dan batas aman"), about: "melunasi utang dan cicilan: urutannya, batas aman cicilan terhadap pemasukan, dan cara tidak menambah utang baru" },
  { id: "beli", title: tr("Rencana membeli sesuatu"), hint: tr("Sanggup sekarang atau menabung dulu"), about: "rencana membeli sesuatu: apakah sanggup sekarang, lebih baik menabung dulu, atau ditunda" },
] as const;

export type ConsultTopic = (typeof CONSULT_TOPICS)[number]["id"];
export const isTopic = (value: unknown): value is ConsultTopic => CONSULT_TOPICS.some((topic) => topic.id === value);
export const topicOf = (id: ConsultTopic) => CONSULT_TOPICS.find((topic) => topic.id === id)!;

/** Topik yang tidak bisa dinilai tanpa cerita pengguna. */
export const needsNote = (id: ConsultTopic) => id === "beli";

export const CONSULT_NOTE_MAX = 300;
