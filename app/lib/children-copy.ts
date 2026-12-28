import type {MarketplaceLocale} from "../components/shida/marketplace-account-copy";
import {guardianWarning} from "./children-access";

const phrases={
  title:["Mes enfants","My children","Bana na ngai","Watoto wangu"],
  prompt:["Confirmez votre identité pour accéder à cet espace.","Confirm your identity to open this space.","Monisá ete ezali yo mpo na kofungola esika oyo.","Thibitisha utambulisho wako ili kufungua sehemu hii."],
  unlock:["Déverrouiller","Unlock","Fungolá","Fungua"],
  options:["Clés d’accès et récupération","Passkeys and recovery","Bafungola ya kokɔta mpe kozongisa compte","Funguo za kuingia na kurejesha akaunti"],
  protected:["Vos informations familiales restent protégées.","Your family information stays protected.","Makambo ya libota na yo ebatelami.","Taarifa za familia yako zinalindwa."],
  enroll:["Ajoutez une clé d’accès dans les paramètres de votre compte. Une nouvelle clé est utilisable après 24 h.","Add a passkey in account settings. New passkeys are ready after 24 hours.","Bakisá fungola na paramètres ya compte. Okoki kosalela fungola ya sika nsima ya ngonga 24.","Ongeza ufunguo wa kuingia katika mipangilio ya akaunti. Ufunguo mpya unapatikana baada ya saa 24."],
  expired:["L’accès a expiré. Confirmez à nouveau votre identité.","Access expired. Confirm your identity again.","Ntango esili. Monisá lisusu ete ezali yo.","Muda umeisha. Thibitisha tena utambulisho wako."],
  failed:["Identité non confirmée. Réessayez avec votre clé d’accès.","Identity not confirmed. Try your passkey again.","Tokoki kondimisa yo te. Meká lisusu na fungola na yo.","Utambulisho haujathibitishwa. Jaribu tena kwa ufunguo wako."],
  busy:["Vérification en cours…","Checking access…","Tozali kotala…","Tunakagua ruhusa…"],
  idle:["Verrouiller après une période d’inactivité de","Lock after inactivity of","Kanga soki nasaleli te na boumeli ya","Funga baada ya kutotumika kwa"],
  lock:["Verrouiller","Lock","Kangá","Funga"],
  unsafe:["Protection non confirmée. Rétablissez-la avant de continuer.","Protection is unconfirmed. Restore it before continuing.","Tondimisi libateli te. Zongisá yango liboso ya kokoba.","Ulinzi haujathibitishwa. Urejeshe kabla ya kuendelea."],
  enable:["Réactiver la protection","Restore protection","Zongisá libateli","Rejesha ulinzi"],
  off:["La vérification supplémentaire est désactivée sur votre compte.","The extra identity check is off for your account.","Botali mosusu ya identité ekangami na compte na yo.","Uthibitisho wa ziada umezimwa kwa akaunti yako."],
  disable:["Désactiver la protection","Turn off protection","Longolá libateli","Zima ulinzi"],
  warning:[guardianWarning,"Anyone with access to your SHIDA account will be able to see your children’s school and personal information. We recommend keeping protection on.","Moto nyonso oyo akoki kokɔta na compte SHIDA na yo akoki kotala makambo ya bana na yo ya kelasi mpe ya bango moko. Toseŋi yo obomba libateli oyo.","Mtu yeyote anayeweza kufungua akaunti yako ya SHIDA ataweza kuona taarifa za shule na za kibinafsi za watoto wako. Tunapendekeza uache ulinzi huu ukiwa umewashwa."],
  retry:["Réessayer","Retry","Meká lisusu","Jaribu tena"],
  error:["Accès indisponible. Vérifiez votre connexion et réessayez.","Access unavailable. Check your connection and try again.","Okoki kokɔta te. Talá connexion na yo mpe meká lisusu.","Imeshindikana kufungua. Kagua muunganisho wako kisha ujaribu tena."],
  empty:["Aucun enfant ni invitation pour le moment.","No children or invitations yet.","Mwana to libyangi moko te sikoyo.","Bado hakuna mtoto au mwaliko."],
  invited:["Invitation de l’école","School invitation","Libyangi ya eteyelo","Mwaliko wa shule"],
  disputed:["Signalée à l’école","Reported to the school","Oyebisi eteyelo","Umeripoti kwa shule"],
  confirm:["Accepter l’invitation","Accept invitation","Ndimá libyangi","Kubali mwaliko"],
  decline:["Refuser","Decline","Boyá","Kataa"],
  dispute:["Signaler une erreur","Report a mistake","Yebisá libunga","Ripoti kosa"],
  revoke:["Retirer mon accès","Remove my access","Longolá ndingisa na ngai","Ondoa ruhusa yangu"],
  check:["Avant d’accepter, vérifiez cette référence avec l’école pour le bon enfant.","Before accepting, check this reference with the school for the right child.","Liboso ya kondima, tuná eteyelo soki elembo oyo ezali ya mwana oyo esengeli.","Kabla ya kukubali, hakikisha na shule kuwa kumbukumbu hii ni ya mtoto sahihi."],
  removed:["Vous ne pourrez plus consulter les informations de cet enfant.","You will lose access to this child’s information.","Okokoka lisusu te kotala makambo ya mwana oyo.","Hutaweza tena kuona taarifa za mtoto huyu."],
  saved:["Réponse enregistrée. L’accès a été mis à jour.","Response saved. Access updated.","Eyano ebombami. Ndingisa ebongwani.","Jibu limehifadhiwa. Ruhusa imesasishwa."],
  fees:["Frais et paiements","Fees and payments","Mbongo ya kelasi mpe bafutami","Ada na malipo"],
  due:["Reste à payer","Balance due","Mbongo etikali","Salio la kulipa"],
  note:["Montants enregistrés par l’école pour cet enfant uniquement.","Amounts recorded by the school for this child only.","Mbongo eteyelo ekomi mpo na mwana oyo kaka.","Kiasi kilichorekodiwa na shule kwa mtoto huyu pekee."],
  none:["Aucun montant enregistré.","No amounts recorded.","Mbongo moko te ekomami.","Hakuna kiasi kilichorekodiwa."],
  recorded_by_school:["Enregistré par l’école","Recorded by the school","Eteyelo ekomi","Imerekodiwa na shule"],
  pending_verification:["À vérifier","Pending verification","Bazali kotala","Inasubiri ukaguzi"],
  rejected:["Refusé","Rejected","Eboyami","Imekataliwa"],
  reversed:["Annulé","Reversed","Elongolami","Imebatilishwa"],
  refunded:["Remboursé","Refunded","Ezongisami","Imerejeshwa"],
  previous:["Précédent","Previous","Oyo eleki","Iliyotangulia"],
  next:["Suivant","Next","Oyo elandi","Inayofuata"],
  ask:["Écrire à l’école","Write to the school","Komelá eteyelo","Andikia shule"],
  send:["Envoyer la demande","Send request","Tindá motuna","Tuma ombi"],
  requests:["Mes demandes","My requests","Mituna na ngai","Maombi yangu"],
  message:["Votre demande","Your request","Motuna na yo","Ombi lako"],
  sent:["Demande enregistrée dans la boîte de l’école.","Request saved in the school inbox.","Motuna ebombami na boîte ya eteyelo.","Ombi limehifadhiwa kwenye kisanduku cha shule."],
  school:["École","School","Eteyelo","Shule"],
  guardian:["Vous","You","Yo","Wewe"],
  open:["En attente","Pending","Ezali kozela","Inasubiri"],
  answered:["Réponse reçue","Answered","Eyano eyaki","Imejibiwa"],
  closed:["Terminée","Closed","Esili","Imefungwa"]
} satisfies Record<string,[string,string,string,string]>;

export type FamilyText=(name:keyof typeof phrases)=>string;
export function familyText(locale:MarketplaceLocale):FamilyText {
  const index={fr:0,en:1,ln:2,sw:3}[locale];
  return key=>phrases[key][index];
}
