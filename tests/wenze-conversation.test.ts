import {expect,it,vi} from 'vitest';
import {conversationBody,conversationRouteAllowed,conversationWhatsAppUrl,isConversationDetail,isConversationPage,isConversationSend,isReceiptConversation,inquiryContextHash,matchingInquiryContext,readInquiryContextHash,sameInquiryCheckoutScope} from '../app/lib/wenze-conversation';
import {wenzeConversationCopy} from '../app/lib/wenze-conversation-copy';
import {readArticleLocation,articleWorkspaceHref} from '../app/lib/individual-article-manager';
import {readPersonalConversation} from '../app/components/shida/personal-wenze-conversation';
import {displayProposalMoney} from '../app/lib/wenze-individual-proposal';
import {requestConversationWhatsApp} from '../app/services/shida/wenze-conversation-client';
import {mentionsExternalConversation} from '../app/components/shida/wenze-conversation-safety';

it('warns about explicit external messaging without flagging ordinary collection details',()=>{
 expect(mentionsExternalConversation('Please continue at https://wa.me/243810000000')).toBe(true);
 expect(mentionsExternalConversation('Let us talk outside SHIDA')).toBe(true);
 expect(mentionsExternalConversation('Continuons hors de SHIDA')).toBe(true);
 expect(mentionsExternalConversation('Meet at 10:00 near the market, call when you arrive')).toBe(false);
 expect(mentionsExternalConversation('The package weighs 10 kg and costs 40 USD')).toBe(false);
});

const time='2026-11-28T10:30:00Z',later='2026-11-28T10:32:00Z';
const summary={
 thread_ref:'MSG_fixture',role:'seller',kind:'negotiation',product_ref:'WNP_item',product_title:'Item',store_ref:'WNZ_store',
 inquiry_ref:'WNI_fixture',proposal_ref:'WNR_fixture',order_ref:null,status:'pending',can_send:true,last_activity_at:later,preview:'Question',unread_count:1,current_amount:{amount:'40.00',currency:'USD'},
};
const message={reference:'WMS_one',type:'message',actor_role:'buyer',created_at:time,body:'Question',event:null,amount:null};
const offer={reference:'WOF_one',type:'proposal_event',actor_role:'buyer',created_at:later,body:null,event:'proposed',amount:{amount:'40.00',currency:'USD'}};
const detail={...summary,timeline:[message,offer],next_cursor:'opaque.page',read_through:'WMS_one'};
const scope={role:'seller',product:'WNP_item',store:'WNZ_store',thread:'MSG_fixture',source:{kind:'proposal',reference:'WNR_fixture'}} as const;

it('keeps legacy history separate from validated receipt history',()=>{
 const order_ref='SH-SO-012345ABCD';
 const order={...detail,kind:'order',order_ref, status:'confirmed'};
 const registered={reference:order_ref,type:'order_event',actor_role:'system',created_at:later,body:null,event:'registered',amount:null};
 const receipt={...registered,reference:'WRC_'+order_ref,actor_role:'seller',event:'payment_confirmed',amount:{amount:'40.00',currency:'CDF'}};
 const page={...order,timeline:[message,registered,receipt]};
 expect(isConversationDetail({...order,timeline:[message,registered]},scope)).toBe(true);
 expect(isConversationDetail(page,scope)).toBe(false);
 expect(isConversationDetail(page,scope,true)).toBe(true);
 expect(isConversationDetail({...detail,order_ref},scope)).toBe(false);
 expect(isReceiptConversation({kind:'negotiation',order_ref})).toBe(false);
 expect(isReceiptConversation({kind:'order',order_ref:'SH-SO-legacy'})).toBe(false);
 expect(isConversationDetail({...page,next_cursor:'unsafe/cursor'},scope,true)).toBe(false);
 for(const patch of [
  {reference:'WRC_SH-SO-FFFFFFFFFF'}, {actor_role:'buyer'}, {actor_role:'system'}, {body:'Payment'},
  {amount:null}, {amount:{amount:'-40.00',currency:'CDF'}}, {amount:{amount:'40.000',currency:'CDF'}},
  {amount:{amount:'40.00',currency:'EUR'}}, {amount:{amount:'40.00',currency:'USD',account:'private'}}, {actor_ref:'private'},
 ]){
  expect(isConversationDetail({...page,timeline:[message,{...receipt,...patch}]},scope,true)).toBe(false);
 }
 expect(isConversationDetail({...page,timeline:[receipt],read_through:null},scope,true)).toBe(true);
 expect(isConversationDetail({...page,timeline:[receipt],read_through:receipt.reference},scope,true)).toBe(false);
});

