import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {advertisedPriceCapability} from '../app/lib/wenze-advertised-price';
import {readProtectedWenzeOrder,protectedWenzeOrderHref} from '../app/lib/protected-wenze-order';
import {WenzeCartActions} from '../app/components/shida/wenze-cart-actions';
import {wenzeCartCopy} from '../app/components/shida/wenze-cart-copy';
import type {WenzeStoreSummary} from '../app/types/shida-public';

const store=(selling_mode:WenzeStoreSummary['selling_mode'])=>({selling_mode} as WenzeStoreSummary);
const item={price:'40.00',currency:'USD',price_negotiable:true,store:store('individual')};
it('requires the affirmative individual capability for buying a negotiable item at the listed price',()=>{
 expect(advertisedPriceCapability(item).canBuy).toBe(false);
 expect(advertisedPriceCapability({...item,advertised_price_checkout_available:true}).canBuy).toBe(true);
 expect(advertisedPriceCapability({...item,store:store('shop'),advertised_price_checkout_available:true}).canBuy).toBe(false);
 expect(advertisedPriceCapability({...item,advertised_price_checkout_available:true,currency:'EUR'}).canBuy).toBe(false);
 expect(advertisedPriceCapability({...item,advertised_price_checkout_available:true,price:'unknown'}).canBuy).toBe(false);
});
it('keeps legacy fixed checkout and respects an explicit individual capability denial',()=>{
 const fixed={...item,price_negotiable:false};
 expect(advertisedPriceCapability(fixed).canBuy).toBe(true);
 expect(advertisedPriceCapability({...fixed,advertised_price_checkout_available:false})).toMatchObject({canBuy:false,explicitlyUnavailable:true});
 expect(advertisedPriceCapability({...fixed,store:store('shop'),advertised_price_checkout_available:false}).canBuy).toBe(true);
});
it.each(['fr','en','ln','sw'] as const)('renders listed-price purchase and the legacy negotiation link in %s',locale=>{
 const props={locale,productReference:'WNP_fixture',negotiationUrl:'https://wa.me/123?text=ask'};
 const t=wenzeCartCopy[locale];
 const dual=renderToStaticMarkup(createElement(WenzeCartActions,{...props,allowAdvertisedPrice:true}));
 expect(dual).toContain(t.buyAdvertised);
 expect(dual).toContain(t.negotiate);
 const legacy=renderToStaticMarkup(createElement(WenzeCartActions,props));
 expect(legacy).toContain(t.negotiate);
 expect(legacy).not.toContain(t.add);
});
it('round trips protected buyer and seller links without an authentication token',()=>{
 for(const order of [{role:'customer',reference:'SH-SO-test'},{role:'seller',reference:'SH-SO-test',store:'WNZ_test'},{role:'seller',reference:'SH-SO-test',store:'WNS_old'}] as const){
  const url=new URL(protectedWenzeOrderHref('fr',order),'https://example.test');
  expect(url.pathname).toBe('/fr/shida/space/');
  expect(readProtectedWenzeOrder(url.searchParams)).toEqual(order);
  expect([...url.searchParams.keys()].sort()).toEqual(order.role==='seller'?['order_ref','role','store_ref','view']:['order_ref','role','view']);
 }
});
it.each([
 'role=seller&order_ref=SH-SO-test',
 'role=seller&order_ref=SH-SO-test&store_ref=BUS_wrong',
 'role=seller&order_ref=SH-SO-test&store_ref=WNZ_a&store_ref=WNZ_b',
 'role=customer&order_ref=SH-SO-test&store_ref=WNZ_wrong',
 'role=customer&order_ref=SH-SO-test&order_ref=SH-SO-other',
 'role=customer&order_ref=https://foreign.test',
 'role=other&order_ref=SH-SO-test',
])('fails closed for malformed protected links (%s)',query=>expect(readProtectedWenzeOrder(new URLSearchParams(query))).toBeNull());
it('preserves the ordinary transactions route',()=>expect(readProtectedWenzeOrder(new URLSearchParams('role=seller'))).toBeUndefined());
