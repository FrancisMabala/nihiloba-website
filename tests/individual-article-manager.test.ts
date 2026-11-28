import {describe,expect,it} from 'vitest';
import {articleActivityQuery,articleWorkspaceHref,canOpenArticleOrder,isArticleActivity,isMatchingArticleOrder,readArticleListLocation,readArticleLocation} from '../app/lib/individual-article-manager';
import {displayProposalMoney} from '../app/lib/wenze-individual-proposal';
import {articleManagerCopy} from '../app/lib/individual-article-manager-copy';

const item='WNP_Article';
const order='SH-SO-12345';
const position={section:'orders',offset:20,order:null} as const;
const row={reference:order,source:'fixed',status:'confirmed',status_label:'Confirmée',created_at:'2026-11-20T09:00:00Z',updated_at:null,buyer_public_name:null,fulfillment_method:'pickup',article_quantity:1,article_amount:{amount:'15.00',currency:'USD'},article_amount_basis:'matching_lines',seller_order_total:{amount:'98.00',currency:'USD'}};
const result={section:'orders',product_ref:item,items:[row],total:52,offset:20,limit:20,next_offset:40};

describe('article activity workspaces',()=>{
 it('round-trips the item section, page, detail and listing context using localized internal links',()=>{
  const href=articleWorkspaceHref('fr',{filter:'unpublished',page:4},item,{...position,order});
  const url=new URL(href,'https://example.test');
  expect(url.pathname).toBe('/fr/shida/space/');
  expect(url.searchParams.get('item')).toBe(item);
  expect(readArticleListLocation(url.searchParams)).toEqual({filter:'unpublished',page:4});
  expect(readArticleLocation(url.searchParams)).toEqual({...position,order});
  expect(articleWorkspaceHref('fr',{filter:'unpublished',page:4})).toBe('/fr/shida/space/?view=listings&tab=article&article_status=unpublished&article_page=4');
 });
 it('uses only the approved section query and normalizes invalid navigation input',()=>{
  expect(articleActivityQuery('sw',position)).toBe('section=orders&language=sw&offset=20&limit=20');
  expect(articleActivityQuery('ln',readArticleLocation(new URLSearchParams('article_section=nope&article_offset=99999&article_order=//foreign.test')))).toBe('section=overview&language=ln');
 });
 it('requires the exact article and page and preserves different decimal amounts',()=>{
  expect(isArticleActivity(result,item,position)).toBe(true);
  expect(isArticleActivity(result,'WNP_OTHER',position)).toBe(false);
  expect(isArticleActivity(result,item,{...position,offset:40})).toBe(false);
  expect(isArticleActivity({...result,items:[{...row,article_amount:{amount:15,currency:'USD'}}]},item,position)).toBe(false);
  expect(isArticleActivity({...result,next_offset:999},item,position)).toBe(false);
  if(!isArticleActivity(result,item,position)||result.section!=='orders')throw Error('invalid fixture');
  expect(canOpenArticleOrder(result,order)).toBe(true);
  expect(canOpenArticleOrder(result,'SH-SO-other')).toBe(false);
 });
 it.each([['fr',','],['en','.'],['ln',','],['sw','.']] as const)('formats exact article order amounts in %s', (locale,decimal)=>{
  if(!isArticleActivity(result,item,position)||result.section!=='orders')throw Error('invalid fixture');
  const {article_amount:article,seller_order_total:total}=result.items[0];
  if(!article||!total)throw Error('missing order amounts');
  expect(displayProposalMoney(article,locale)).toBe('15'+decimal+'00 USD');
  expect(displayProposalMoney(total,locale)).toBe('98'+decimal+'00 USD');
  expect(displayProposalMoney({amount:'45.0100000001',currency:'CDF'},locale)).toBe('45'+decimal+'0100000001 CDF');
 });
 it('accepts detail responses only for the exact selected order and Personal store',()=>{
  const store='WNZ_Article';
  const detail={reference:order,shop_reference:store};
  expect(isMatchingArticleOrder(detail,order,store)).toBe(true);
  expect(isMatchingArticleOrder({...detail,reference:'SH-SO-OTHER'},order,store)).toBe(false);
  expect(isMatchingArticleOrder({...detail,shop_reference:'WNZ_OTHER'},order,store)).toBe(false);
  expect(isMatchingArticleOrder(null,order,store)).toBe(false);
  expect(isMatchingArticleOrder(detail,order)).toBe(false);
 });
 it('qualifies price proposals and allows empty authorized pages',()=>{
  const location={section:'inquiries',offset:0,order:null} as const;
  const page={section:'inquiries',product_ref:item,items:[],total:0,offset:0,limit:20,next_offset:null};
  expect(isArticleActivity(page,item,location)).toBe(true);
  expect(isArticleActivity({...page,items:[row]},item,location)).toBe(false);
 });
 it('routes marked negotiations exclusively to the article proposal detail',()=>{
  const location={section:'inquiries',offset:0,order:null} as const;
  const reference='WNR_Article';
  const inquiry={...row,reference,source:'negotiable',inquiry_type:'price_proposal',advertised_amount:null,buyer_proposed_amount:null,seller_counter_amount:null};
  const legacy={...result,section:'inquiries',items:[inquiry],total:1,offset:0,next_offset:null};
  const marked={...legacy,items:[{...inquiry,individual_proposal:true}]};
  if(!isArticleActivity(marked,item,location)||!isArticleActivity(legacy,item,location))throw Error('invalid fixture');
  expect(canOpenArticleOrder(legacy,reference)).toBe(true);
  expect(canOpenArticleOrder(marked,reference)).toBe(false);
  expect(isArticleActivity({...legacy,items:[{...inquiry,reference:order,individual_proposal:true}]},item,location)).toBe(false);
 });
 it.each(['fr','en','ln','sw'] as const)('has complete manager copy in %s',locale=>{
  expect(Object.keys(articleManagerCopy[locale])).toEqual(Object.keys(articleManagerCopy.en));
  expect(Object.values(articleManagerCopy[locale]).every(value=>value.trim())).toBe(true);
 });
});
