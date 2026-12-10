import type { Metadata } from "next";
import Link from "next/link";
import { languages } from "../lib/i18n/locale";
import { translator } from "../lib/i18n/messages";
import { getLocale } from "../lib/i18n/request-locale";
import { changeLanguage } from "./language-action";
import { LocaleProvider } from "../components/locale-provider";
import "./style.css";

/** Localize the browser title using the language selected for the request. */
export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await getLocale());
  return {
    title: t("Church Member Portal"),
    description: t("Your congregation’s private member portal."),
    robots: { index: false, follow: false },
  };
}

/** Provide the locale and shared document structure to every portal page. */
export default async function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const t = translator(locale);
  return <html lang={locale}><body>
    <a className="skip" href="#main">{t("Skip to content")}</a>
    <header className="top"><div className="wrap">
      <Link href="/dashboard" className="brand"><span aria-hidden="true">✦</span> {t("Church Member Portal")}</Link>
      <form action={changeLanguage} className="language-selector" key={locale}>
        <select aria-label={t("Language")} name="language" defaultValue={locale}>
          {Object.entries(languages).map(([code, name]) => <option key={code} value={code} lang={code}>{name}</option>)}
        </select>
        <button className="quiet">{t("Apply")}</button>
      </form>
    </div></header>
    <main id="main" className="wrap"><LocaleProvider value={locale}>{children}</LocaleProvider></main>
  </body></html>;
}
