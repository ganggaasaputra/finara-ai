import { formatRupiah } from "@/lib/dates";
import type { T } from "@/lib/i18n/translate";

// Isi kartu sorotan di Beranda: satu hal yang paling perlu diketahui pengguna saat ini, lalu pertanyaan dan
// jalan pintas yang cocok. Murni hitungan dari angka, tanpa AI dan tanpa database.

type CategoryTotal = { category: string; total: number };

/** Keadaan bulan berjalan. Belanja harian (`daily`) tidak berisi tagihan, karena nominal tagihan memang tetap. */
export type MonthFacts = {
  /** Tanggal hari ini (1-31). */
  day: number;
  /** Sisa hari bulan ini, termasuk hari ini. */
  daysLeft: number;
  income: number;
  expense: number;
  /** Tagihan bulan ini yang belum dibayar. */
  unpaid: number;
  budgets: { category: string; limit: number; spent: number }[];
  savings: { balance: number; addedThisMonth: number };
  /** Target yang bagiannya bulan ini belum disetor penuh, tenggat terdekat dulu. */
  goals: { id: string; name: string; dueNow: number }[];
  daily: CategoryTotal[];
  /** Pengeluaran harian yang biasa: nilai tengah dua minggu terakhir, jadi satu belanja besar tidak mengubahnya. */
  usualPerDay: number;
  /** Berapa hari terakhir, sebelum hari ini, yang tidak punya catatan pengeluaran. */
  quietDays: number;
  /** Bulan lalu. `...SoFar` dihitung sampai tanggal yang sama dengan hari ini. */
  lastMonth: { expense: number; incomeSoFar: number; dailySoFar: CategoryTotal[] };
};

/** Dengan `href`, tombolnya membuka halaman itu. Tanpa `href`, teksnya adalah pertanyaan untuk asisten. */
type Chip = { text: string; href?: string };
export type Insight = { tone: "warn" | "good" | "info"; text: string; chips: Chip[] };
type Rule = (f: MonthFacts, t: T) => Insight | null;

const BILLS = "Tagihan";
const rp = formatRupiah;
const sum = (list: CategoryTotal[]) => list.reduce((n, c) => n + c.total, 0);
const percent = (part: number, whole: number) => Math.round((part / whole) * 100);

const ask = (text: string): Chip => ({ text });
const logNow = (t: T): Chip => ({ text: t("Catat transaksi"), href: "/transactions#catat" });
const openBudget = (t: T): Chip => ({ text: t("Atur budget"), href: "/budget" });

/** Bagian semua target bulan ini yang belum disetor. */
export const goalNeed = (f: MonthFacts) => f.goals.reduce((n, g) => n + g.dueNow, 0);
/** Sisa bulan ini setelah tagihan dan yang sudah ditabung. Dari sinilah setoran target diambil. */
export const afterBills = (f: MonthFacts) => f.income - f.expense - f.unpaid - Math.max(0, f.savings.addedThisMonth);
/** Uang yang benar-benar bebas dipakai: setelah tagihan, yang sudah ditabung, dan jatah target yang belum disetor. */
export const freeMoney = (f: MonthFacts) => afterBills(f) - goalNeed(f);
/** Belanja harian yang biasa, dihitung sampai akhir bulan. */
const usualLeft = (f: MonthFacts) => f.usualPerDay * f.daysLeft;
/** Uang untuk belanja harian. Setoran target yang terlalu besar tidak menghabiskan jatah makan: belanja yang biasa didahulukan selama uangnya ada. */
const dailyMoney = (f: MonthFacts) => Math.max(freeMoney(f), Math.min(afterBills(f), usualLeft(f)));

/** "tight" = cukup, asalkan belanja hariannya dikurangi dari biasanya. */
export type GoalRoom = "enough" | "tight" | "short";
/** Cukupkah uang bulan ini untuk sisa setoran target? null bila tidak ada yang perlu disetor, atau pemasukannya belum dicatat. */
export function goalRoom(f: MonthFacts): GoalRoom | null {
  if (f.income === 0 || goalNeed(f) === 0) return null;
  if (freeMoney(f) < 0) return "short";
  return f.daysLeft > 1 && usualLeft(f) > freeMoney(f) * 1.2 ? "tight" : "enough";
}

/** Sisa budget belanja harian; minus bila sudah lewat, null bila tidak ada budgetnya. */
export function budgetLeft(f: MonthFacts): number | null {
  const budgets = f.budgets.filter((b) => b.category !== BILLS);
  return budgets.length > 0 ? budgets.reduce((n, b) => n + b.limit - b.spent, 0) : null;
}

/**
 * Jatah belanja per hari sampai akhir bulan. Budget dan uang yang benar-benar ada sama-sama dihormati, jadi yang lebih kecil
 * yang dipakai. Budget tagihan tidak ikut, karena uangnya bukan untuk belanja harian. null bila keduanya belum diisi.
 */
