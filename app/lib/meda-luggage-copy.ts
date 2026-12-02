import type {MedaLocale} from './meda-copy';

const en={
 capacity:'Available weight (kg)',pricing:'Pricing',paid:'Paid transport',amount:'Amount',perKg:'Per kg',perPackage:'Per parcel',
 clothes:'Clothing',documents:'Documents',books:'Books',accessories:'Accessories',electronics:'Electronics',
 otherGoods:'Describe other items (optional)',chooseGoods:'Select at least one type of item you accept.',
 conditions:'Additional conditions (optional)',handover:'Parcel handover',before_departure:'Before departure',at_destination:'At the destination',
 deadline:'Latest handover (local time, optional)',deadlineOrder:'Choose a handover deadline before departure. If you have not entered a departure time, choose an earlier date.',
 deadlineClockChange:'Choose another local handover time. This time is skipped or repeated when the clocks change.',
 chooseHandover:'Select at least one handover option.',handoverHelp:'Agree on the exact time and place privately in the transaction.',
 handoverPayment:'At handover',destinationPayment:'At the destination',agreePayment:'To agree',choosePayment:'Select at least one payment method you accept.',identity:'A verified Personal profile photo is required to publish.',
 luggagePhoto:'Luggage photo (optional)',luggagePhotoHelp:'Add one photo of your luggage, up to 5 MB (JPEG, PNG or WebP).',copyPhoto:'The attached photo stays with this listing. You can add it again to the new private draft.',next:'Continue',
};
type Copy=Record<keyof typeof en,string>;

const fr:Copy={
 capacity:'Kilos disponibles (kg)',pricing:'Tarif',paid:'Transport payant',amount:'Montant',perKg:'Par kg',perPackage:'Par colis',
 clothes:'Vêtements',documents:'Documents',books:'Livres',accessories:'Accessoires',electronics:'Appareils électroniques',
 otherGoods:'Précisez les autres objets (facultatif)',chooseGoods:'Sélectionnez au moins un type d’objet que vous acceptez.',
 conditions:'Conditions supplémentaires (facultatif)',handover:'Remise du colis',before_departure:'Avant le départ',at_destination:'À destination',
 deadline:'Date et heure limites de remise (heure locale, facultatif)',deadlineOrder:'Choisissez une limite de remise avant le départ. Sans heure de départ, choisissez une date antérieure.',
 deadlineClockChange:'Choisissez une autre heure locale de remise. Cette heure est sautée ou se répète lors du changement d’heure.',
 chooseHandover:'Sélectionnez au moins une option de remise.',handoverHelp:'Convenez du lieu et de l’heure exacte en privé dans la transaction.',
 handoverPayment:'À la remise',destinationPayment:'À destination',agreePayment:'À convenir',choosePayment:'Sélectionnez au moins un moyen de paiement que vous acceptez.',identity:'Une photo de profil Personnel vérifiée est requise pour publier.',
 luggagePhoto:'Photo du bagage (facultative)',luggagePhotoHelp:'Ajoutez une photo de votre bagage, jusqu’à 5 Mo (JPEG, PNG ou WebP).',copyPhoto:'La photo jointe reste avec cette annonce. Vous pouvez l’ajouter de nouveau au brouillon privé.',next:'Continuer',
};