it('accepts only the canonical, unexpired opaque WhatsApp handoff response',()=>{
 const url='https://wa.me/15550102030?text=SHIDA%20WENZE%20WCH_'+'a'.repeat(32);
 const now=Date.parse(time),value={whatsapp_url:url,expires_at:later};
 expect(conversationWhatsAppUrl(value,now)).toBe(url);
 for(const unsafe of [url.replace('https:','http:'),url.replace('wa.me','wa.me.'),
  url.replace('wa.me','wa.me:443'),url.replace('wa.me','wa.me@outside.test'),
  url.replace('wa.me','outside.test/wa.me'),url+'#fragment',url+'&text=other',
  url+'&product_ref=WNP_item',url.replace('/15550102030','/15550102030/extra'),url+'a',
  url.replace('WCH_','MSG_')]){
  expect(conversationWhatsAppUrl({...value,whatsapp_url:unsafe},now)).toBeNull();
 }
 expect(conversationWhatsAppUrl({...value,actor_ref:'USR_other'},now)).toBeNull();
 expect(conversationWhatsAppUrl(value,Date.parse(later))).toBeNull();
 expect(conversationWhatsAppUrl({...value,expires_at:'2026-02-30T00:00:00Z'},Date.parse('2026-03-01T23:59:00Z'))).toBeNull();
 expect(conversationWhatsAppUrl({...value,expires_at:'2026-11-28T24:00:00Z'},Date.parse('2026-11-28T23:59:00Z'))).toBeNull();
 expect(conversationWhatsAppUrl({...value,expires_at:'2026-11-28T10:45:30.000000+00:00'},now)).toBe(url);
 expect(conversationWhatsAppUrl({...value,expires_at:'2026-11-28T10:45:30.001Z'},now)).toBeNull();
 expect(conversationWhatsAppUrl({...value,expires_at:'2028-11-28T10:30:00Z'},now)).toBeNull();
 expect(isConversationDetail({...detail,can_handoff:true},scope)).toBe(true);
 expect(isConversationDetail({...detail,can_handoff:'true'},scope)).toBe(false);
});

it.each(['en','fr','ln','sw'] as const)('provides localized handoff action, guidance and status in %s',locale=>{
 const {whatsappContinue,whatsappHelp,whatsappLoading,whatsappFailed}=wenzeConversationCopy[locale];
 for(const copy of [whatsappContinue,whatsappHelp,whatsappLoading,whatsappFailed])expect(copy).toContain('WhatsApp');
 if(locale!=='en')expect(whatsappHelp).not.toBe(wenzeConversationCopy.en.whatsappHelp);
});

it('retries the exact bodyless browser request and rejects a redirect instead of opening it',async()=>{
 const url='https://wa.me/15550102030?text=SHIDA+WENZE+WCH_'+'a'.repeat(32);
 const fetcher=vi.fn<typeof fetch>();
 fetcher.mockResolvedValueOnce(Response.redirect(url,307));
 fetcher.mockResolvedValueOnce(Response.json({whatsapp_url:url,expires_at:new Date(Date.now()+60000).toISOString()}));
 vi.stubGlobal('fetch',fetcher);
 try{
  const signal=new AbortController().signal;
  await expect(requestConversationWhatsApp('synthetic_binding','MSG_fixture',signal)).rejects.toMatchObject({status:307});
  await expect(requestConversationWhatsApp('synthetic_binding','MSG_fixture',signal)).resolves.toBe(url);
  await expect(requestConversationWhatsApp('synthetic_binding','MSG_fixture/../MSG_other',signal)).rejects.toMatchObject({status:404});
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(fetcher).toHaveBeenNthCalledWith(2,'/api/shida/personal/wenze-conversations/MSG_fixture/whatsapp/',{
   method:'POST',redirect:'error',cache:'no-store',credentials:'same-origin',signal,
   headers:{Accept:'application/json','X-Shida-Session':'synthetic_binding'},
  });
 }finally{vi.unstubAllGlobals();}
});

