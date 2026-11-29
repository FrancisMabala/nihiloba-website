import {renderToStaticMarkup} from "react-dom/server";
import {afterEach, beforeEach, expect, it, vi} from "vitest";
import {WenzeIndividualTransaction} from "../app/components/shida/wenze-individual-transaction";
import {transactionCopy} from "../app/lib/wenze-individual-transaction-copy";

const fixture = vi.hoisted(() => ({
  binding: null as string | null,
  view: null as unknown,
  state: 0,
  effects: [] as (() => (() => void) | undefined)[],
  setView: vi.fn(),
  setError: vi.fn(),
  showQr: false,
  documentPanel: false,
  openDocument: false,
  documentResultState: false,
  panelResult: null as {url: string} | null,
  setDocumentResult: vi.fn(),
}));
vi.mock("../app/components/shida/wenze-buyer", () => ({
  WenzeBuyerProvider: ({children}: {children: import("react").ReactNode}) => children,
  useWenzeBuyer: () => ({binding: fixture.binding, checking: false, login: vi.fn()}),
}));
vi.mock("react", async original => ({
  ...await original<typeof import("react")>(),
  useEffect: (effect: (typeof fixture.effects)[number]) => {fixture.effects.push(effect);},
  useId: () => {
    fixture.documentPanel = true;
    return "document-panel-" + fixture.state;
  },
  useState: (initial: unknown) => {
    const index = fixture.state++;
    if (index === 0) return [fixture.view, fixture.setView];
    if (index === 1) return [null, fixture.setError];
    if (index === 7) return [fixture.showQr, vi.fn()];
    if (fixture.documentPanel) {
      fixture.documentPanel = false;
      fixture.documentResultState = fixture.openDocument;
      return [fixture.openDocument, vi.fn()];
    }
    if (fixture.documentResultState) {
      fixture.documentResultState = false;
      return [fixture.panelResult, fixture.setDocumentResult];
    }
    return [initial, vi.fn()];
  },
}));

const reference = "SH-SO-012345ABCD";
const order = {
  order_reference: reference,
  role: "buyer",
  articles: [],
  amount: "20.00",
  currency: "USD",
  status: "completed",
  payment_status: "unrecorded",
  fulfillment_status: "unrecorded",
  allowed_actions: [],
  qr_url: null,
  payment_receipt: null,
  transaction_summary: null,
};
const locales = ["en", "fr", "ln", "sw"] as const;

beforeEach(() => {
  fixture.binding = "synthetic-session-binding";
  fixture.view = order;
  fixture.state = 0;
  fixture.effects = [];
  fixture.setView.mockReset();
  fixture.setError.mockReset();
  fixture.showQr = false;
  fixture.setDocumentResult.mockReset();
  fixture.openDocument = false;
  fixture.documentPanel = false;
  fixture.documentResultState = false;
  fixture.panelResult = null;
});
afterEach(() => vi.unstubAllGlobals());

it.each(locales)("%s shows a historical order without claiming a confirmed handover", locale => {
  const t = transactionCopy[locale];
  const html = renderToStaticMarkup(<WenzeIndividualTransaction locale={locale} reference={reference}/>);
  expect(html).toContain(`<h2>${t.historicalCompletion}</h2>`);
  expect(html).toContain(`<li>${t.payment} · ${t.unrecorded}</li>`);
  expect(html).toContain(`<li>${t.article} · ${t.unrecorded}</li>`);
  expect(html).not.toContain(t.confirmed);
  expect(html).not.toContain(t.receipt);
  expect(html).not.toContain(t.summary);
});

it.each(locales)("%s shows only the missing confirmation reminders", locale => {
  const t = transactionCopy[locale];
  fixture.view = {...order, status: "confirmed", payment_status: "pending", fulfillment_status: "pending"};
  let html = renderToStaticMarkup(<WenzeIndividualTransaction locale={locale} reference={reference}/>);
  expect(html).toContain(t.remindCash);
  expect(html).toContain(t.remindArticle);
  fixture.state = 0;
  fixture.view = {...order, status: "confirmed", payment_status: "confirmed", fulfillment_status: "pending"};
  html = renderToStaticMarkup(<WenzeIndividualTransaction locale={locale} reference={reference}/>);
  expect(html).not.toContain(t.remindCash);
  expect(html).toContain(t.remindArticle);
  fixture.state = 0;
  fixture.view = {...order, status: "disputed", payment_status: "confirmed", fulfillment_status: "pending"};
  html = renderToStaticMarkup(<WenzeIndividualTransaction locale={locale} reference={reference}/>);
  expect(html).not.toContain(t.remindCash);
  expect(html).not.toContain(t.remindArticle);
  fixture.state = 0;
  fixture.view = {...order, status: "confirmed", amount: null, payment_status: "pending", fulfillment_status: "pending"};
  html = renderToStaticMarkup(<WenzeIndividualTransaction locale={locale} reference={reference}/>);
  expect(html).toContain(t.unknown);
  expect(html).not.toContain(t.remindCash);
  expect(html).toContain(t.remindArticle);
});

