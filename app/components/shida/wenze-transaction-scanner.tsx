"use client";

import {useCallback, useEffect} from "react";
import type {WenzeLocale} from "../../lib/wenze-copy";
import {parseWenzeTransactionQr, transactionReference, wenzeTransactionHref} from "../../lib/wenze-individual-transaction-copy";
import {transactionScannerCopy} from "../../lib/wenze-transaction-scanner-copy";
import {WenzeCamera} from "./wenze-camera";
import {WenzeTransactionManualAccess} from "./wenze-individual-transaction";
import styles from "./wenze-individual-transaction.module.css";

export function WenzeTransactionScanner({locale, reference}: {locale: WenzeLocale; reference: string}) {
  const copy = transactionScannerCopy[locale];
  const parseCode = useCallback((raw: string) => parseWenzeTransactionQr(raw, window.location.origin), []);
  useEffect(() => {
    // The scanner response alone permits the camera. A Next Link in the shared
    // shell must leave via a new document so its policy cannot follow the SPA.
    const leave = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      const anchor = target instanceof Element ? target.closest("a[href]") : null;
      if (!anchor || anchor.getAttribute("target") === "_blank" || anchor.hasAttribute("download")) return;
      const destination = new URL((anchor as HTMLAnchorElement).href);
      if (destination.origin !== window.location.origin || destination.pathname === window.location.pathname) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      window.location.assign(destination.href);
    };
    const back = () => { if (!window.location.pathname.endsWith("/transaction/scan/")) window.location.reload(); };
    document.addEventListener("click", leave, true);
    window.addEventListener("popstate", back);
    return () => { document.removeEventListener("click", leave, true); window.removeEventListener("popstate", back); };
  }, []);
  const back = transactionReference.test(reference)
    ? wenzeTransactionHref(locale, reference)
    : `${locale === "en" ? "" : `/${locale}`}/shida/wenze/transaction/`;
  return <main className={`container ${styles.page}`}>
    <a href={back}>← {copy.back}</a>
    <h1>{copy.title}</h1>
    <section className={styles.card}>
      <p>{copy.help}</p>
      <WenzeCamera locale={locale} requiredFormats={["qr_code"]} parseCode={parseCode}
        scanCopy={copy} onCode={found => window.location.assign(wenzeTransactionHref(locale, found))}/>
    </section>
    <section className={styles.card}>
      <WenzeTransactionManualAccess locale={locale}/>
    </section>
  </main>;
}