it('requires exact participant, product, store and commercial context in a chronological timeline',()=>{
 expect(isConversationDetail(detail,scope)).toBe(true);
 expect(isConversationDetail({...detail,role:'buyer'},scope)).toBe(false);
 expect(isConversationDetail({...detail,product_ref:'WNP_other'},scope)).toBe(false);
 expect(isConversationDetail({...detail,proposal_ref:'WNR_other'},scope)).toBe(false);
 expect(isConversationDetail({...detail,order_ref:'SH-SO-other'},scope)).toBe(false);
 expect(isConversationDetail({...detail,timeline:[offer,message]},scope)).toBe(false);
 expect(isConversationDetail({...detail,timeline:[message,message]},scope)).toBe(false);
});
it('requires the server read cursor to belong to an ordinary displayed message',()=>{
 expect(isConversationDetail({...detail,read_through:'WOF_one'},scope)).toBe(false);
 expect(isConversationDetail({...detail,read_through:'WMS_other'},scope)).toBe(false);
 expect(isConversationDetail({...detail,timeline:[offer],read_through:null},scope)).toBe(true);
 const tied={...message,reference:'WMS_second'};
 expect(isConversationDetail({...detail,timeline:[message,tied,offer]},scope)).toBe(true);
 expect(isConversationDetail({...detail,timeline:[message,{...tied,created_at:'2026-11-28T10:30:00.000001Z'},offer]},scope)).toBe(false);
});
it('preserves order correlation to the same thread and rejects a wrong listing section',()=>{
 const converted={...detail,kind:'order',status:'confirmed',order_ref:'SH-SO-order'};
 expect(isConversationDetail(converted,scope)).toBe(true);
 expect(isConversationPage({items:[converted],next_cursor:null},scope,'orders')).toBe(true);
 expect(isConversationPage({items:[{...converted,store_ref:'WNZ_wrong'}],next_cursor:null},scope,'orders')).toBe(false);
 expect(isConversationPage({items:[converted],next_cursor:null},scope,'inquiries')).toBe(false);
});
it('keeps normalized append-only text and validates exact sender response',()=>{
 expect(conversationBody(' first\nsecond ')).toBe('first\nsecond');
 expect(conversationBody(' ')).toBeNull();
 expect(conversationBody('a'.repeat(1001))).toBeNull();
 const response={created:false,message:{...message,body:'[contact removed]'},unread_count:0,thread_ref:'MSG_fixture',idempotency_key:'send_fixture_key'};
 const accept=(value:unknown,role:'buyer'|'seller'='buyer')=>isConversationSend(value,role,'MSG_fixture','send_fixture_key');
 expect(accept(response)).toBe(true);
 expect(accept({...response,created:true})).toBe(true);
 expect(accept(response,'seller')).toBe(false);
 expect(accept({...response,message:offer})).toBe(false);
 expect(accept({...response,thread_ref:'MSG_other'})).toBe(false);
 expect(accept({...response,idempotency_key:'other_fixture_key'})).toBe(false);
});
it('preserves article offset/filter in exact selected-thread navigation and denies conflicting refs',()=>{
 const position=readArticleLocation(new URLSearchParams('article_section=inquiries&article_offset=20&article_bucket=pending&article_thread=MSG_fixture&article_proposal=WNR_fixture'));
 expect(position).toEqual({section:'inquiries',offset:20,bucket:'pending',thread:'MSG_fixture',order:null,proposal:'WNR_fixture'});
 expect(articleWorkspaceHref('fr',{filter:'all',page:0},'WNP_item',position)).toContain('article_offset=20&article_bucket=pending&article_thread=MSG_fixture');
 expect(readArticleLocation(new URLSearchParams('article_section=inquiries&article_thread=MSG_fixture&article_chat_order=SH-SO-fixture')).thread).toBeNull();
 expect(readPersonalConversation(new URLSearchParams('role=customer&thread_ref=MSG_fixture&proposal_ref=WNR_fixture'))).toMatchObject({role:'buyer',source:{kind:'proposal',reference:'WNR_fixture'}});
 expect(readPersonalConversation(new URLSearchParams('role=customer&thread_ref=MSG_fixture&order_ref=SH-SO-fixture&proposal_ref=WNR_fixture'))).toBeNull();
 expect(readPersonalConversation(new URLSearchParams('role=customer&conversation_order=SH-SO-fixture&store_ref=WNZ_store'))).toBeNull();
});
it('accepts only bounded gateway routes and verifies the checkout context hash format',()=>{
 const valid=(path:string,verb:string,query:string)=>conversationRouteAllowed(path,verb,new URLSearchParams(query));
 expect(valid('','GET','role=seller&section=orders&bucket=pending&limit=20')).toBe(true);
 expect(valid('resolve','GET','source=proposal&reference=WNR_fixture')).toBe(true);
 expect(valid('resolve','GET','source=proposal&reference=SH-SO-fixture')).toBe(false);
 expect(valid('MSG_item','GET','product_ref=WNP_item&before=opaque.cursor')).toBe(true);
 expect(valid('MSG_item','GET','role=seller')).toBe(false);
 expect(valid('MSG_item/read','POST','language=ln')).toBe(true);
 expect(valid('MSG_item/read','GET','language=ln')).toBe(false);
 expect(valid('MSG_item/messages','POST','language=ln&language=fr')).toBe(false);
 expect(readInquiryContextHash(inquiryContextHash('MSG_item','WNP_item'))).toEqual({thread:'MSG_item',product:'WNP_item'});
 expect(readInquiryContextHash('#inquiry_thread=MSG_item&inquiry_thread=MSG_other&inquiry_product=WNP_item')).toBeNull();
 expect(displayProposalMoney({amount:'43.00',currency:'USD'},'fr')).toBe('43,00 USD');
 expect(displayProposalMoney({amount:'43.001',currency:'USD'},'en')).toBe('43.001 USD');
});