export function dailyAllowance(f: MonthFacts): number | null {
  const budget = budgetLeft(f);
  const limits = [...(budget !== null ? [budget] : []), ...(f.income > 0 ? [dailyMoney(f)] : [])];
  return limits.length > 0 ? Math.max(0, Math.floor(Math.min(...limits) / f.daysLeft)) : null;
}

/** Seperti `dailyAllowance`, tetapi tanpa budget: berapa per hari yang sanggup dibayar uangnya. */
const moneyPerDay = (f: MonthFacts) => Math.floor(dailyMoney(f) / f.daysLeft);

/** Beda belanja harian dengan bulan lalu sampai tanggal yang sama. 0 bila datanya sedikit atau bedanya masih wajar. */
function dailyChange(f: MonthFacts): number {
  const before = sum(f.lastMonth.dailySoFar);
  const diff = sum(f.daily) - before;
  return f.day >= 5 && before > 0 && Math.abs(diff) >= Math.max(50_000, before * 0.2) ? diff : 0;
}

const nothingYet: Rule = (f, t) => {
  if (f.income > 0 || f.expense > 0) return null;
  if (f.lastMonth.expense > 0) {
    return {
      tone: "info",
      text: t("Belum ada catatan bulan ini. Bulan lalu pengeluaranmu {amount}.", { amount: rp(f.lastMonth.expense) }),
      chips: [logNow(t), ask(t("Rangkum keuanganku bulan lalu"))],
    };
  }
  return {
    tone: "info",
    text: t("Belum ada transaksi bulan ini. Tulis “makan siang 25 ribu” di Transaksi, atau foto struknya."),
    chips: [logNow(t), ask(t("Kamu bisa bantu apa saja?"))],
  };
};

/** Uangnya kurang, atau akan habis sebelum akhir bulan. Tanpa pemasukan yang dicatat, ini belum bisa dinilai. */
const shortOfMoney: Rule = (f, t) => {
  if (f.income === 0) return null;
  const left = f.income - f.expense;
  const unpaid = rp(f.unpaid);
  const cutBack = ask(t("Apa yang bisa aku kurangi bulan ini?"));
  const lastLonger = ask(t("Gimana biar cukup sampai akhir bulan?"));

  if (left < 0) {
    const over = rp(-left);
    return {
      tone: "warn",
      text:
        f.unpaid > 0
          ? t("Pengeluaranmu {over} lebih besar dari pemasukan, dan masih ada tagihan {unpaid}.", { over, unpaid })
          : t("Pengeluaran bulan ini {over} lebih besar dari pemasukan.", { over }),
      chips: [cutBack, ask(t("Kenapa bulan ini boros?"))],
    };
  }
  if (f.unpaid > left) {
    return {
      tone: "warn",
      text: t("Sisa bulan ini {left}, belum cukup untuk tagihan {unpaid} yang belum dibayar.", { left: rp(left), unpaid }),
      chips: [ask(t("Tagihan mana yang harus kubayar dulu?")), cutBack],
    };
  }
  if (afterBills(f) <= 0) {
    return {
      tone: "warn",
      text: t("Pemasukan bulan ini sudah habis untuk pengeluaran, tagihan, dan tabungan."),
      chips: [lastLonger, cutBack],
    };
  }
  const room = goalRoom(f);
  if (room === "short" || room === "tight") {
    const need = rp(goalNeed(f));
    return {
      tone: "warn",
      text:
        room === "short"
          ? t("Setelah tagihan, uangmu tinggal {left}, belum cukup untuk setoran target bulan ini, {need}.", { left: rp(afterBills(f)), need })
          : t("Uangmu cukup untuk setoran target {need} bulan ini, asal belanja harianmu dikurangi.", { need }),
      chips: [ask(t("Gimana biar targetku tetap jalan?")), { text: t("Lihat target"), href: "/goals" }],
    };
  }
  if (f.daysLeft > 1 && f.usualPerDay > moneyPerDay(f) * 1.2) {
    return {
      tone: "warn",
      text: t("Setelah tagihan dan tabungan, uangmu cukup untuk {limit} per hari, padahal biasanya kamu habis {usual}.", {
        limit: rp(moneyPerDay(f)),
        usual: rp(f.usualPerDay),
      }),
      chips: [lastLonger, cutBack],
    };
  }
  return null;
};

