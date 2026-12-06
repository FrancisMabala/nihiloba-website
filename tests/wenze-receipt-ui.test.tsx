import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
import {WenzeConversationView} from '../app/components/shida/wenze-conversation-view';
import {WenzeOrderUpdates} from '../app/components/shida/wenze-order-updates';

const rendered=vi.hoisted(()=>({initial:null as unknown,state:0}));
vi.mock('react',async original=>({
 ...await original<typeof import('react')>(),
 useState:(initial:unknown)=>[rendered.state++===0?rendered.initial:initial,vi.fn()],
}));
vi.mock('../app/components/shida/shared-public-profile',()=>({SharedProfileIdentity:()=>null}));
vi.mock('../app/components/shida/public-profile-report',()=>({PublicProfileReport:()=>null}));

const orderRef='SH-SO-012345ABCD',at='2026-11-29T12:00:00Z';
const terms=[
 ['en','The seller confirmed receiving cash','Payment receipt','40.00 USD'],
 ['fr','Le vendeur a déclaré avoir reçu le paiement en espèces','Reçu de paiement','40,00 USD'],
 ['ln','Motɛki alobi ete azwaki lifuti na mbongo ya mabɔkɔ','Resi ya lifuti','40,00 USD'],
 ['sw','Muuzaji amethibitisha kupokea malipo taslimu','Risiti ya malipo','40.00 USD'],
] as const;

it.each(terms)('renders the %s receipt event, destination and order update', (locale,event,label,amount)=>{
 const item={reference:'WRC_'+orderRef,type:'order_event',actor_role:'seller',created_at:at,
  event:'payment_confirmed',body:null,amount:{amount:'40.00',currency:'USD'}};
 rendered.initial={thread_ref:'MSG_receipt',order_ref:orderRef,status:'confirmed',kind:'order',timeline:[item],next_cursor:null,read_through:null};
 rendered.state=0;
 const history=renderToStaticMarkup(<WenzeConversationView binding="synthetic" role="buyer" locale={locale} thread="MSG_receipt"/>);
 expect(history).toContain('<strong>'+event+'</strong>');
 expect(history).toContain('<p>'+amount+'</p>');
 expect(history).toContain('<time dateTime="'+at+'">');
 expect(history).toMatch(new RegExp(`href="${locale==='en'?'':'/'+locale}/shida/wenze/transaction/?\\?ref=${orderRef}#payment-receipt">${label}</a>`));
 expect(history).not.toContain('WRC_');
 rendered.initial={unread_count:1,updates:[{event:'fixed_order_payment_receipt',created_at:at}]};
 rendered.state=0;
 const updates=renderToStaticMarkup(<WenzeOrderUpdates locale={locale} identity={orderRef} load={vi.fn()} read={vi.fn()}/>);
 expect(updates).toContain('<li><span>'+label+'</span><time dateTime="'+at+'">');
});
