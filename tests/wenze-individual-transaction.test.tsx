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
}));
vi.mock("../app/components/shida/wenze-buyer", () => ({
  WenzeBuyerProvider: ({children}: {children: import("react").ReactNode}) => children,
  useWenzeBuyer: () => ({binding: fixture.binding, checking: false, login: vi.fn()}),
}));
vi.mock("react", async original => ({
  ...await original<typeof import("react")>(),
  useEffect: (effect: (typeof fixture.effects)[number]) => {fixture.effects.push(effect);},
  useState: (initial: unknown) => fixture.state++ === 0
    ? [fixture.view, fixture.setView] : [initial, vi.fn()],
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

for (const status of ["expired", "rejected"] as const) {
  it.each(locales)(`%s labels ${status} orders as terminal`, locale => {
    fixture.view = {...order, status, payment_status: "cancelled", fulfillment_status: "cancelled"};
    const t = transactionCopy[locale];
    const html = renderToStaticMarkup(<WenzeIndividualTransaction locale={locale} reference={reference}/>);
    expect(html).toContain(`<h2>${t[status]}</h2>`);
    expect(html).not.toContain(t.pending);
    expect(html).not.toContain("<button");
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
  expect(html).toContain("Payment receipt · SYNTHETIC_RECEIPT");
  expect(html).toContain("Transaction summary");
});

it.each(["seller", "buyer", "anonymous", "loading"] as const)("chooses Back safely for %s", role => {
  if (role === "anonymous") fixture.binding = null;
  fixture.view = role === "loading" ? null : {...order, role: role === "buyer" ? "buyer" : "seller"};
  const html = renderToStaticMarkup(<WenzeIndividualTransaction locale="fr" reference={reference}/>);
  const destination = role === "seller"
    ? "/fr/shida/space?view=transactions&amp;role=seller" : "/fr/shida/space?view=transactions";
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