/** Budget terlampaui, atau terpakai jauh lebih cepat daripada jalannya bulan. */
const budgetPressure: Rule = (f, t) => {
  const used = (budgets: MonthFacts["budgets"]) => {
    const limit = budgets.reduce((n, b) => n + b.limit, 0);
    const spent = budgets.reduce((n, b) => n + b.spent, 0);
    return { over: spent - limit, share: limit > 0 ? spent / limit : 0 };
  };
  const all = used(f.budgets);
  const days = f.daysLeft;
  if (all.over > 0) {
    const amount = rp(all.over);
    return {
      tone: "warn",
      text: days > 1 ? t("Budget bulan ini terlampaui {amount}, padahal masih {days} hari lagi.", { amount, days }) : t("Budget bulan ini terlampaui {amount}.", { amount }),
      chips: [ask(t("Kategori mana yang bikin budgetku lewat?")), ask(days > 1 ? t("Gimana biar cukup sampai akhir bulan?") : t("Berapa budget yang pas bulan depan?"))],
    };
  }
  // Tagihan biasanya dibayar sekaligus di awal bulan, jadi cepatnya juga dinilai tanpa budget tagihan.
  const monthGone = f.day / (f.day + days - 1);
  const share = Math.min(all.share, used(f.budgets.filter((b) => b.category !== BILLS)).share);
  if (days < 3 || share < 0.4 || share < monthGone + 0.15) return null;
  return {
    tone: "warn",
    text: t("Budgetmu sudah terpakai {pct}%, padahal bulan ini masih {days} hari lagi.", { pct: percent(all.share, 1), days }),
    chips: [ask(t("Gimana biar cukup sampai akhir bulan?")), ask(t("Kategori mana yang paling boros?"))],
  };
};

/** Catatannya belum lengkap, jadi angka lain di Beranda belum bisa dipercaya. */
const incompleteRecords: Rule = (f, t) => {
  // Diingatkan bila bulan lalu di tanggal ini pemasukannya sudah ada, atau bila ini bulan pertama pengguna.
  if (f.income === 0 && (f.lastMonth.incomeSoFar > 0 || f.lastMonth.expense === 0)) {
    return {
      tone: "info",
      text: t("Pemasukan bulan ini belum dicatat, jadi sisa bulan ini terlihat minus."),
      chips: [{ text: t("Catat pemasukan"), href: "/transactions#catat" }, ask(t("Pengeluaran terbesarku bulan ini apa?"))],
    };
  }
  if (f.expense > 0 && f.quietDays >= 3) {
    return {
      tone: "info",
      text: t("Sudah {days} hari tidak ada pengeluaran yang tercatat. Kalau ada yang terlewat, catat sekarang.", { days: f.quietDays }),
      chips: [logNow(t), ask(t("Kapan terakhir aku mencatat?"))],
    };
  }
  return null;
};

const spendingUp: Rule = (f, t) => {
  const diff = dailyChange(f);
  if (diff <= 0) return null;
  const before = new Map(f.lastMonth.dailySoFar.map((c) => [c.category, c.total]));
  const rise = (c: CategoryTotal) => c.total - (before.get(c.category) ?? 0);
  const category = t(f.daily.reduce((top, c) => (rise(c) > rise(top) ? c : top)).category);
  return {
    tone: "warn",
    text: t("Di luar tagihan, pengeluaranmu naik {amount} dibanding periode yang sama bulan lalu, paling banyak di {category}.", { amount: rp(diff), category }),
    chips: [ask(t("Kenapa {category} naik bulan ini?", { category })), ask(t("Bandingkan dengan bulan lalu"))],
  };
};

/** Sepuluh hari terakhir dan uangnya masih ada: waktu yang pas untuk menabung, target dulu. */
const monthEnd: Rule = (f, t) => {
  const free = freeMoney(f);
  const [goal] = f.goals;
  if (goal && f.daysLeft <= 10 && goalRoom(f) === "enough") {
    return {
      tone: "info",
      text: t("Target {name} tinggal {amount} lagi untuk bulan ini, dan uangmu cukup.", { name: goal.name, amount: rp(goal.dueNow) }),
      chips: [{ text: t("Setor sekarang"), href: `/goals?setor=${goal.id}` }, ask(t("Berapa yang pas untuk ditabung bulan ini?"))],
    };
  }
  if (f.daysLeft > 10 || free < 50_000) return null;
  const amount = rp(free);
  if (f.savings.addedThisMonth > 0) {
    return {
      tone: "good",
      text: t("Bulan ini kamu sudah menabung {saved}, dan masih ada sisa {amount}.", { saved: rp(f.savings.addedThisMonth), amount }),
      chips: [ask(t("Rangkum keuanganku bulan ini")), ask(t("Berapa budget yang pas bulan depan?"))],
    };
  }
  return {
    tone: "good",
    text:
      f.unpaid > 0
        ? t("Setelah semua tagihan dibayar, masih ada sisa {amount}. Sebagian bisa kamu simpan di Tabungan.", { amount })
        : t("Menjelang akhir bulan masih ada sisa {amount}. Sebagian bisa kamu simpan di Tabungan.", { amount }),
    chips: [ask(t("Berapa yang pas untuk ditabung bulan ini?")), { text: t("Buat target"), href: "/goals" }],
  };
};

