import Link from "@/components/link";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureDefaults } from "@/lib/finance/queries";
import { FinaraBrand } from "@/components/finara-logo";
import { BottomNav, TopNav } from "./nav";
import { getT } from "@/lib/i18n/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
  const user = await requireUser();
  const db = getDb();
  const [avatar] = await Promise.all([
    db.avatar.findUnique({ where: { userId: user.id }, select: { image: true } }),
    ensureDefaults(db, user.id),
  ]);
  const initial = (user.name || user.email || "?").charAt(0).toUpperCase();

  return (
    <>
      <div aria-hidden="true" className="app-canvas" />
      {/* Di HP, navigasi ada di bawah dan akun di halaman /account. */}
      <header className="sticky top-3 z-10 mt-3 hidden w-full px-4 md:block">
        {/* Tiga kolom: logo kiri, menu tepat di tengah, akun kanan. Tema, bahasa, kartu, dan Keluar ada di halaman akun.
            viewTransitionName harus di elemen kacanya sendiri. Di pembungkusnya, halaman di belakang kaca tidak ikut diburamkan. */}
        <div
          style={{ viewTransitionName: "top-bar" }}
          className="glass-bar mx-auto grid h-16 w-full max-w-248 grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-full pl-5 pr-3"
        >
          <Link href="/dashboard" className="justify-self-start whitespace-nowrap rounded-lg">
            <FinaraBrand />
          </Link>
          <TopNav />
          <Link
            href="/account"
            title={user.email ?? undefined}
            aria-label={t("Akun {name}", { name: user.name || user.email || "" })}
            className="group flex min-w-0 max-w-full items-center gap-2.5 justify-self-end rounded-full"
          >
            {/* Nama panjang dipotong dengan titik-titik, supaya menu tetap di tengah. */}
            {user.name && <span className="max-w-44 truncate text-sm font-medium transition-colors group-hover:text-accent">{user.name}</span>}
            {avatar ? (
              // Data URL kecil dari database, tidak perlu optimasi gambar.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatar.image}
                alt=""
                width={40}
                height={40}
                className="h-10 w-10 shrink-0 rounded-full object-cover transition group-hover:ring-2 group-hover:ring-(--accent-ring)"
              />
            ) : (
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft font-display text-sm font-bold text-accent transition group-hover:ring-2 group-hover:ring-(--accent-ring)">
                {initial}
              </span>
            )}
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-34 pt-6 md:pb-12 md:pt-7">{children}</main>
      <BottomNav />
    </>
  );
}
