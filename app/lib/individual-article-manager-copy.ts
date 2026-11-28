import type {WenzeLocale} from './wenze-copy';

type Copy={
 back:string;backToSection:string;overview:string;orders:string;inquiries:string;sections:string;
 loading:string;failed:string;unavailable:string;retry:string;activityFailed:string;
 attention:string;noAttention:string;inProgress:string;openProposals:string;ordersToHandle:string;proposalsToHandle:string;
 visibility:string;visible:string;hidden:string;restoreArchive:string;restoreSold:string;restorePhoto:string;restoreUnavailable:string;
 saleInfo:string;location:string;negotiable:string;yes:string;no:string;missing:string;
 buyer:string;order:string;proposal:string;viewOrder:string;viewProposal:string;noOrders:string;noProposals:string;proposalHelp:string;
 articleAmount:string;agreedAmount:string;orderTotal:string;quantity:string;advertised:string;offered:string;countered:string;
 pagination:string;previous:string;next:string;outOfPage:string;
};
export const articleManagerCopy:Record<WenzeLocale,Copy>={
 en:{
  back:'Back to my items',backToSection:'Back to article activity',overview:'Overview',orders:'Orders',inquiries:'Inquiries',sections:'Article sections',
  loading:'Loading the article…',failed:'The article could not be loaded.',unavailable:'This article or activity is unavailable.',retry:'Try again',activityFailed:'Article activity could not be loaded.',
  attention:'Needs attention',noAttention:'Nothing needs your attention right now.',inProgress:'Orders in progress',openProposals:'Open price proposals',ordersToHandle:'Orders to handle',proposalsToHandle:'Proposals to review',
  visibility:'Listing visibility',visible:'Your item is visible on Wenze.',hidden:'Your item is currently hidden on Wenze.',restoreArchive:'Restore the archived listing before showing it on Wenze.',restoreSold:'This sold item cannot be shown again directly.',restorePhoto:'Add a photo before showing this listing.',restoreUnavailable:'This listing cannot be shown in its current state.',
  saleInfo:'Sale information',location:'Collection location',negotiable:'Price negotiable',yes:'Yes',no:'No',missing:'Not specified',
  buyer:'Buyer',order:'Order',proposal:'Price proposal',viewOrder:'View order',viewProposal:'View proposal',noOrders:'No orders for this item.',noProposals:'No price proposals for this item yet.',proposalHelp:'This section shows price proposals for this item.',
  articleAmount:'Item amount',agreedAmount:'Agreed item amount',orderTotal:'Seller order total',quantity:'Quantity',advertised:'Advertised price',offered:'Buyer’s offer',countered:'Seller’s counteroffer',
  pagination:'Activity pages',previous:'Previous',next:'Next',outOfPage:'No records on this page.',
 },
 fr:{
  back:'Retour à mes articles',backToSection:'Retour à l’activité de l’article',overview:'Vue d’ensemble',orders:'Commandes',inquiries:'Demandes',sections:'Sections de l’article',
  loading:'Chargement de l’article…',failed:'Impossible de charger l’article.',unavailable:'Cet article ou cette activité est indisponible.',retry:'Réessayer',activityFailed:'Impossible de charger l’activité de cet article.',
  attention:'À traiter',noAttention:'Aucune action à effectuer pour le moment.',inProgress:'Commandes en cours',openProposals:'Propositions de prix ouvertes',ordersToHandle:'Commandes à traiter',proposalsToHandle:'Propositions à examiner',
  visibility:'Visibilité de l’annonce',visible:'Votre article est visible sur Wenze.',hidden:'Votre article n’est actuellement pas visible sur Wenze.',restoreArchive:'Restaurez l’annonce archivée avant de la remettre en ligne.',restoreSold:'Cet article vendu ne peut pas être remis en ligne directement.',restorePhoto:'Ajoutez une photo avant de remettre cette annonce en ligne.',restoreUnavailable:'Cette annonce ne peut pas être remise en ligne dans son état actuel.',
  saleInfo:'Informations de vente',location:'Lieu de retrait',negotiable:'Prix négociable',yes:'Oui',no:'Non',missing:'Non renseigné',
  buyer:'Acheteur',order:'Commande',proposal:'Proposition de prix',viewOrder:'Voir la commande',viewProposal:'Voir la proposition',noOrders:'Aucune commande pour cet article.',noProposals:'Vous n’avez pas encore reçu de proposition de prix pour cet article.',proposalHelp:'Cette section présente les propositions de prix pour cet article.',
  articleAmount:'Montant de cet article',agreedAmount:'Montant convenu pour cet article',orderTotal:'Total de la commande chez ce vendeur',quantity:'Quantité',advertised:'Prix affiché',offered:'Proposition de l’acheteur',countered:'Contre-proposition du vendeur',
  pagination:'Pages de l’activité',previous:'Précédent',next:'Suivant',outOfPage:'Aucun résultat sur cette page.',
 },
 ln:{
  back:'Zonga na biloko na ngai',backToSection:'Zonga na makambo ya eloko',overview:'Na mokuse',orders:'Ba komande',inquiries:'Bosengi',sections:'Biteni ya eloko',
  loading:'Tozali kozwa eloko…',failed:'Tokoki kozwa eloko te.',unavailable:'Eloko to likambo oyo ezali te.',retry:'Meka lisusu',activityFailed:'Tokoki kozwa makambo ya eloko oyo te.',
  attention:'Makambo ya kosala',noAttention:'Likambo ya kosala ezali te sikoyo.',inProgress:'Ba komande ezali kokoba',openProposals:'Ba ntalo basengi oyo ezali naino',ordersToHandle:'Ba komande ya kosala',proposalsToHandle:'Ba ntalo basengi ya kotala',
  visibility:'Komonana ya piblisite',visible:'Eloko na yo ezali komonana na Wenze.',hidden:'Eloko na yo ezali komonana te na Wenze sikoyo.',restoreArchive:'Zongisa liboso piblisite oyo obombaki mpo emonana lisusu.',restoreSold:'Eloko oyo etekami ekoki komonana lisusu mbala moko te.',restorePhoto:'Bakisa fɔtɔ liboso ya komonisa lisusu piblisite oyo.',restoreUnavailable:'Piblisite oyo ekoki komonana lisusu te na ezalela oyo.',
  saleInfo:'Makambo ya botɛki',location:'Esika ya kozwa eloko',negotiable:'Bakoki kosolola mpo na ntalo',yes:'Ee',no:'Te',missing:'Ekomami te',
  buyer:'Mosombi',order:'Komande',proposal:'Ntalo basengi',viewOrder:'Tala komande',viewProposal:'Tala ntalo basengi',noOrders:'Komande ezali te mpo na eloko oyo.',noProposals:'Moto asengi naino ntalo te mpo na eloko oyo.',proposalHelp:'Awa okoki kotala ba ntalo basengi mpo na eloko oyo.',
  articleAmount:'Motango ya eloko oyo',agreedAmount:'Motango boyokanaki mpo na eloko oyo',orderTotal:'Nyonso ya komande epai ya motɛki oyo',quantity:'Motango ya biloko',advertised:'Ntalo oyo emonisami',offered:'Ntalo mosombi asengi',countered:'Ntalo mosusu motɛki asengi',
  pagination:'Nkasa ya makambo',previous:'Ya liboso',next:'Ya nsima',outOfPage:'Likambo ezali te na lokasa oyo.',
 },
 sw:{
  back:'Rudi kwa bidhaa zangu',backToSection:'Rudi kwenye shughuli za bidhaa',overview:'Muhtasari',orders:'Maagizo',inquiries:'Maombi',sections:'Sehemu za bidhaa',
  loading:'Inapakia bidhaa…',failed:'Bidhaa haikuweza kupakiwa.',unavailable:'Bidhaa au shughuli hii haipatikani.',retry:'Jaribu tena',activityFailed:'Shughuli za bidhaa hii hazikuweza kupakiwa.',
  attention:'Yanahitaji hatua',noAttention:'Hakuna hatua inayohitajika kwa sasa.',inProgress:'Maagizo yanayoendelea',openProposals:'Mapendekezo ya bei yaliyo wazi',ordersToHandle:'Maagizo ya kushughulikia',proposalsToHandle:'Mapendekezo ya kukagua',
  visibility:'Mwonekano wa tangazo',visible:'Bidhaa yako inaonekana kwenye Wenze.',hidden:'Bidhaa yako haionekani kwenye Wenze kwa sasa.',restoreArchive:'Rejesha tangazo kutoka kwenye kumbukumbu kabla ya kulionyesha.',restoreSold:'Bidhaa hii iliyouzwa haiwezi kuonyeshwa tena moja kwa moja.',restorePhoto:'Ongeza picha kabla ya kuonyesha tangazo hili tena.',restoreUnavailable:'Tangazo hili haliwezi kuonyeshwa katika hali yake ya sasa.',
  saleInfo:'Maelezo ya mauzo',location:'Mahali pa kuchukua',negotiable:'Bei inaweza kujadiliwa',yes:'Ndiyo',no:'Hapana',missing:'Haijabainishwa',
  buyer:'Mnunuzi',order:'Agizo',proposal:'Pendekezo la bei',viewOrder:'Tazama agizo',viewProposal:'Tazama pendekezo',noOrders:'Hakuna maagizo ya bidhaa hii.',noProposals:'Bado hakuna mapendekezo ya bei ya bidhaa hii.',proposalHelp:'Sehemu hii inaonyesha mapendekezo ya bei ya bidhaa hii.',
  articleAmount:'Kiasi cha bidhaa hii',agreedAmount:'Kiasi kilichokubaliwa kwa bidhaa hii',orderTotal:'Jumla ya agizo kwa muuzaji huyu',quantity:'Idadi',advertised:'Bei iliyotangazwa',offered:'Pendekezo la mnunuzi',countered:'Pendekezo mbadala la muuzaji',
  pagination:'Kurasa za shughuli',previous:'Iliyotangulia',next:'Inayofuata',outOfPage:'Hakuna taarifa kwenye ukurasa huu.',
 },
};
