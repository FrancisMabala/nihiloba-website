import type {ComponentProps} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {expect, it} from "vitest";
import {TransactionCounterparty} from "../app/components/shida/personal-transactions";
import {WenzeOrderDetail} from "../app/components/shida/wenze-buyer-orders";
import {WenzeOrdersView, type SellerOrder} from "../app/components/shida/wenze-orders-view";
import type {Transaction} from "../app/lib/personal-transactions";

const binding = "a".repeat(64);
const reference = "SH-SO-123456ABCD";
const alias = "Historical private alias";
const shop = "Professional shop name";
const customer = "Professional order customer";
const profile = {profile_ref: "PPR_" + "b".repeat(32), display_name: "Consented current name",
  introduction: null, public_city: null, avatar: null, member_since: null, verification: {}};
const transaction: Transaction = {id: "fixture", kind: "wenze", category: "orders", reference,
  related_reference: null, title: "Bicycle", status: "completed", date: null, amount: null, currency: null};
const buyerOrder: ComponentProps<typeof WenzeOrderDetail>["order"] = {
  reference, store_name: alias, total: "50", currency: "USD",
  timeline: {current: "confirmed", steps: ["confirmed"]}, items: [{name: "Bicycle", quantity: 1, variant: null}],
};
const sellerOrder: SellerOrder = {
  reference, shop_reference: "WNZ_fixture", source: "fixed", shop_name: shop, buyer_name: alias,
  status_label: "Confirmed", total: "50", currency: "USD", fulfillment_method: "pickup", payment_verified: false,
  created_at: "2026-04-01T00:00:00Z", updated_at: "2026-04-01T00:00:00Z", delivery_details: null,
  items: [{name: "Bicycle", variant: "", quantity: 1, unit_price: "50"}], allowed_actions: [], action_revision: "1", bucket: "all",
};
const noop = () => {};
const sellerProps: ComponentProps<typeof WenzeOrdersView> = {
  locale: "en", personalBinding: binding, orders: [], order: null, counts: {all: 1}, bucket: "all", search: "", searched: "",
  busy: false, error: "", action: "", receipt: null, pages: null, updates: null, actionForm: null,
  onFilter: noop, onSearch: noop, onSearchChange: noop, onClear: noop, onOpen: noop, onBack: noop,
  onAction: noop, onCancelAction: noop, onReceipt: noop, onCloseReceipt: noop, onRetry: noop,
};

it.each([{individual_proposal: true}, {conversation_available: true}, {counterparty_profile: null}] as const)(
  "renders neutral identities for individual rows with any supported legacy or current marker (%j)", marker => {
    const tx = renderToStaticMarkup(<TransactionCounterparty binding={binding} locale="en"
      item={{...transaction, ...marker, reference: null, merchant_name: alias}}/>);
    const buyer = renderToStaticMarkup(<WenzeOrderDetail binding={binding} locale="en" order={{...buyerOrder, ...marker}}/>);
    const row = {...sellerOrder, ...marker};
    const sellerList = renderToStaticMarkup(<WenzeOrdersView {...sellerProps} orders={[row]}/>);
    const sellerDetail = renderToStaticMarkup(<WenzeOrdersView {...sellerProps} order={row}/>);
    for (const html of [tx, buyer, sellerList, sellerDetail]) expect(html).not.toContain(alias);
    expect(tx).toContain("Individual seller");
    expect(buyer).toContain("Individual seller");
    expect(sellerList).toContain("shared-profile-identity");
    expect(sellerDetail).toContain("shared-profile-identity");
  },
);

it("still renders existing professional names on all three surfaces", () => {
  const tx = renderToStaticMarkup(<TransactionCounterparty binding={binding} locale="en" item={{...transaction, merchant_name: shop}}/>);
  const buyer = renderToStaticMarkup(<WenzeOrderDetail binding={binding} locale="en" order={{...buyerOrder, store_name: shop}}/>);
  const row = {...sellerOrder, buyer_name: customer};
  expect(tx).toContain(shop);
  expect(buyer).toContain(shop);
  expect(renderToStaticMarkup(<WenzeOrdersView {...sellerProps} orders={[row]}/>)).toContain(customer);
  expect(renderToStaticMarkup(<WenzeOrdersView {...sellerProps} order={row}/>)).toContain(customer);
});

it.each([["2500","2,500 USD"],["0","0 USD"]] as const)("shows a known delivery fee of %s",(fee,expected)=>{
  const html=renderToStaticMarkup(<WenzeOrderDetail binding={binding} locale="en" order={{...buyerOrder,fulfillment_method:"delivery",delivery_fee_status:"known",delivery_fee:fee}}/>);
  expect(html).toContain(`Delivery fee: ${expected}`);
});

it("keeps pending delivery fees explicit",()=>{
  const html=renderToStaticMarkup(<WenzeOrderDetail binding={binding} locale="en" order={{...buyerOrder,fulfillment_method:"delivery",delivery_fee_status:"pending",delivery_fee:null}}/>);
  expect(html).toContain("Delivery fee: Fee to be agreed");
});

it("renders a valid shared name even when the transaction cannot request a scoped avatar", () => {
  const html = renderToStaticMarkup(<TransactionCounterparty binding={binding} locale="en"
    item={{...transaction, reference: null, counterparty_profile: profile, merchant_name: alias}}/>);
  expect(html).toContain(profile.display_name);
  expect(html).not.toContain(alias);
  expect(html).not.toContain("<img");
});
