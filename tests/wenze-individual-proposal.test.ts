import {expect,it} from 'vitest';
import {isProposalDetail,isProposalReview,isProposalConversion,proposalDecisions,proposalAmount,readBuyerProposal,type ProposalDetail} from '../app/lib/wenze-individual-proposal';
import {articleWorkspaceHref,readArticleLocation} from '../app/lib/individual-article-manager';

const time='2026-11-28T10:30:00Z',money={amount:'10.50',currency:'USD'} as const;
const detail:ProposalDetail={
 reference:'WNR_fixture',product_ref:'WNP_fixture',store_ref:'WNZ_fixture',variant_ref:null,viewer_role:'seller',thread_ref:'MSG_fixture',
 status:'pending',status_label:'Pending',revision:2,pending_offer_by:'buyer',current_event_ref:'WNE_current',
 advertised_amount:money,current_amount:money,agreed_amount:null,available_fulfillment_methods:['pickup','delivery'],
 allowed_actions:['accept','counter'],order_ref:null,created_at:time,updated_at:time,
 events:[{reference:'WNE_current',revision:2,kind:'proposed',actor:'buyer',source_channel:'web',advertised_amount:money,current_amount:money,agreed_amount:null,note:null,created_at:time}],
 next_before_revision:2,
};
const scope={role:'seller',reference:'WNR_fixture',product:'WNP_fixture',store:'WNZ_fixture'} as const;

it('validates every rendered detail, exact role/scope, live event and exclusive history cursor',()=>{
 expect(isProposalDetail(detail,scope)).toBe(true);
 expect(isProposalDetail({...detail,viewer_role:'buyer'},scope)).toBe(false);
 expect(isProposalDetail({...detail,product_ref:'WNP_other'},scope)).toBe(false);
 expect(isProposalDetail({...detail,store_ref:'WNZ_other'},scope)).toBe(false);
 expect(isProposalDetail({...detail,events:[]},scope)).toBe(false);
 expect(isProposalDetail({...detail,current_event_ref:'WNE_other'},scope)).toBe(false);
 expect(isProposalDetail({...detail,events:[{...detail.events[0],revision:1}],next_before_revision:null},scope,2)).toBe(true);
 expect(isProposalDetail(detail,scope,2)).toBe(false);
});

it('offers only authorized counterparty decisions and accepts positive decimal text',()=>{
 expect(proposalDecisions(detail)).toEqual(['accept','counter']);
 expect(proposalDecisions({...detail,pending_offer_by:'seller'})).toEqual([]);
 expect(proposalDecisions({...detail,status:'accepted_unreserved'})).toEqual([]);
 expect(proposalAmount(' 10,50 ')).toBe('10.50');
 for(const amount of ['0','0.00','1e2','5.555','-2','10/50','1234567890123'])expect(proposalAmount(amount)).toBeNull();
});

it('requires exact review scope and lets pending delivery keep fees and total open',()=>{
 const accepted={...detail,viewer_role:'buyer' as const,status:'accepted_unreserved' as const,agreed_amount:money};
 const review={review_ref:'WOR_fixture',proposal_reference:detail.reference,proposal_revision:2,fulfillment_method:'delivery',payment_method:'cash',
  item_amount:{...money,amount:'010.5'},delivery_fee_status:'pending',delivery_fee:null,total:null};
 expect(isProposalReview(review,accepted,'delivery')).toBe(true);
 expect(isProposalReview({...review,total:money},accepted,'delivery')).toBe(false);
 expect(isProposalReview({...review,item_amount:{...money,amount:'10.05'}},accepted,'delivery')).toBe(false);
 expect(isProposalReview({...review,proposal_revision:1},accepted,'delivery')).toBe(false);
 expect(isProposalReview(review,accepted,'pickup')).toBe(false);
 const conversion={created:true,proposal_reference:accepted.reference,thread_ref:accepted.thread_ref,order_ref:'SH-SO-FIXTURE',master_reference:'SH-ORD-FIXTURE',status:'confirmed'};
 expect(isProposalConversion(conversion,accepted)).toBe(true);
 expect(isProposalConversion({...conversion,order_ref:'WNR_fixture'},accepted)).toBe(false);
 expect(isProposalConversion({...conversion,thread_ref:'MSG_other'},accepted)).toBe(false);
});

