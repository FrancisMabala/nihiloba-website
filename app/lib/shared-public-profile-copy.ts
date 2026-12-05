import type {PublicProfileLocale} from "./public-profile-copy";

const en = {
  seller: "Individual seller", buyer: "Buyer", publisher: "Member", viewSeller: "View seller profile",
  available: "Available articles", availableOne: "available article", availableMany: "available articles", empty: "No articles are currently available.", back: "Back to Wenze", next: "Next articles",
  report: "Report profile", reason: "Reason", message: "What happened?", send: "Submit report", cancel: "Cancel",
  abusive_name: "Abusive name", impersonation: "Impersonation", inappropriate_image: "Inappropriate photo",
  submitted: "Report submitted", failed: "Could not submit the report. Check that the profile is still available and try again.",
};
type Copy = Record<keyof typeof en, string>;
export const sharedProfileCopy: Record<PublicProfileLocale, Copy> = {
  en,
  fr: {
    seller: "Vendeur particulier", buyer: "Acheteur", publisher: "Membre", viewSeller: "Voir le profil du vendeur",
    available: "Articles disponibles", availableOne: "article disponible", availableMany: "articles disponibles", empty: "Aucun article disponible pour le moment.", back: "Retour à Wenze", next: "Articles suivants",
    report: "Signaler le profil", reason: "Motif", message: "Que s’est-il passé ?", send: "Envoyer le signalement", cancel: "Annuler",
    abusive_name: "Nom offensant", impersonation: "Usurpation d’identité", inappropriate_image: "Photo inappropriée",
    submitted: "Signalement envoyé", failed: "Le signalement n’a pas été envoyé. Vérifiez que le profil est toujours disponible, puis réessayez.",
  },
  ln: {
    seller: "Motɛki ya ye moko", buyer: "Mosombi", publisher: "Membre", viewSeller: "Talá profil ya motɛki",
    available: "Biloko oyo ezali", availableOne: "eloko ezali", availableMany: "biloko ezali", empty: "Eloko ezali te sikoyo.", back: "Zongá na Wenze", next: "Biloko oyo elandi",
    report: "Yebisá likambo na profil", reason: "Ntina", message: "Nini esalemaki?", send: "Tindá liyebisi", cancel: "Tiká",
    abusive_name: "Nkombo ya kofinga", impersonation: "Komikómisa moto mosusu", inappropriate_image: "Fɔtɔ oyo ebongi te",
    submitted: "Liyebisi etindami", failed: "Liyebisi etindami te. Talá soki profil ezali naino mpe meká lisusu.",
  },
  sw: {
    seller: "Muuzaji binafsi", buyer: "Mnunuzi", publisher: "Mwanachama", viewSeller: "Tazama wasifu wa muuzaji",
    available: "Bidhaa zinazopatikana", availableOne: "bidhaa inayopatikana", availableMany: "bidhaa zinazopatikana", empty: "Hakuna bidhaa zinazopatikana kwa sasa.", back: "Rudi Wenze", next: "Bidhaa zinazofuata",
    report: "Ripoti wasifu", reason: "Sababu", message: "Nini kilitokea?", send: "Tuma ripoti", cancel: "Ghairi",
    abusive_name: "Jina la matusi", impersonation: "Kujifanya mtu mwingine", inappropriate_image: "Picha isiyofaa",
    submitted: "Ripoti imetumwa", failed: "Ripoti haikutumwa. Hakikisha wasifu bado unapatikana kisha ujaribu tena.",
  },
};
