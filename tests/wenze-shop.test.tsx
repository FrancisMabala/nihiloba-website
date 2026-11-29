import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe,it,expect} from 'vitest';
import {WenzeShopTrust} from '../app/components/shida/wenze-shop-trust';
import {shopState,canChangeShopVisibility,shopText,shopUsage} from '../app/lib/wenze-shop-copy';
import {safeWenzeBusinessContact} from '../app/lib/safe-public-url';
import {BoutiqueCompletionNotice,boutiquePresentationCopy,boutiquePublicationCopy} from '../app/components/shida/wenze-boutique-wizard';

it.each(['en','fr','ln','sw'] as const)('keeps optional public hours and returns outside publication requirements in %s',locale=>{
 const t=boutiquePublicationCopy[locale];
 const html=renderToStaticMarkup(<BoutiqueCompletionNotice locale={locale} privateDraft onPublish={()=>{}} checklist={{
   required_for_publication:true,missing_required:[],missing_recommended:['opening_hours','return_exchange_terms'],
 }}/>);
 expect(html).toContain(t.openingHelp);
 expect(html).toContain(t.returnTerms);
 expect(html).toContain(`>${t.publish}</button>`);
 expect(html).not.toContain(t.required);
});
it.each(['en','fr','ln','sw'] as const)('shows only outstanding boutique presentation fields in %s',locale=>{
 const t=boutiquePresentationCopy[locale];
 const html=renderToStaticMarkup(<BoutiqueCompletionNotice locale={locale} missing={['photoMissing','descriptionMissing']}/>);
 expect(html).toContain(t.title);
 expect(html).toContain(t.photoMissing);
 expect(html).toContain(t.descriptionMissing);
 expect(html).not.toContain(t.pickupMissing);
 expect(renderToStaticMarkup(<BoutiqueCompletionNotice locale={locale} missing={[]}/>)).toBe('');
});

it.each(['en','fr','ln','sw'] as const)('distinguishes required publication fields from the optional cover in %s',locale=>{
 const p=boutiquePublicationCopy[locale];
 const t=boutiquePresentationCopy[locale];
 const checklist={required_for_publication:true,missing_required:['description','payment_methods'],missing_recommended:['cover_image']};
 const incomplete=renderToStaticMarkup(<BoutiqueCompletionNotice locale={locale} privateDraft checklist={checklist} onPublish={()=>{}}/>);
 expect(incomplete).toContain(p.required);
 expect(incomplete).toContain(p.paymentMissing);
 expect(incomplete).toContain(t.recommended);
 expect(incomplete).toContain(p.cover);
 expect(incomplete).not.toContain(`>${p.publish}</button>`);
 const ready=renderToStaticMarkup(<BoutiqueCompletionNotice locale={locale} privateDraft checklist={{...checklist,missing_required:[]}} onPublish={()=>{}}/>);
 expect(ready).toContain(`>${p.publish}</button>`);
 expect(ready).not.toContain(p.required);
 const legacy=renderToStaticMarkup(<BoutiqueCompletionNotice locale={locale} checklist={{...checklist,required_for_publication:false}}/>);
 expect(legacy).toContain(p.paymentMissing);
 expect(legacy).not.toContain(p.required);
 expect(legacy).not.toContain(`>${p.publish}</button>`);
});
describe('customer contact',()=>{
 it('allows an explicit shop number and opaque reference only',()=>{
   const url='https://wa.me/243799991031';
   expect(safeWenzeBusinessContact(url+'?text=ORD_123')).toBe(url+'?text=ORD_123');
   for(const invalid of [null, url+'?text=customer%20address',url+'?other=x','https://example.com/243799991031','https://wa.me/username'])expect(safeWenzeBusinessContact(invalid)).toBeNull();
 });
});
describe('shop trust and visibility',()=>{
 it('keeps voluntary visibility separate from suspension',()=>{
  expect(shopState('active','false')).toBe('hidden');expect(shopState('inactive','false')).toBe('archived');expect(shopState('suspended','true')).toBe('suspended');
  expect(canChangeShopVisibility('suspended')).toBe(false);expect(canChangeShopVisibility('new_unknown_status')).toBe(false);
 });
 it('does not invent a violation from a policy reminder',()=>{
  const html=renderToStaticMarkup(<WenzeShopTrust status="active" locale="en"/>);
  expect(html).toContain('Seller commitment');expect(html).toContain('not a violation notice');expect(html).not.toContain('Shop suspended');
 });
 it('labels real suspension without inventing complaints or an expiry',()=>{
  const html=renderToStaticMarkup(<WenzeShopTrust status="suspended" locale="en"/>);
  expect(html).toContain('Shop suspended');expect(html).not.toContain('30 days');expect(html).not.toContain('3 violations');
 });
 it('provides all four languages',()=>{for(const l of ['en','fr','ln','sw'] as const)for(const k of ['trust','commitment','policyHelp','suspended','restriction','visibility'])expect(shopText(l,k)).not.toBe('—');});
});

 describe('shop usage',()=>{it('keeps tiny usage accurate and clamps invalid bounds',()=>{expect(shopUsage(1,1000)).toBe(0.1);expect(shopUsage(0,1000)).toBe(0);expect(shopUsage(1100,1000)).toBe(100);expect(shopUsage(-1,1000)).toBe(0);expect(shopUsage(1,0)).toBeNull();expect(shopUsage(Number.NaN,1000)).toBeNull();});});
