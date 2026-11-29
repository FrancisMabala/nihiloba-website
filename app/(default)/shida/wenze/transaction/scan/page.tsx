import {WenzeTransactionScanner} from "../../../../../components/shida/wenze-transaction-scanner";

export const metadata = {title: "Wenze QR | NIHILOBA", robots: {index: false, follow: false}, referrer: "no-referrer" as const};

export default async function Page({searchParams}: {searchParams: Promise<{ref?: string | string[]}>}) {
  const {ref} = await searchParams;
  return <WenzeTransactionScanner locale="en" reference={typeof ref === "string" ? ref : ""}/>;
}
