import type { DiscoveryLocale } from "./discovery-copy";

const headings = {
  fr: {
    apartments: "Location de logements en RDC | SHIDA",
    hotels: "Hôtels en RDC | SHIDA",
    meda: "Transport et envoi de colis en RDC | SHIDA Meda",
    hub: "SHIDA en RDC – Emplois, services et commerces",
    jobs: "Offres d’emploi à Kinshasa et en RDC | SHIDA",
    services: "Trouver un professionnel en RDC | SHIDA Services",
    wenze: "Acheter et vendre en ligne en RDC | SHIDA Wenze",
    restaurants: "Restaurants et malewa en RDC | SHIDA",
  },
  en: {
    apartments: "Homes for rent in the DRC | SHIDA",
    hotels: "Hotels in the DRC | SHIDA",
    meda: "Parcel transport and luggage space in the DRC | SHIDA Meda",
    hub: "SHIDA in the DRC – Jobs, services and local shops",
    jobs: "Jobs in Kinshasa and across the DRC | SHIDA",
    services: "Find a professional in the DRC | SHIDA Services",
    wenze: "Buy and sell online in the DRC | SHIDA Wenze",
    restaurants: "Restaurants and malewa in the DRC | SHIDA",
  },
  ln: {
    apartments: "Bandako ya kofutela na RDC | SHIDA",
    hotels: "Baotɛlɛ na RDC | SHIDA",
    meda: "Tindá colis na RDC | SHIDA Meda",
    hub: "SHIDA na RDC – Misala, misala ya mabɔkɔ mpe bazando",
    jobs: "Luká mosala na Kinshasa mpe na RDC | SHIDA",
    services: "Luká moto ya mosala na RDC | SHIDA Services",
    wenze: "Sombá mpe teká na internet na RDC | SHIDA Wenze",
    restaurants: "Baresitora mpe malewa na RDC | SHIDA",
  },
  sw: {
    apartments: "Nyumba za kupanga nchini DRC | SHIDA",
    hotels: "Hoteli nchini DRC | SHIDA",
    meda: "Usafiri na kutuma vifurushi nchini DRC | SHIDA Meda",
    hub: "SHIDA nchini DRC – Kazi, huduma na maduka",
    jobs: "Nafasi za kazi Kinshasa na kote nchini DRC | SHIDA",
    services: "Tafuta mtaalamu nchini DRC | SHIDA Services",
    wenze: "Nunua na uuze mtandaoni nchini DRC | SHIDA Wenze",
    restaurants: "Migahawa na malewa nchini DRC | SHIDA",
  },
};

export function searchTitle(locale: DiscoveryLocale, market: keyof typeof headings.en) {
  return headings[locale][market];
}

export function publicSummary(...parts: (string | null | undefined)[]) {
  const value = parts.filter(Boolean).join(" · ").replace(/\s+/g, " ").trim();
  return value.length > 165 ? value.slice(0, 162).replace(/\s+\S*$/, "") + "…" : value;
}
