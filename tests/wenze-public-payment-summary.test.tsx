import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it} from "vitest";
import {WenzePaymentSummary} from "../app/components/shida/wenze-public-payment-summary";
import type {WenzeFulfillment} from "../app/types/shida-public";

const fulfillment=(accepted_payment_methods:WenzeFulfillment["accepted_payment_methods"]):WenzeFulfillment=>({methods:[],delivery:null,accepted_payment_methods});

describe("public Wenze payment explanation",()=>{
  it("shows the cash handover method for the supported checkout flow",()=>{
    const html=renderToStaticMarkup(<WenzePaymentSummary locale="fr" fulfillment={fulfillment([])} cashFlow/>);
    expect(html).toContain("Moyens de paiement");
    expect(html).toContain("Paiement en espèces lors de la remise de l’article");
    expect(html).not.toContain("Mobile Money");
  });
  it("labels seller accepted methods as direct payment outside SHIDA",()=>{
    const html=renderToStaticMarkup(<WenzePaymentSummary locale="en" fulfillment={fulfillment(["cash","mobile_money"])} cashFlow/>);
    expect(html).toContain("Mobile Money");
    expect(html).toContain("paid directly outside SHIDA");
    expect(html).toContain("Cash · Cash at handover");
  });
  it("does not imply a method when none is available",()=>{
    expect(renderToStaticMarkup(<WenzePaymentSummary locale="sw" fulfillment={fulfillment([])} cashFlow={false}/>)).toBe("");
  });
});
