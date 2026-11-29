import {WenzeIndividualTransaction} from "../../../../components/shida/wenze-individual-transaction";

export const metadata = {title: "Wenze | NIHILOBA", robots: {index: false, follow: false}, referrer: "no-referrer" as const};

export default async function Page({searchParams}: {searchParams: Promise<{ref?: string | string[]}>}) {
  const {ref} = await searchParams;
  return <WenzeIndividualTransaction locale="en" reference={typeof ref === "string" ? ref : ""}/>;
}
