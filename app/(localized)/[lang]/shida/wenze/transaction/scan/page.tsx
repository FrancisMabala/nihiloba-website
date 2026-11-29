import {WenzeTransactionScanner} from "../../../../../../components/shida/wenze-transaction-scanner";

export const metadata = {title: "Wenze QR | NIHILOBA", robots: {index: false, follow: false}, referrer: "no-referrer" as const};

export default async function Page({params, searchParams}: {params: Promise<{lang: string}>; searchParams: Promise<{ref?: string | string[]}>}) {
  const [{lang}, {ref}] = await Promise.all([params, searchParams]);
  const locale = lang === "fr" || lang === "ln" || lang === "sw" ? lang : "en";
  return <WenzeTransactionScanner locale={locale} reference={typeof ref === "string" ? ref : ""}/>;
}
