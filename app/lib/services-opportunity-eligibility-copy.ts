import type {ServiceLocale} from "./services-category-experience";

export type OpportunityEligibility = "none" | "unpublished" | "paused";

const copy = {
  fr: {
    none: ["Ajoutez un service pour consulter les demandes disponibles.", "Ajouter un service"],
    unpublished: ["Publiez un service pour consulter les demandes disponibles.", "Mes services"],
    paused: ["Vos services publiés ont les demandes en pause. Réactivez les demandes dans Mes services pour consulter les missions.", "Mes services"],
  },
  en: {
    none: ["Add a service to see available requests.", "Add a service"],
    unpublished: ["Publish a service to see available requests.", "My services"],
    paused: ["Requests are paused for your published services. Resume requests in My services to find work.", "My services"],
  },
  ln: {
    none: ["Bakisa mosala mpo na komona masengi oyo ezali.", "Bakisa mosala"],
    unpublished: ["Bimisa mosala mpo na komona masengi oyo ezali.", "Misala na ngai"],
    paused: ["Masengi ya misala na yo oyo ebimi ekangami. Fungola lisusu masengi na Misala na ngai mpo na koluka mosala.", "Misala na ngai"],
  },
  sw: {
    none: ["Ongeza huduma ili kuona maombi yaliyopo.", "Ongeza huduma"],
    unpublished: ["Chapisha huduma ili kuona maombi yaliyopo.", "Huduma zangu"],
    paused: ["Maombi ya huduma zako zilizochapishwa yamesitishwa. Washa tena maombi katika Huduma zangu ili kupata kazi.", "Huduma zangu"],
  },
} as const;

export function opportunityEligibilityCopy(locale: ServiceLocale, reason: OpportunityEligibility) {
  const [message, action] = copy[locale][reason];
  return {message, action};
}