for (const status of ["expired", "rejected"] as const) {
  it.each(locales)(`%s labels ${status} orders as terminal`, locale => {
    fixture.view = {...order, status, payment_status: "cancelled", fulfillment_status: "cancelled"};
    const t = transactionCopy[locale];
    const html = renderToStaticMarkup(<WenzeIndividualTransaction locale={locale} reference={reference}/>);
    expect(html).toContain(`<h2>${t[status]}</h2>`);
    expect(html).not.toContain(t.pending);
    expect(html.match(/<button\b/g)).toHaveLength(1);
    expect(html).toContain(t.preparePdf);
  });
}

it("keeps confirmation documents for a completed transaction with recorded evidence", () => {
  fixture.view = {
    ...order, payment_status: "confirmed", fulfillment_status: "received",
    payment_receipt: {receipt_ref: "SYNTHETIC_RECEIPT"},
    transaction_summary: {completed_at: "2026-11-29T12:00:00Z"},
  };
  const html = renderToStaticMarkup(<WenzeIndividualTransaction locale="en" reference={reference}/>);
  expect(html).toContain("Transaction completed");
  expect(html).toMatch(/<section[^>]*id="payment-receipt"[^>]*tabindex="-1"[^>]*aria-labelledby="([^"]+)"[^>]*><h3 id="\1">Payment receipt<\/h3><p>SYNTHETIC_RECEIPT<\/p>/i);
  expect(html).toContain("Transaction summary");
});

it.each(["seller", "buyer", "anonymous", "loading"] as const)("chooses Back safely for %s", role => {
  if (role === "anonymous") fixture.binding = null;
  fixture.view = role === "loading" ? null : {...order, role: role === "buyer" ? "buyer" : "seller"};
  const html = renderToStaticMarkup(<WenzeIndividualTransaction locale="fr" reference={reference}/>);
  const destination = role === "seller"
    ? "/fr/shida/space?view=transactions&amp;role=seller" : "/fr/shida/space?view=customer-activity&amp;module=wenze&amp;type=orders";
  expect(html).toContain(`href="${destination}">← Retour`);
  if (role === "anonymous") {
    expect(html).toContain(`>${transactionCopy.fr.signIn}</button>`);
    expect(html).not.toContain(reference);
  }
});

it("after inline sign-in, reads the original scan using the bound account", async () => {
  fixture.view = null;
  const fetcher = vi.fn(async () => Response.json(order));
  vi.stubGlobal("fetch", fetcher);
  renderToStaticMarkup(<WenzeIndividualTransaction locale="en" reference={reference}/>);
  const cleanup = fixture.effects.map(effect => effect());
  try {
    await vi.waitFor(() => expect(fixture.setView).toHaveBeenCalledWith(order));
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(
      `/api/shida/personal/wenze-buyer/transactions/${reference}/`,
      expect.objectContaining({headers: {"X-Shida-Session": fixture.binding}, cache: "no-store"}),
    );
  } finally {
    cleanup.forEach(dispose => dispose?.());
  }
});


it.each(locales)("%s gates the documents on the recorded milestones", locale => {
  const t = transactionCopy[locale];
  for (const phase of ["registered", "article-first", "legacy-paid", "paid", "complete"] as const) {
    fixture.state = 0;
    const paid = phase === "paid" || phase === "complete";
    fixture.view = {
      ...order,
      status: phase === "complete" ? "completed" : "reserved",
      payment_status: paid || phase === "legacy-paid" ? "confirmed" : "pending",
      fulfillment_status: phase === "article-first" || phase === "complete" ? "received" : "pending",
      payment_receipt: paid ? {receipt_ref: "SYNTHETIC_RECEIPT"} : null,
      transaction_summary: phase === "complete" ? {completed_at: "2026-11-29T12:00:00Z"} : null,
    };
    const html = renderToStaticMarkup(<WenzeIndividualTransaction locale={locale} reference={reference}/>);
    expect(html).toContain(t.orderConfirmation);
    expect(html).toContain(t.orderDocumentNotice);
    expect(html).toContain(t.preparePdf);
    expect(html.includes(t.receipt)).toBe(paid);
    expect(html.includes('id="payment-receipt"')).toBe(paid);
    expect(html.includes(t.summary)).toBe(phase === "complete");
  }
});

