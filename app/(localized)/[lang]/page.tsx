import { notFound, redirect } from "next/navigation";
import { HomePage } from "../../components/pages/localized-pages";
import { isLocale, pageMetadata } from "../../lib/i18n";
import { discoveryPath } from "../../lib/discovery-copy";

type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  return isLocale(lang) ? pageMetadata(lang, "home") : {};
}
export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (lang === "ln" || lang === "sw") redirect(discoveryPath(lang, "/shida/"));
  if (!isLocale(lang)) notFound();
  return <HomePage locale={lang}/>;
}