const onlyIncome: Rule = (f, t) => {
  if (f.expense > 0 || f.unpaid > 0) return null;
  return {
    tone: "info",
    text: t("Pemasukan {amount} sudah tercatat, dan belum ada pengeluaran bulan ini.", { amount: rp(f.income) }),
    chips: [ask(t("Bantu aku atur uang bulan ini")), f.budgets.length > 0 ? logNow(t) : openBudget(t)],
  };
};

const billsAhead: Rule = (f, t) => {
  if (f.unpaid === 0) return null;
  const which = ask(t("Tagihan apa yang belum kubayar?"));
  if (f.income === 0) {
    return {
      tone: "info",
      text: t("Masih ada tagihan {unpaid} yang belum dibayar bulan ini.", { unpaid: rp(f.unpaid) }),
      chips: [which, { text: t("Lihat tagihan"), href: "/transactions?jenis=tagihan#riwayat" }],
    };
  }
  return {
    tone: "info",
    text: t("Setelah tagihan dan tabungan, uangmu masih {amount} sampai akhir bulan.", { amount: rp(freeMoney(f)) }),
    chips: [ask(t("Hari ini masih aman buat jajan?")), which],
  };
};

const spendingDown: Rule = (f, t) => {
  const diff = dailyChange(f);
  if (diff >= 0) return null;
  return {
    tone: "good",
    text: t("Di luar tagihan, pengeluaranmu turun {amount} dibanding periode yang sama bulan lalu. Pertahankan, ya!", { amount: rp(-diff) }),
    chips: [ask(t("Di mana aku paling hemat bulan ini?")), ask(f.savings.balance > 0 ? t("Berapa yang pas untuk ditabung bulan ini?") : t("Bantu aku mulai nabung"))],
  };
};

/** Tidak ada yang mendesak: beri gambaran sampai hari ini. Selalu ada hasilnya. */
const allGood = (f: MonthFacts, t: T): Insight => {
  const safeToday = ask(t("Hari ini masih aman buat jajan?"));
  const biggest = ask(t("Pengeluaran terbesarku bulan ini apa?"));
  if (f.budgets.length > 0) {
    const limit = f.budgets.reduce((n, b) => n + b.limit, 0);
    const spent = f.budgets.reduce((n, b) => n + b.spent, 0);
    return { tone: "good", text: t("Budgetmu masih aman: {pct}% terpakai sampai hari ini.", { pct: percent(spent, limit) }), chips: [safeToday, biggest] };
  }
  if (f.income > 0) {
    return { tone: "good", text: t("Uangmu cukup untuk {limit} per hari sampai akhir bulan.", { limit: rp(moneyPerDay(f)) }), chips: [safeToday, openBudget(t)] };
  }
  const [top] = f.daily;
  if (top) {
    const category = t(top.category);
    return {
      tone: "info",
      text: t("Di luar tagihan, uangmu paling banyak keluar untuk {category}: {amount}.", { category, amount: rp(top.total) }),
      chips: [ask(t("Berapa budget yang pas untuk {category}?", { category })), openBudget(t)],
    };
  }
  return { tone: "info", text: t("Sejauh ini pengeluaranmu baru untuk tagihan: {amount}.", { amount: rp(f.expense) }), chips: [biggest, openBudget(t)] };
};

/** Dari yang paling mendesak. Yang pertama cocok yang ditampilkan. */
const RULES: Rule[] = [nothingYet, shortOfMoney, budgetPressure, incompleteRecords, spendingUp, monthEnd, onlyIncome, billsAhead, spendingDown];

export function monthInsight(facts: MonthFacts, t: T): Insight {
  for (const rule of RULES) {
    const insight = rule(facts, t);
    if (insight) return insight;
  }
  return allGood(facts, t);
}

/** Tiga contoh pertanyaan untuk chat yang masih kosong: yang cocok dengan keadaan pengguna dulu, lalu yang umum. */
export function chatIdeas(facts: MonthFacts, t: T): string[] {
  const fitting = monthInsight(facts, t).chips.flatMap((chip) => (chip.href ? [] : [chip.text]));
  if (facts.goals.length > 0) fitting.push(t("Gimana progres targetku?"));
  const general =
    facts.income > 0 || facts.expense > 0
      ? [t("Hari ini masih aman buat jajan?"), t("Bantu aku mulai nabung"), t("Pengeluaran terbesarku bulan ini apa?")]
      : [t("Bagaimana cara mencatat transaksi?"), t("Bantu aku mulai nabung")];
  return [...new Set([...fitting, ...general])].slice(0, 3);
}