it.each(locales)("%s labels the new-tab preview and downloadable PDF accurately", locale => {
  fixture.openDocument = true;
  fixture.panelResult = {url: "blob:synthetic-pdf"};
  const t = transactionCopy[locale];
  const html = renderToStaticMarkup(<WenzeIndividualTransaction locale={locale} reference={reference}/>);
  expect(html).toContain('href="blob:synthetic-pdf" target="_blank" rel="noopener noreferrer"');
  expect(html).toContain(t.previewPdf);
  expect(html).toContain(t.downloadPdf);
  expect(html).toContain(t.closePdf);
  expect(html).toContain('download="wenze-order-confirmation-' + reference + '-' + locale + '.pdf"');
});

it("revokes the PDF URL when the preview effect is disposed", async () => {
  fixture.openDocument = true;
  const fetcher = vi.fn(async () => new Response("%PDF-synthetic", {headers: {"Content-Type": "application/pdf"}}));
  const create = vi.fn(() => "blob:synthetic-pdf");
  const revoke = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  vi.stubGlobal("URL", class extends URL {static createObjectURL = create; static revokeObjectURL = revoke;});
  renderToStaticMarkup(<WenzeIndividualTransaction locale="ln" reference={reference}/>);
  const documentEffect = fixture.effects.at(-1);
  expect(documentEffect).toBeDefined();
  const cleanup = documentEffect!();
  await vi.waitFor(() => expect(fixture.setDocumentResult).toHaveBeenCalledWith({url: "blob:synthetic-pdf"}));
  expect(fetcher).toHaveBeenCalledExactlyOnceWith(
    "/api/shida/personal/wenze-buyer/transactions/" + reference + "/documents/order-confirmation/?language=ln&disposition=inline",
    expect.objectContaining({headers: {"X-Shida-Session": fixture.binding}, credentials: "same-origin", cache: "no-store", redirect: "error"}),
  );
  cleanup?.();
  expect(revoke).toHaveBeenCalledExactlyOnceWith("blob:synthetic-pdf");
});

it("aborts a pending PDF fetch and discards a response arriving after cleanup", async () => {
  fixture.openDocument = true;
  let complete!: (response: Response) => void;
  const fetcher = vi.fn<typeof fetch>(() => new Promise(resolve => {complete = resolve;}));
  const create = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  vi.stubGlobal("URL", class extends URL {static createObjectURL = create;});
  renderToStaticMarkup(<WenzeIndividualTransaction locale="en" reference={reference}/>);
  const cleanup = fixture.effects.at(-1)?.();
  cleanup?.();
  expect(fetcher.mock.calls[0][1]?.signal?.aborted).toBe(true);
  complete(new Response("%PDF-synthetic", {headers: {"Content-Type": "application/pdf"}}));
  await new Promise(resolve => setImmediate(resolve));
  expect(create).not.toHaveBeenCalled();
  expect(fixture.setDocumentResult).not.toHaveBeenCalled();
});


it.each([
  [200, "text/html"],
  [404, "application/pdf"],
])("rejects document fetch with status %s and MIME %s", async (status, mime) => {
  fixture.openDocument = true;
  const create = vi.fn();
  vi.stubGlobal("URL", class extends URL {static createObjectURL = create;});
  vi.stubGlobal("fetch", vi.fn(async () => new Response("synthetic", {status, headers: {"Content-Type": mime}})));
  renderToStaticMarkup(<WenzeIndividualTransaction locale="en" reference={reference}/>);
  const cleanup = fixture.effects.at(-1)?.();
  try {
    await vi.waitFor(() => expect(fixture.setDocumentResult).toHaveBeenCalledExactlyOnceWith("failed"));
    expect(create).not.toHaveBeenCalled();
  } finally {
    cleanup?.();
  }
});

it.each([401, 403])("clears the transaction when a PDF returns %s", async status => {
  fixture.openDocument = true;
  vi.stubGlobal("fetch", vi.fn(async () => new Response("denied", {status})));
  renderToStaticMarkup(<WenzeIndividualTransaction locale="en" reference={reference}/>);
  const cleanup = fixture.effects.at(-1)?.();
  try {
    await vi.waitFor(() => expect(fixture.setError).toHaveBeenCalledWith("denied"));
    expect(fixture.setView).toHaveBeenCalledWith(null);
    expect(fixture.setDocumentResult).not.toHaveBeenCalledWith("failed");
  } finally {
    cleanup?.();
  }
});

it.each([401, 403])("clears the transaction when QR access returns %s", async status => {
  fixture.view = {...order, qr_url: "/private-qr"};
  fixture.showQr = true;
  vi.stubGlobal("fetch", vi.fn(async () => new Response("denied", {status})));
  renderToStaticMarkup(<WenzeIndividualTransaction locale="en" reference={reference}/>);
  const qrEffect = fixture.effects[2];
  expect(qrEffect).toBeDefined();
  const cleanup = qrEffect();
  try {
    await vi.waitFor(() => expect(fixture.setError).toHaveBeenCalledWith("denied"));
    expect(fixture.setView).toHaveBeenCalledWith(null);
  } finally {
    cleanup?.();
  }
});