it('keeps public deep links scoped and rejects ambiguity before the detail request',()=>{
 const parsed=readArticleLocation(new URLSearchParams('article_section=inquiries&article_offset=20&article_proposal=WNR_fixture'));
 expect(parsed).toEqual({section:'inquiries',offset:20,order:null,proposal:'WNR_fixture'});
 expect(articleWorkspaceHref('fr',{filter:'all',page:0},scope.product,parsed)).toBe('/fr/shida/space/?view=listings&tab=article&item=WNP_fixture&article_section=inquiries&article_offset=20&article_proposal=WNR_fixture');
 expect(readArticleLocation(new URLSearchParams('article_proposal=WNR_fixture&article_order=WNR_fixture')).proposal).toBeNull();
 expect(readBuyerProposal(new URLSearchParams('role=customer&proposal_ref=WNR_fixture'))).toBe('WNR_fixture');
 expect(readBuyerProposal(new URLSearchParams('role=customer&proposal_ref=WNR_fixture&store_ref=WNZ_fixture'))).toBeNull();
 expect(readBuyerProposal(new URLSearchParams('role=seller&proposal_ref=WNR_fixture'))).toBeNull();
});

it('rejects contradictory accepted or converted responses within the exact scope',()=>{
 const accepted:ProposalDetail={...detail,status:'accepted_unreserved',pending_offer_by:null,agreed_amount:money,
  events:[{...detail.events[0],kind:'accepted',actor:'seller',agreed_amount:money}]};
 expect(isProposalDetail(accepted,scope)).toBe(true);
 expect(isProposalDetail({...accepted,order_ref:'SH-SO-OTHER'},scope)).toBe(false);
 expect(isProposalDetail({...accepted,agreed_amount:null},scope)).toBe(false);
 expect(isProposalDetail({...accepted,events:detail.events},scope)).toBe(false);
 expect(isProposalDetail({...accepted,events:[{...accepted.events[0],agreed_amount:null}]},scope)).toBe(false);
 const converted:ProposalDetail={...accepted,status:'converted',order_ref:'SH-SO-FIXTURE',events:[{...accepted.events[0],kind:'converted',actor:'buyer'}]};
 expect(isProposalDetail(converted,scope)).toBe(true);
 expect(isProposalDetail({...converted,order_ref:null},scope)).toBe(false);
 expect(isProposalDetail({...converted,events:accepted.events},scope)).toBe(false);
});

it('checks known pickup and delivery totals with exact decimal addition',()=>{
 const agreed={...money,amount:'999999999999.99'};
 const accepted={...detail,status:'accepted_unreserved' as const,agreed_amount:agreed};
 const pickup={review_ref:'WOR_fixture',proposal_reference:detail.reference,proposal_revision:2,fulfillment_method:'pickup',payment_method:'cash',
  item_amount:agreed,delivery_fee_status:'known',delivery_fee:{...money,amount:'0.000'},total:agreed};
 const delivery={...pickup,fulfillment_method:'delivery',delivery_fee:{...money,amount:'0.02'},total:{...money,amount:'1000000000000.01'}};
 expect(isProposalReview(pickup,accepted,'pickup')).toBe(true);
 expect(isProposalReview({...delivery,fulfillment_method:'pickup'},accepted,'pickup')).toBe(false);
 expect(isProposalReview({...pickup,total:{...money,amount:'1000000000000.00'}},accepted,'pickup')).toBe(false);
 expect(isProposalReview(delivery,accepted,'delivery')).toBe(true);
 expect(isProposalReview({...delivery,total:{...money,amount:'1000000000000.02'}},accepted,'delivery')).toBe(false);
 expect(isProposalReview({...pickup,delivery_fee_status:'pending',delivery_fee:null,total:null},accepted,'pickup')).toBe(false);
});

it('rejects a same-thread buyer proposal that contradicts the authorized article or store',()=>{
 const buyer={...detail,viewer_role:'buyer' as const};
 const target={...scope,role:'buyer' as const,thread:buyer.thread_ref};
 expect(isProposalDetail(buyer,target)).toBe(true);
 expect(isProposalDetail({...buyer,product_ref:'WNP_wrong'},target)).toBe(false);
 expect(isProposalDetail({...buyer,store_ref:'WNZ_wrong'},target)).toBe(false);
 expect(isProposalDetail({...buyer,thread_ref:'MSG_wrong'},target)).toBe(false);
});
