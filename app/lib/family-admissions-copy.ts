import type {MarketplaceLocale} from "../components/shida/marketplace-account-copy";

const phrases={
  title:["Mes demandes d’admission","My school applications","Bosengi na ngai ya bokomisi","Maombi yangu ya kujiunga"],
  apply:["Demander une admission","Apply for admission","Sɛngá bokomisi","Omba kujiunga"],
  choose:["Choisir","Choose","Poná","Chagua"],
  loading:["Chargement…","Loading…","Tozali kozwa…","Inapakia…"],
  guardian:["Nom du parent ou responsable","Parent or guardian’s name","Nkombo ya moboti to mobateli","Jina la mzazi au mlezi"],
  pupil:["Nom de l’élève","Pupil’s name","Nkombo ya moyekoli","Jina la mwanafunzi"],
  nameHelp:["Utilisez un nom sans numéro ni adresse.","Enter a name without numbers or addresses.","Komá nkombo ezangi nimero to adresse.","Andika jina bila nambari wala anwani."],
  new:["Nouvel élève","New pupil","Moyekoli ya sika","Mwanafunzi mpya"],
  renew:["Réinscription","Re-enrollment","Bokomisi lisusu","Usajili tena"],
  class:["Année et classe demandées","Requested year and class","Mobu mpe kelasi osɛngi","Mwaka na darasa unaloomba"],
  rules:["Conditions d’admission","Admission conditions","Masɛngami ya bokomisi","Masharti ya kujiunga"],
  private:[
    "Seuls vous et le personnel autorisé de cette école pouvez consulter cette demande. Ne joignez aucun document. L’acceptation ne crée ni inscription ni frais.",
    "Only you and authorized staff at this school can view this application. Do not send documents. Acceptance does not enroll the pupil or create a charge.",
    "Kaka yo mpe basali ya eteyelo oyo bazwi ndingisa bokoki kotánga bosengi oyo. Kotinda mikanda te. Kondima bosengi ekomisi mwana te mpe efutisi mbongo te.",
    "Wewe na wafanyakazi walioidhinishwa wa shule hii pekee ndio mnaoweza kuona ombi hili. Usitume nyaraka. Kukubaliwa hakumsajili mwanafunzi wala kutoza ada."],
  retention:[
    "Les renseignements identifiants de la demande sont supprimés 30 jours après un refus, un retrait ou l’inscription, sauf litige ou obligation de conservation documentée. Le dossier scolaire reste distinct.",
    "We remove identifying details from the application 30 days after refusal, withdrawal or enrollment, unless a documented dispute or hold applies. School records are separate.",
    "Tolongolaka makambo oyo emonisaka moto na bosengi mikolo 30 nsima ya koboya, kolongola bosengi to bokomisi, longola soki matata to ntina ya kobatela yango ekomami. Dosye ya kelasi ezali mosusu.",
    "Tunaondoa taarifa za utambulisho kwenye ombi siku 30 baada ya kukataliwa, kuondolewa au usajili, isipokuwa kuna mzozo au agizo la kuhifadhi lililoandikwa. Rekodi za shule ni tofauti."],
  consent:["Je suis le parent ou responsable et j’accepte ce traitement.","I am the parent or guardian and agree to this use of our information.","Nazali moboti to mobateli mpe nandimi kosalela makambo na biso ndenge oyo.","Mimi ni mzazi au mlezi na ninakubali matumizi haya ya taarifa zetu."],
  review:["Vérifier la demande","Review application","Talá bosengi","Kagua ombi"],
  send:["Envoyer la demande","Send application","Tindá bosengi","Tuma ombi"],
  sent:["Demande envoyée à l’école.","Application sent to the school.","Bosengi etindami na eteyelo.","Ombi limetumwa shuleni."],
  empty:["Aucune demande en ligne à afficher.","No online applications to show.","Bosengi ya internet ezali te.","Hakuna maombi ya mtandaoni ya kuonyesha."],
  closed:["Aucune classe ouverte aux demandes en ligne pour le moment.","No classes are open for online applications right now.","Kelasi moko te eyambaka bosengi na internet sikoyo.","Hakuna darasa linalopokea maombi mtandaoni kwa sasa."],
  again:["Actualiser","Refresh","Zongisá","Pakia upya"],
  refreshClasses:["Actualiser les classes","Refresh classes","Zongisá bakelasi","Pakia madarasa upya"],
  conflict:["Modification non enregistrée. Vérifiez la classe, l’année et les demandes existantes avant de réessayer.","Change not saved. Check the class, year and existing applications before trying again.","Mbongwana ebombami te. Talá kelasi, mobu mpe bosengi ya liboso liboso ya komeka lisusu.","Badiliko halijahifadhiwa. Kagua darasa, mwaka na maombi yaliyopo kabla ya kujaribu tena."],
  error:["Impossible de confirmer le résultat. Vérifiez vos demandes avant de réessayer.","Could not confirm the result. Check your applications before trying again.","Tokoki kondimisa eyano te. Talá bosengi na yo liboso ya komeka lisusu.","Hatukuweza kuthibitisha matokeo. Kagua maombi yako kabla ya kujaribu tena."],
  withdraw:["Retirer la demande","Withdraw application","Longolá bosengi","Ondoa ombi"],
  removed:["Demande retirée.","Application withdrawn.","Bosengi elongwe.","Ombi limeondolewa."],
  submitted:["À examiner","Awaiting review","Ezali kozela botali","Linasubiri kukaguliwa"],
  incomplete:["Dossier incomplet","Incomplete application","Dosye ekoki naino te","Ombi halijakamilika"],
  accepted:["Acceptée, inscription à confirmer","Accepted, enrollment pending","Bandimi, bokomisi naino te","Limekubaliwa, linasubiri usajili"],
  refused:["Refusée","Refused","Baboyi","Limekataliwa"],
  withdrawn:["Retirée","Withdrawn","Elongwe","Limeondolewa"],
  enrolled:["Inscription confirmée","Enrollment confirmed","Bokomisi endimami","Usajili umethibitishwa"],
  birth_record:["Acte de naissance","Birth record","Mokanda ya mbotama","Cheti cha kuzaliwa"],
  report_card:["Bulletin précédent","Previous report card","Bulletin ya liboso","Ripoti ya awali"],
  requested:["À présenter à l’école","Show at school","Lakisá na eteyelo","Onyesha shuleni"],
  received:["Reçu à l’école","Received at school","Eteyelo ezwi yango","Imepokelewa shuleni"],
  not_required:["Non requis","Not required","Esengeli te","Haihitajiki"]
} satisfies Record<string,[string,string,string,string]>;

export function admissionsText(locale:MarketplaceLocale){
  const index={fr:0,en:1,ln:2,sw:3}[locale];
  return (key:keyof typeof phrases)=>phrases[key][index];
}
