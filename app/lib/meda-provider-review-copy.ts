import type {MedaLocale} from './meda-copy';

const en={
 route:'Route',routeAndCollection:'Route and collection',collectionDates:'Collection dates',
 terms:'Space, price and transport terms',editTerms:'Edit space and price',saveChanges:'Save changes',
 message:'Message to senders (optional)',messageTitle:'Message to senders',
 preview:'Meda visitors see a limited preview. Only signed-in members can view the full listing and your optional message.',
 airDeclaration:'I will physically inspect the contents, refuse prohibited, undeclared or substituted items, and follow airport and airline rules.',
 containerDeclaration:'I will physically inspect the contents, refuse prohibited, undeclared or substituted goods, and follow transport and customs rules.',
};
export const medaProviderReviewCopy:Record<MedaLocale,typeof en>={
 en,
 fr:{
  route:'Trajet',routeAndCollection:'Trajet et collecte',collectionDates:'Dates de collecte',
  terms:'Place, tarif et conditions de transport',editTerms:'Modifier la place et le tarif',saveChanges:'Enregistrer les modifications',
  message:'Message aux expéditeurs (facultatif)',messageTitle:'Message aux expéditeurs',
  preview:'Les visiteurs de Meda voient un aperçu. Seuls les membres connectés peuvent consulter l’annonce complète et votre message facultatif.',
  airDeclaration:'Je vérifierai physiquement le contenu, refuserai tout objet interdit, non déclaré ou substitué et respecterai les règles de l’aéroport et de la compagnie aérienne.',
  containerDeclaration:'Je vérifierai physiquement le contenu, refuserai toute marchandise interdite, non déclarée ou substituée et respecterai les règles de transport et de douane.',
 },
 ln:{
  route:'Nzela',routeAndCollection:'Nzela mpe koyamba biloko',collectionDates:'Mikolo ya koyamba biloko',
  terms:'Esika, ntalo mpe mibeko ya transport',editTerms:'Bongisá esika mpe ntalo',saveChanges:'Bombá mbongwana',
  message:'Nsango mpo na batindi (soki olingi)',messageTitle:'Nsango mpo na batindi',
  preview:'Bapaya ya Meda bakomona eteni moke. Kaka bato oyo bakɔti na konti nde bakomona piblisite mobimba mpe nsango na yo.',
  airDeclaration:'Nakotala biloko na miso, nakoboya biloko oyo epekisami, eyebisamaki te to ebongwanaki, mpe nakolanda mibeko ya aéroport mpe ya compagnie aérienne.',
  containerDeclaration:'Nakotala biloko na miso, nakoboya biloko oyo epekisami, eyebisamaki te to ebongwanaki, mpe nakolanda mibeko ya transport mpe ya douane.',
 },
 sw:{
  route:'Njia',routeAndCollection:'Njia na ukusanyaji',collectionDates:'Tarehe za ukusanyaji',
  terms:'Nafasi, bei na masharti ya usafiri',editTerms:'Hariri nafasi na bei',saveChanges:'Hifadhi mabadiliko',
  message:'Ujumbe kwa watumaji (hiari)',messageTitle:'Ujumbe kwa watumaji',
  preview:'Wageni wa Meda wanaona muhtasari. Wanachama walioingia pekee wanaweza kuona tangazo kamili na ujumbe wako wa hiari.',
  airDeclaration:'Nitakagua yaliyomo mwenyewe, nitakataa vitu vilivyopigwa marufuku, visivyotangazwa au vilivyobadilishwa, na nitafuata kanuni za uwanja na shirika la ndege.',
  containerDeclaration:'Nitakagua yaliyomo mwenyewe, nitakataa mizigo iliyopigwa marufuku, isiyotangazwa au iliyobadilishwa, na nitafuata kanuni za usafiri na forodha.',
 },
};
