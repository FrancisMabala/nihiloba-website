import type {WenzeLocale} from './wenze-copy';

type Copy={
 title:string;makeOffer:string;amount:string;note:string;sendOffer:string;advertised:string;current:string;agreed:string;state:string;
 history:string;older:string;buyer:string;seller:string;system:string;accept:string;decline:string;counter:string;
 loading:string;busy:string;retry:string;unavailable:string;failed:string;invalidAmount:string;invalidDetails:string;stale:string;reviewStale:string;noCash:string;
 review:string;finalize:string;unreserved:string;method:string;fees:string;feePending:string;total:string;noPayment:string;
 viewOrder:string;orderCreated:string;proposed:string;countered:string;accepted:string;declined:string;cancelled:string;expired:string;converted:string;
};
export const proposalCopy:Record<WenzeLocale,Copy>={
 en:{
  title:'Price proposal',makeOffer:'Make an offer',amount:'Proposed amount',note:'Note (optional)',sendOffer:'Send offer',advertised:'Listed price',current:'Current offer',agreed:'Agreed price',state:'Status',
  history:'Offer history',older:'Load earlier events',buyer:'Buyer',seller:'Seller',system:'SHIDA',accept:'Accept offer',decline:'Decline offer',counter:'Send counteroffer',
  loading:'Loading proposal…',busy:'Please wait…',retry:'Try again',unavailable:'This proposal or article is unavailable.',failed:'We couldn’t complete this step. Try again.',invalidDetails:'Check the checkout details and try again.',invalidAmount:'Enter a positive amount with no more than two decimal places.',stale:'The proposal changed. Review the latest details before continuing.',reviewStale:'The checkout review changed. Review the order again.',noCash:'Cash payment is unavailable for this item.',
  review:'Review purchase',finalize:'Place order',unreserved:'The price is agreed. The item is reserved only when the buyer places the order.',method:'Pickup or delivery',fees:'Delivery fee',feePending:'The delivery fee is still to be agreed.',total:'Total',noPayment:'Pay the seller in cash. Placing the order does not make a payment.',
  viewOrder:'View order',orderCreated:'Order placed',proposed:'Offer sent',countered:'Counteroffer sent',accepted:'Offer accepted',declined:'Offer declined',cancelled:'Proposal cancelled',expired:'Proposal expired',converted:'Order placed',
 },
 fr:{
  title:'Proposition de prix',makeOffer:'Faire une offre',amount:'Montant proposé',note:'Message (facultatif)',sendOffer:'Envoyer l’offre',advertised:'Prix affiché',current:'Offre actuelle',agreed:'Prix convenu',state:'Statut',
  history:'Historique des offres',older:'Afficher les événements précédents',buyer:'Acheteur',seller:'Vendeur',system:'SHIDA',accept:'Accepter l’offre',decline:'Refuser l’offre',counter:'Envoyer une contre-proposition',
  loading:'Chargement de la proposition…',busy:'Veuillez patienter…',retry:'Réessayer',unavailable:'Cette proposition ou cet article est indisponible.',failed:'Impossible de terminer cette étape. Réessayez.',invalidDetails:'Vérifiez les informations de la commande et réessayez.',invalidAmount:'Saisissez un montant positif avec deux décimales au maximum.',stale:'La proposition a changé. Vérifiez les dernières informations avant de continuer.',reviewStale:'Le récapitulatif a changé. Vérifiez de nouveau votre commande.',noCash:'Le paiement en espèces est indisponible pour cet article.',
  review:'Vérifier l’achat',finalize:'Passer commande',unreserved:'Le prix est convenu. L’article sera réservé lorsque l’acheteur passera commande.',method:'Retrait ou livraison',fees:'Frais de livraison',feePending:'Les frais de livraison restent à convenir.',total:'Total',noPayment:'Payez le vendeur en espèces. Passer commande ne déclenche aucun paiement.',
  viewOrder:'Voir la commande',orderCreated:'Commande enregistrée',proposed:'Offre envoyée',countered:'Contre-proposition envoyée',accepted:'Offre acceptée',declined:'Offre refusée',cancelled:'Proposition annulée',expired:'Proposition expirée',converted:'Commande enregistrée',
 },
 ln:{
  title:'Ntalo basengi',makeOffer:'Senga ntalo',amount:'Motango osengi',note:'Nsango (soki olingi)',sendOffer:'Tinda ntalo osengi',advertised:'Ntalo oyo emonisami',current:'Ntalo basengi sikoyo',agreed:'Ntalo boyokanaki',state:'Ezalela',
  history:'Masolo ya bantalo',older:'Tala makambo ya liboso',buyer:'Mosombi',seller:'Motɛki',system:'SHIDA',accept:'Ndima ntalo',decline:'Boya ntalo',counter:'Tinda ntalo mosusu',
  loading:'Tozali kozwa ntalo basengi…',busy:'Zela mwa moke…',retry:'Meka lisusu',unavailable:'Ntalo basengi to eloko oyo ezali te.',failed:'Tokoki kosilisa te. Meka lisusu.',invalidDetails:'Talá makambo ya komande mpe meká lisusu.',invalidAmount:'Komá motango oyo eleki zéro mpe ezali na basifre mibale na nsima ya virgule koleka te.',stale:'Ntalo basengi ebongwani. Tala makambo ya sika liboso ya kokoba.',reviewStale:'Bokuse ebongwani. Tala komande lisusu.',noCash:'Kofuta na mbongo ya maboko ezali te mpo na eloko oyo.',
  review:'Tala liboso ya kosomba',finalize:'Tinda komande',unreserved:'Ntalo eyokanami. Eloko ekobombama ntango mosombi akotinda komande.',method:'Kozwa na esika to livraison',fees:'Mbongo ya livraison',feePending:'Bosengeli koyokana naino na mbongo ya livraison.',total:'Nyonso',noPayment:'Futá motɛki na mbongo ya maboko. Kotinda komande ezali kofuta te.',
  viewOrder:'Tala komande',orderCreated:'Komande ebombami',proposed:'Ntalo etindami',countered:'Ntalo mosusu etindami',accepted:'Ntalo endimami',declined:'Ntalo eboyami',cancelled:'Bosengi elongolami',expired:'Ntango ya bosengi esili',converted:'Komande ebombami',
 },
 sw:{
  title:'Pendekezo la bei',makeOffer:'Pendekeza bei',amount:'Kiasi kinachopendekezwa',note:'Ujumbe (si lazima)',sendOffer:'Tuma pendekezo',advertised:'Bei iliyoonyeshwa',current:'Pendekezo la sasa',agreed:'Bei iliyokubaliwa',state:'Hali',
  history:'Historia ya mapendekezo',older:'Onyesha matukio ya awali',buyer:'Mnunuzi',seller:'Muuzaji',system:'SHIDA',accept:'Kubali pendekezo',decline:'Kataa pendekezo',counter:'Tuma pendekezo mbadala',
  loading:'Inapakia pendekezo…',busy:'Tafadhali subiri…',retry:'Jaribu tena',unavailable:'Pendekezo au bidhaa hii haipatikani.',failed:'Hatukuweza kukamilisha hatua hii. Jaribu tena.',invalidDetails:'Kagua taarifa za agizo na ujaribu tena.',invalidAmount:'Weka kiasi kinachozidi sifuri chenye tarakimu mbili za desimali au chache.',stale:'Pendekezo limebadilika. Kagua taarifa za sasa kabla ya kuendelea.',reviewStale:'Muhtasari umebadilika. Kagua agizo tena.',noCash:'Malipo ya taslimu hayapatikani kwa bidhaa hii.',
  review:'Kagua ununuzi',finalize:'Tuma agizo',unreserved:'Bei imekubaliwa. Bidhaa itahifadhiwa mnunuzi atakapotuma agizo.',method:'Kuchukua au kupelekwa',fees:'Ada ya kupeleka',feePending:'Ada ya kupeleka bado kujadiliwa.',total:'Jumla',noPayment:'Mlipe muuzaji kwa taslimu. Kutuma agizo hakufanyi malipo.',
  viewOrder:'Tazama agizo',orderCreated:'Agizo limehifadhiwa',proposed:'Pendekezo limetumwa',countered:'Pendekezo mbadala limetumwa',accepted:'Pendekezo limekubaliwa',declined:'Pendekezo limekataliwa',cancelled:'Pendekezo limeghairiwa',expired:'Muda wa pendekezo umeisha',converted:'Agizo limehifadhiwa',
 },
};
export function proposalFailure(locale:WenzeLocale,code:string){
 const t=proposalCopy[locale];
 switch(code){
  case 'wenze_proposal_stale':case 'wenze_idempotency_conflict':return t.stale;
  case 'wenze_checkout_review_stale':return t.reviewStale;
  case 'wenze_article_unavailable':case 'wenze_unavailable':return t.unavailable;
  case 'wenze_cash_not_available':return t.noCash;
  case 'validation_error':return t.invalidAmount;
  default:return t.failed;
 }
}