it('freezes absence or presence of inquiry and the exact reviewed checkout scope',()=>{
 const bare={binding:'actor',cart:'cart',version:8,product:'WNP_item',store:'WNZ_store'};
 const hash=inquiryContextHash('MSG_item','WNP_item'),other=inquiryContextHash('MSG_other','WNP_item');
 const linked={...bare,thread:'MSG_item'};
 expect(readInquiryContextHash('#photos')).toBeUndefined();
 expect(readInquiryContextHash('#inquiry_thread=MSG_item')).toBeNull();
 expect(matchingInquiryContext('#inquiry_thread=MSG_item','WNP_item')).toBe(false);
 expect(matchingInquiryContext(hash,'WNP_wrong')).toBe(false);
 expect(sameInquiryCheckoutScope(bare,bare,'')).toBe(true);
 expect(sameInquiryCheckoutScope(bare,bare,hash)).toBe(false);
 expect(sameInquiryCheckoutScope(linked,bare,hash)).toBe(true);
 expect(sameInquiryCheckoutScope(linked,bare,other)).toBe(false);
 expect(sameInquiryCheckoutScope(linked,bare,'')).toBe(false);
 expect(sameInquiryCheckoutScope(linked,{...bare,version:9},hash)).toBe(false);
 expect(sameInquiryCheckoutScope(linked,{...bare,store:'WNZ_other'},hash)).toBe(false);
 expect(sameInquiryCheckoutScope(linked,{...bare,binding:'other_actor'},hash)).toBe(false);
});
