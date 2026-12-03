import {describe,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {MedaConversationHistory} from '../app/components/shida/meda-marketplace';
import type {MedaEnquiry,MedaProposal} from '../app/components/shida/meda-participation';
import {MedaNegotiation,MedaProposalReview} from '../app/components/shida/meda-transport-proposal';
import {medaNegotiationCopy} from '../app/lib/meda-negotiation-copy';

const proposal:Extract<MedaProposal,{protocol:2}> = {
  reference:'MPR_X',protocol:2,version:2,status:'accepted',can_decide:false,can_revise:false,
  actions:['counter'],
  values:{objects:{contents:'Books',photos:[],weight_kg:'3',packages:1,dimensions_cm:''},
    price:'40.00',currency:'EUR',free_transport:false,collection:'Public pickup',
    destination:'Public handover',conditions:'Inspect before handover'},
  pricing:{basis:'kg',quantity:'3',unit_amount:'13.00',currency:'EUR',subtotal:'39.00',
    fees:[{kind:'packaging',amount:'1.00'}],total:'40.00'},
  route:{category:'luggage',origin_city:'Paris',destination_city:'Kinshasa'},
};

const conversation = {
  reference:'MEQ_X',status:'open',revision:4,role:'owner',can_reply:true,unread:0,
  proposal,listing:{category:'luggage'},agreement:{version:0,protocol:2,confirmation_available:false},
} as MedaEnquiry;

describe('Meda structured negotiation', () => {
  it.each(['en','fr','ln','sw'] as const)('shows server prices and the confirmation hold in %s', locale => {
    const html = renderToStaticMarkup(<MedaNegotiation locale={locale} conversation={conversation} call={vi.fn()}/>);
    expect(html).toContain(medaNegotiationCopy[locale].hold);
    expect(html).toContain(medaNegotiationCopy[locale].packaging);
    expect(html).toMatch(/39[,.]00/);
    expect(html).toMatch(/40[,.]00/);
    expect(html).toContain(medaNegotiationCopy[locale].counter);
    expect(html).not.toContain(medaNegotiationCopy[locale].withdraw);
  });

  it('keeps event statuses while showing the current state on version cards', () => {
    const data = {...conversation,messages:[
      {reference:'MEM_1',body:'',mine:true,created_at:'2026-12-03T18:00:00Z',
        event:{kind:'negotiation_offer',version:1,status:'proposed' as const,values:proposal.values,
          pricing:proposal.pricing,route:proposal.route}},
      {reference:'MEM_2',body:'Second offer',mine:false,created_at:'2026-12-03T18:01:00Z',
        event:{kind:'negotiation_counter',version:2,replaces_version:1,status:'proposed' as const,
          values:proposal.values,pricing:proposal.pricing,route:proposal.route}},
    ]};
    const history = renderToStaticMarkup(<MedaConversationHistory conversation={data} locale="en" busy={false} onOlder={vi.fn()}/>);
    expect(history).toContain('Superseded');
    expect(history).toContain('Proposal accepted');
    expect(history).toContain('Version 1 · Awaiting a decision');
    expect(history).toContain('Version 2 · Awaiting a decision');
    expect(history).toContain('Second offer');
    expect(renderToStaticMarkup(<MedaProposalReview conversation={conversation} locale="en" call={vi.fn()} binding="test"/>)).toBe('');
  });

  it('offers structured negotiation on a fresh shipment while agreement is held', () => {
    const data:MedaEnquiry = {...conversation,thread_kind:'shipment_request',proposal:null};
    const html = renderToStaticMarkup(<MedaNegotiation conversation={data} locale="en" call={vi.fn()}/>);
    expect(html).toContain('Propose transport');
    expect(html).toContain(medaNegotiationCopy.en.hold);
  });

  it('shows the selected carton and localizes the arrival date range', () => {
    const data:MedaEnquiry = {...conversation,proposal:{...proposal,route:{
      ...proposal.route,category:'container',arrival_from:'2027-01-20',arrival_to:'2027-02-10',
      carton:{name:'Large carton',length_cm:'60',width_cm:'40',height_cm:'30',max_weight_kg:'15'},
    }}};
    const html = renderToStaticMarkup(<MedaNegotiation conversation={data} locale="en" call={vi.fn()}/>);
    expect(html).toContain('Large carton · 60 × 40 × 30 cm · ≤ 15 kg');
    expect(html).toContain('1/20/2027 – 2/10/2027');
  });
  it('does not claim that a completed transport has no reserved space',()=>{
    const data:MedaEnquiry={...conversation,agreement:{...conversation.agreement!,mutual:true,confirmed:true},
      transaction:{reference:'MDT_test',status:'completed',role:'provider',agreement_version:2,actions:[],
        capacity:{unit:'kg',mode:'measured',offered:'5',originally_offered:'5',allocated:'3',reserved:'3',remaining:'2'}}};
    const html=renderToStaticMarkup(<MedaNegotiation conversation={data} locale="en" call={vi.fn()}/>);
    expect(html).not.toContain(medaNegotiationCopy.en.hold);
  });
});
