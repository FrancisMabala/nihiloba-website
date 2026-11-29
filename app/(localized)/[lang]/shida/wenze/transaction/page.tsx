import {WenzeIndividualTransaction} from "../../../../../components/shida/wenze-individual-transaction";

export const metadata = {title: "Wenze | NIHILOBA", robots: {index: false, follow: false}, referrer: "no-referrer" as const};

export default async function Page({params, searchParams}: {params: Promise<{lang: string}>; searchParams: Promise<{ref?: string | string[]}>}) {
  const [{lang}, {ref}] = await Promise.all([params, searchParams]);
  const locale = lang === "fr" || lang === "ln" || lang === "sw" ? lang : "en";
  return <WenzeIndividualTransaction locale={locale} reference={typeof ref === "string" ? ref : ""}/>;
}
