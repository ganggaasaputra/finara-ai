import { getT } from "@/lib/i18n/server";

/** Kartu-kartu berisi judul dan daftar butir, dipakai halaman Syarat dan Privasi. Dua kolom di layar lebar. */
export async function InfoSections({ sections }: { sections: { title: string; items: string[] }[] }) {
  const t = await getT();
  return (
    <div className="flex flex-col gap-4 md:grid md:grid-cols-2 md:gap-5">
      {sections.map((section) => (
        <section key={section.title} className="card p-4 md:p-6">
          <h2 className="text-sm font-semibold md:text-base">{t(section.title)}</h2>
          <ul className="mt-2 list-disc pl-5 text-sm text-muted md:mt-3">
            {section.items.map((item) => (
              <li key={item} className="mt-1 md:mt-1.5">
                {t(item)}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
