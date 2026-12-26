import Link from "@/components/link";
import { CardIcon, ChevronIcon, KeyIcon, LockIcon, PersonLockIcon, ShieldIcon } from "@/components/ui";
import { getT } from "@/lib/i18n/server";

/** Kartu "Keamanan & Privasi": empat pintasan ke halaman yang sudah ada. */
export async function SecuritySection({ hasPin }: { hasPin: boolean }) {
  const t = await getT();
  const rows = [
    { href: "/sources", label: t("Kelola sumber dana"), Icon: CardIcon },
    { href: "/reset-password?dari=profil", label: t("Ubah password"), Icon: KeyIcon },
    { href: "/pin?dari=profil", label: hasPin ? t("Ubah PIN") : t("Buat PIN"), Icon: LockIcon },
    { href: "/account/privacy", label: t("Pengaturan privasi"), Icon: PersonLockIcon },
  ];
  return (
    <section aria-labelledby="security-title" className="card p-4">
      <h2 id="security-title" className="flex items-center gap-2.5 px-1 pb-3 pt-0.5 text-sm font-semibold">
        <ShieldIcon width={20} height={20} className="text-accent" />
        {t("Keamanan & Privasi")}
      </h2>
      <ul className="flex flex-col gap-2.5">
        {rows.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5 text-sm font-semibold transition duration-200 hover:border-accent hover:bg-accent-soft active:scale-[0.98]"
            >
              <Icon width={20} height={20} className="text-muted transition-colors group-hover:text-accent" />
              {label}
              <ChevronIcon
                width={16}
                height={16}
                className="ml-auto text-muted transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
