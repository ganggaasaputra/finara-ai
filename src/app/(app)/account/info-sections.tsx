import { getT } from "@/lib/i18n/server";

/** Kartu-kartu berisi judul dan daftar butir, dipakai halaman Syarat dan Privasi. */
export async function InfoSections({ sections }: { sections: { title: string; items: string[] }[] }) {
  const t = await getT();
  return sections.map((section) => (
    <section key={section.title} className="card p-4">
      <h2 className="text-sm font-semibold">{t(section.title)}</h2>
      <ul className="mt-2 list-disc pl-5 text-sm text-muted">
        {section.items.map((item) => (
          <li key={item} className="mt-1">
            {t(item)}
          </li>
        ))}
      </ul>
    </section>
  ));
}