const ln:Copy={
 capacity:'Kilo oyo ezali (kg)',pricing:'Ntalo',paid:'Transport ya kofuta',amount:'Motángo ya mbongo',perKg:'Na kilo moko',perPackage:'Na colis moko',
 clothes:'Bilamba',documents:'Mikanda',books:'Babuku',accessories:'Biloko ya kobakisa',electronics:'Baaparɛyi ya elektroniki',
 otherGoods:'Limbolá biloko mosusu (soki olingi)',chooseGoods:'Poná ata lolenge moko ya biloko oyo ozali kondima.',
 conditions:'Mibeko mosusu (soki olingi)',handover:'Kopesa colis',before_departure:'Liboso ya kokende',at_destination:'Na esika ya kokoma',
 deadline:'Mokolo mpe ngonga ya suka ya kopesa (ngonga ya esika, soki olingi)',deadlineOrder:'Poná ngonga ya suka ya kopesa liboso ya kokende. Soki otye ngonga ya kokende te, poná mokolo ya liboso.',
 deadlineClockChange:'Poná ngonga mosusu ya esika mpo na kopesa colis. Ntango ngonga ebongwanaka, ngonga oyo elekaka to ezongelaka mbala mibale.',
 chooseHandover:'Poná ata ndenge moko ya kopesa colis.',handoverHelp:'Boyokana na sekele na transaction mpo na esika mpe ngonga ya sikisiki.',
 handoverPayment:'Na ntango ya kopesa colis',destinationPayment:'Na esika ya kokoma',agreePayment:'Boyokana',choosePayment:'Poná ata ndenge moko ya kofuta oyo ozali kondima.',identity:'Esengeli kozala na foto endimami na profil Personnel mpo na kobimisa piblisite.',
 luggagePhoto:'Foto ya bagage (soki olingi)',luggagePhotoHelp:'Bakisá foto moko ya bagage na yo, kino 5 Mo (JPEG, PNG to WebP).',copyPhoto:'Foto oyo ekangami ekotikala na piblisite oyo. Okoki kobakisa yango lisusu na brouillon ya sika ya yo moko.',next:'Kobá',
};

const sw:Copy={
 capacity:'Uzito unaopatikana (kg)',pricing:'Bei',paid:'Usafiri wa kulipia',amount:'Kiasi',perKg:'Kwa kilo',perPackage:'Kwa kifurushi',
 clothes:'Nguo',documents:'Hati',books:'Vitabu',accessories:'Vifaa vya ziada',electronics:'Vifaa vya kielektroniki',
 otherGoods:'Eleza vitu vingine (hiari)',chooseGoods:'Chagua angalau aina moja ya vitu unavyokubali.',
 conditions:'Masharti ya ziada (hiari)',handover:'Makabidhiano ya kifurushi',before_departure:'Kabla ya kuondoka',at_destination:'Mahali pa kufika',
 deadline:'Tarehe na saa ya mwisho ya kukabidhi (saa za eneo, hiari)',deadlineOrder:'Chagua muda wa mwisho wa kukabidhi kabla ya kuondoka. Ikiwa hujaweka saa ya kuondoka, chagua tarehe ya mapema zaidi.',
 deadlineClockChange:'Chagua saa nyingine ya eneo kwa makabidhiano. Saa hii inarukwa au inajirudia saa zinapobadilishwa.',
 chooseHandover:'Chagua angalau njia moja ya kukabidhi.',handoverHelp:'Kubalianeni faraghani kwenye muamala kuhusu mahali na saa kamili.',
 handoverPayment:'Wakati wa kukabidhi',destinationPayment:'Mahali pa kufika',agreePayment:'Kukubaliana',choosePayment:'Chagua angalau njia moja ya malipo unayokubali.',identity:'Picha iliyothibitishwa ya wasifu Binafsi inahitajika ili kuchapisha.',
 luggagePhoto:'Picha ya mzigo (hiari)',luggagePhotoHelp:'Ongeza picha moja ya mzigo wako, hadi MB 5 (JPEG, PNG au WebP).',copyPhoto:'Picha iliyoambatishwa itabaki kwenye tangazo hili. Unaweza kuiongeza tena kwenye rasimu mpya ya faragha.',next:'Endelea',
};

export const medaLuggageCopy:Record<MedaLocale,Copy>={en,fr,ln,sw};
export const luggageGoods=['clothes','documents','books','accessories','electronics','other'] as const;
export const luggageHandovers=['before_departure','at_destination'] as const;
