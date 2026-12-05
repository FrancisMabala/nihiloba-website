export const restaurantLocationCopy = {
  fr: {
    country:'Pays', countryChoice:'République démocratique du Congo', city:'Ville', commune:'Commune', quartier:'Quartier', avenue:'Avenue ou rue', number:'Numéro ou parcelle', landmark:'Repère public',
    address:'Adresse à montrer aux clients', visibility:'Visibilité de votre adresse', show:'Afficher mon adresse aux clients', broad:'Afficher uniquement ma zone d’activité',
    publicHint:'Cette adresse et ce repère pourront apparaître sur votre fiche publique après publication.', broadHint:'Seules la ville et la zone seront visibles. Ne mettez pas votre domicile dans le repère public. Le retrait reste indisponible sans point de retrait public confirmé.',
    operational:'Adresse de fonctionnement', operationalHint:'L’avenue, le numéro et le point sur la carte restent privés. Ils ne sont jamais repris automatiquement dans l’adresse publique.',
    map:'Position sur la carte (facultatif)', latitude:'Latitude', longitude:'Longitude', preview:'Afficher l’aperçu de la carte', mapHint:'Saisissez les coordonnées seulement si vous les connaissez. Aucune localisation GPS n’est demandée. Ouvrir l’aperçu transmet ce point à OpenStreetMap.',
    consent:'Je confirme que cette adresse peut être affichée publiquement après publication.', zone:'Fuseau horaire calculé', unresolved:'Fuseau horaire non déterminé. Votre brouillon reste privé ; choisissez une ville reconnue avant de publier.',
    required:'Renseignez le pays et la ville.', kinshasa:'Renseignez la commune et le quartier de Kinshasa.', publicRequired:'Saisissez une adresse ou un repère utile avant de rendre votre localisation publique.', coordinates:'Saisissez une latitude et une longitude valides ensemble.',
  },
  en: {
    country:'Country', countryChoice:'Democratic Republic of the Congo', city:'City', commune:'Commune', quartier:'Neighbourhood', avenue:'Street or avenue', number:'Number or plot', landmark:'Public landmark',
    address:'Address shown to customers', visibility:'Address visibility', show:'Show my address to customers', broad:'Show only my service area',
    publicHint:'This address and landmark may appear on your public listing after publication.', broadHint:'Only the city and area will be visible. Do not enter your home address as a public landmark. Pickup remains unavailable without a confirmed public pickup point.',
    operational:'Operating address', operationalHint:'The street, number and map point stay private. They are never copied to the public address automatically.',
    map:'Map position (optional)', latitude:'Latitude', longitude:'Longitude', preview:'Show map preview', mapHint:'Enter coordinates only if you know them. GPS access is not requested. Opening the preview sends this point to OpenStreetMap.',
    consent:'I confirm this address may be shown publicly after publication.', zone:'Calculated time zone', unresolved:'Time zone could not be determined. Your draft stays private; choose a recognised city before publishing.',
    required:'Enter the country and city.', kinshasa:'Enter the Kinshasa commune and neighbourhood.', publicRequired:'Enter a useful address or landmark before making the location public.', coordinates:'Enter valid latitude and longitude together.',
  },
  ln: {
    country:'Ekolo', countryChoice:'République démocratique du Congo', city:'Engumba', commune:'Commune', quartier:'Quartier', avenue:'Balabala', number:'Nimero ya lopango', landmark:'Elembo ya esika mpo na bato',
    address:'Adresse oyo bakiliya bakomona', visibility:'Nini bato bakomona na adresse', show:'Lakisá adresse na ngai na bakiliya', broad:'Lakisá kaka etúká ya mosala',
    publicHint:'Adresse mpe elembo oyo ekoki kobima na fiche publique nsima ya kobimisa.', broadHint:'Kaka engumba mpe etúká nde ekomonana. Kokoma adresse ya ndako na elembo ya bato te. Kozwa bilei ezali te soki esika ya kozwa oyo bato bakomona endimami te.',
    operational:'Adresse ya mosala', operationalHint:'Balabala, nimero mpe esika ya carte ekozala privé. Ekokoma adresse publique yango moko te.',
    map:'Esika na carte (esengeli te)', latitude:'Latitude', longitude:'Longitude', preview:'Lakisá carte', mapHint:'Komá coordonnées kaka soki oyebi yango. Tokosenga GPS te. Kofungola carte etindi esika yango na OpenStreetMap.',
    consent:'Nandimi ete adresse oyo ekoki komonana na bato nyonso nsima ya kobimisa.', zone:'Fuseau horaire oyo etángami', unresolved:'Fuseau horaire eyebani te. Brouillon etikali privé; pona engumba oyo eyebani liboso ya kobimisa.',
    required:'Komá ekolo mpe engumba.', kinshasa:'Komá commune mpe quartier ya Kinshasa.', publicRequired:'Komá adresse to elembo oyo ekosalisa bakiliya liboso ya kolakisa esika na bato.', coordinates:'Komá latitude mpe longitude ya malamu elongo.',
  },
  sw: {
    country:'Nchi', countryChoice:'Jamhuri ya Kidemokrasia ya Kongo', city:'Jiji', commune:'Manispaa', quartier:'Mtaa', avenue:'Barabara', number:'Namba ya kiwanja', landmark:'Alama ya mahali kwa umma',
    address:'Anwani inayoonyeshwa kwa wateja', visibility:'Uonekano wa anwani', show:'Onyesha anwani yangu kwa wateja', broad:'Onyesha eneo la huduma pekee',
    publicHint:'Anwani na alama hii zinaweza kuonekana kwenye ukurasa wa umma baada ya kuchapishwa.', broadHint:'Jiji na eneo pekee vitaonekana. Usiweke anwani ya nyumbani kama alama ya umma. Kuchukua chakula hakupatikani bila eneo la kuchukua lililothibitishwa kwa umma.',
    operational:'Anwani ya kazi', operationalHint:'Barabara, namba na sehemu ya ramani hubaki binafsi. Haviwekwi kwenye anwani ya umma kiotomatiki.',
    map:'Sehemu kwenye ramani (hiari)', latitude:'Latitudo', longitude:'Longitudo', preview:'Onyesha ramani', mapHint:'Weka viwianishi ikiwa unavijua. Ufikiaji wa GPS hauombwi. Kufungua ramani hutuma sehemu hiyo kwa OpenStreetMap.',
    consent:'Nathibitisha kuwa anwani hii inaweza kuonyeshwa hadharani baada ya kuchapishwa.', zone:'Saa za eneo zilizokokotolewa', unresolved:'Saa za eneo hazijapatikana. Rasimu inabaki binafsi; chagua jiji linalotambulika kabla ya kuchapisha.',
    required:'Weka nchi na jiji.', kinshasa:'Weka manispaa na mtaa wa Kinshasa.', publicRequired:'Weka anwani au alama inayosaidia wateja kabla ya kuonyesha mahali hadharani.', coordinates:'Weka latitudo na longitudo sahihi kwa pamoja.',
  },
} as const;

export function restaurantZone(country:string,city:string):string|null {
  if(country!=='CD')return null;
  const name=city.trim().toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(['kinshasa','matadi'].includes(name))return 'Africa/Kinshasa';
  if(['lubumbashi','goma','bukavu','kisangani'].includes(name))return 'Africa/Lubumbashi';
  return null;
}
