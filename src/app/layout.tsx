import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { headers } from "next/headers";
import { InstalledApp } from "@/components/installed-app";
import { Splash } from "@/components/splash";
import { LinkRescue } from "@/components/link-rescue";
import { PressRescue } from "@/components/press-rescue";
import { TouchLight } from "@/components/touch-light";
import { I18nProvider } from "@/lib/i18n/provider";
import { dictionaryFor, getI18n, getT } from "@/lib/i18n/server";
import "./globals.css";

// Satu keluarga huruf untuk judul dan teks.
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: "Finara AI",
    // Berkasnya di public/, jadi dikirim langsung sebagai berkas statis tanpa menjalankan server.
    icons: { icon: "/icon.png", apple: "/apple-icon.png" },
    description: t("Catat uang dengan kalimat atau foto struk, lalu tanya asisten soal pengeluaranmu."),
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale } = await getI18n();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang={locale} suppressHydrationWarning className={`${poppins.variable} h-full antialiased`}>
      <head>
        {/* Pasang tema sebelum halaman tampil supaya tidak berkedip. Bawaan Light: hanya Dark kalau pengguna memilihnya (tersimpan), setelan sistem tidak dipakai. */}
        {/* Browser menyembunyikan isi nonce setelah halaman dimuat, jadi perbedaannya dengan server memang wajar. */}
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");if(t!=="dark")t="light";document.documentElement.dataset.theme=t}catch(e){}try{if(sessionStorage.getItem("splash"))document.documentElement.dataset.splash="off";else sessionStorage.setItem("splash","1")}catch(e){}`,
          }}
        />
      </head>
      <body className="flex min-h-dvh flex-col">
        <I18nProvider locale={locale} dict={dictionaryFor(locale)}>
          <Splash />
          <TouchLight />
          <LinkRescue />
          <PressRescue />
          <InstalledApp />
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
