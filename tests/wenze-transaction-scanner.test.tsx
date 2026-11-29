import {describe, expect, it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {parseWenzeTransactionQr, wenzeTransactionHref} from "../app/lib/wenze-individual-transaction-copy";
import {WenzeTransactionScanner} from "../app/components/shida/wenze-transaction-scanner";
import {transactionScannerCopy} from "../app/lib/wenze-transaction-scanner-copy";

const reference = "SH-SO-0123456789";
const origin = "https://nihiloba.com";

describe("individual transaction QR scanner", () => {
  it("accepts only exact same-origin transaction links and extracts a locator", () => {
    for (const path of ["/shida/wenze/transaction/", "/fr/shida/wenze/transaction/",
      "/ln/shida/wenze/transaction/", "/sw/shida/wenze/transaction/"]) {
      expect(parseWenzeTransactionQr(`${origin}${path}?ref=${reference}`, origin)).toBe(reference);
    }
    for (const value of [
      `${origin}/shida/wenze/transaction/?ref=${reference}&next=https://evil.example`,
      `${origin}/shida/wenze/transaction/?ref=${reference}#payment-receipt`,
      `${origin}/shida/wenze/transaction/scan/?ref=${reference}`,
      `${origin}/shida/wenze/transaction/?ref=SH-SO-INVALID`,
      `https://evil.example/shida/wenze/transaction/?ref=${reference}`,
      `https://user@nihiloba.com/shida/wenze/transaction/?ref=${reference}`,
      reference,
    ]) expect(parseWenzeTransactionQr(value, origin)).toBeNull();
  });

  it("renders a camera control and manual entry in all four languages", () => {
    for (const locale of ["en", "fr", "ln", "sw"] as const) {
      const html = renderToStaticMarkup(<WenzeTransactionScanner locale={locale} reference={reference}/>);
      expect(html).toContain(transactionScannerCopy[locale].title);
      expect(html).toContain(transactionScannerCopy[locale].help);
      expect(html).toContain(`href="${wenzeTransactionHref(locale, reference)}"`);
      expect(html).toContain("pattern=");
      expect(html).not.toContain("<main");
    }
  });
});
