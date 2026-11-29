import type {WenzeLocale} from './wenze-copy';

type ConversationCopy={
 title:string;question:string;sendQuestion:string;message:string;send:string;retry:string;refresh:string;older:string;more:string;
 loading:string;empty:string;unavailable:string;failed:string;sendFailed:string;readFailed:string;
 whatsappContinue:string;whatsappHelp:string;whatsappLoading:string;whatsappFailed:string;
 cashReceived:string;paymentReceipt:string;
 buyer:string;seller:string;you:string;unread:string;back:string;all:string;waiting:string;handled:string;
 choose:string;details:string;article:string;invalidMessage:string;clearInquiry:string;restoreCheckout:string;checkoutChanged:string;checkOrders:string;checkoutReviewRequired:string;reviewCheckoutAgain:string;
};
export const wenzeConversationCopy:Record<WenzeLocale,ConversationCopy>={
 en:{
  cashReceived:'The seller confirmed receiving cash',paymentReceipt:'Payment receipt',
  title:'Conversation',question:'Ask a question',sendQuestion:'Send question',message:'Message',send:'Send',retry:'Try again',refresh:'Refresh',older:'Load earlier messages',more:'Load more conversations',
  loading:'Loading conversation…',empty:'No messages yet.',unavailable:'This conversation is unavailable.',failed:'Couldn’t load the conversation.',sendFailed:'Couldn’t confirm that the message was sent. Try again.',readFailed:'Couldn’t mark this conversation as read.',
  whatsappContinue:'Continue on WhatsApp',whatsappHelp:'Send the prepared message in WhatsApp to continue this conversation with SHIDA.',whatsappLoading:'Preparing the WhatsApp link…',whatsappFailed:'Couldn’t open WhatsApp. Try again or continue here.',
  buyer:'Buyer',seller:'Seller',you:'You',unread:'Unread',back:'Back to the list',all:'All',waiting:'Waiting',handled:'Handled',choose:'Choose a conversation.',details:'View details',article:'View article',invalidMessage:'Enter a message before sending.',clearInquiry:'Remove inquiry link',restoreCheckout:'Return to the original checkout',checkoutChanged:'The checkout changed. Check your orders before trying a different purchase.',checkOrders:'Check my orders',checkoutReviewRequired:'Review the updated cart before placing your order.',reviewCheckoutAgain:'Review checkout again',
 },
 fr:{
  cashReceived:'Le vendeur a déclaré avoir reçu le paiement en espèces',paymentReceipt:'Reçu de paiement',
  title:'Conversation',question:'Poser une question',sendQuestion:'Envoyer la question',message:'Message',send:'Envoyer',retry:'Réessayer',refresh:'Actualiser',older:'Afficher les messages précédents',more:'Afficher plus de conversations',
  loading:'Chargement de la conversation…',empty:'Aucun message pour le moment.',unavailable:'Cette conversation est indisponible.',failed:'Impossible de charger la conversation.',sendFailed:'L’envoi du message n’a pas pu être confirmé. Réessayez.',readFailed:'Impossible de marquer cette conversation comme lue.',
  whatsappContinue:'Continuer sur WhatsApp',whatsappHelp:'Envoyez le message préparé dans WhatsApp pour reprendre cette conversation avec SHIDA.',whatsappLoading:'Préparation du lien WhatsApp…',whatsappFailed:'Impossible d’ouvrir WhatsApp. Réessayez ou continuez ici.',
  buyer:'Acheteur',seller:'Vendeur',you:'Vous',unread:'Non lu',back:'Retour à la liste',all:'Toutes',waiting:'En attente',handled:'Traitées',choose:'Choisissez une conversation.',details:'Voir les détails',article:'Voir l’article',invalidMessage:'Saisissez un message avant de l’envoyer.',clearInquiry:'Retirer le lien avec la demande',restoreCheckout:'Revenir au récapitulatif initial',checkoutChanged:'La commande a changé. Consultez vos commandes avant d’essayer un autre achat.',checkOrders:'Consulter mes commandes',checkoutReviewRequired:'Vérifiez le panier actualisé avant de passer commande.',reviewCheckoutAgain:'Revoir la commande',
 },
 ln:{
  cashReceived:'Motɛki alobi ete azwaki lifuti na mbongo ya mabɔkɔ',paymentReceipt:'Resi ya lifuti',
  title:'Lisolo',question:'Tuná motuna',sendQuestion:'Tindá motuna',message:'Nsango',send:'Tindá',retry:'Meká lisusu',refresh:'Zwa ya sika',older:'Talá bansango ya kala',more:'Talá masolo mosusu',
  loading:'Tozali kozwa lisolo…',empty:'Nsango ezali naino te.',unavailable:'Lisolo oyo ezali te.',failed:'Tokoki kozwa lisolo te.',sendFailed:'Tokoki kondimisa ete nsango etindami te. Meká lisusu.',readFailed:'Tokoki kotya elembo ete lisolo etángami te.',
  whatsappContinue:'Kobá na WhatsApp',whatsappHelp:'Tindá nsango oyo ebongisami na WhatsApp mpo na kokoba lisolo oyo na SHIDA.',whatsappLoading:'Tozali kobongisa lien ya WhatsApp…',whatsappFailed:'Tokoki kofungola WhatsApp te. Meká lisusu to kobá awa.',
  buyer:'Mosombi',seller:'Motɛki',you:'Yo',unread:'Etángami te',back:'Zongá na liste',all:'Nyonso',waiting:'Ezali kozela',handled:'Esili',choose:'Poná lisolo.',details:'Talá makambo',article:'Talá eloko',invalidMessage:'Komá nsango liboso ya kotinda.',clearInquiry:'Longolá lien ya bosengi',restoreCheckout:'Zongá na bokuse ya liboso',checkoutChanged:'Komande ebongwani. Talá bakomande na yo liboso ya kosomba lisusu.',checkOrders:'Talá bakomande na ngai',checkoutReviewRequired:'Talá kitunga ya sika liboso ya kotinda komande.',reviewCheckoutAgain:'Talá komande lisusu',
 },
 sw:{
  cashReceived:'Muuzaji amethibitisha kupokea malipo taslimu',paymentReceipt:'Risiti ya malipo',
  title:'Mazungumzo',question:'Uliza swali',sendQuestion:'Tuma swali',message:'Ujumbe',send:'Tuma',retry:'Jaribu tena',refresh:'Onyesha upya',older:'Onyesha jumbe za awali',more:'Onyesha mazungumzo mengine',
  loading:'Inapakia mazungumzo…',empty:'Bado hakuna ujumbe.',unavailable:'Mazungumzo haya hayapatikani.',failed:'Imeshindwa kupakia mazungumzo.',sendFailed:'Haikuweza kuthibitishwa kuwa ujumbe umetumwa. Jaribu tena.',readFailed:'Mazungumzo hayakuweza kutiwa alama kuwa yamesomwa.',
  whatsappContinue:'Endelea kwenye WhatsApp',whatsappHelp:'Tuma ujumbe ulioandaliwa kwenye WhatsApp ili kuendelea na mazungumzo haya kupitia SHIDA.',whatsappLoading:'Inaandaa kiungo cha WhatsApp…',whatsappFailed:'Imeshindwa kufungua WhatsApp. Jaribu tena au endelea hapa.',
  buyer:'Mnunuzi',seller:'Muuzaji',you:'Wewe',unread:'Haijasomwa',back:'Rudi kwenye orodha',all:'Yote',waiting:'Yanasubiri',handled:'Yameshughulikiwa',choose:'Chagua mazungumzo.',details:'Tazama maelezo',article:'Tazama bidhaa',invalidMessage:'Andika ujumbe kabla ya kutuma.',clearInquiry:'Ondoa kiungo cha ombi',restoreCheckout:'Rudi kwenye muhtasari wa awali',checkoutChanged:'Agizo limebadilika. Angalia maagizo yako kabla ya kujaribu ununuzi mwingine.',checkOrders:'Angalia maagizo yangu',checkoutReviewRequired:'Kagua kikapu kilichosasishwa kabla ya kutuma agizo.',reviewCheckoutAgain:'Kagua agizo tena',
 },
};
