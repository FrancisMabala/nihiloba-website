import type {PublicProfileLocale} from "./public-profile-copy";

export const publicProfileNoticeCopy = {
  en: {title: "Improve your public profile", action: "Complete my public profile", dismiss: "Dismiss reminder"},
  fr: {title: "Améliorez votre profil public", action: "Compléter mon profil public", dismiss: "Masquer le rappel"},
  ln: {title: "Bongisá profil na yo ya bato nyonso", action: "Tondisá profil na ngai", dismiss: "Bombá bokundoli"},
  sw: {title: "Boresha wasifu wako wa umma", action: "Kamilisha wasifu wangu wa umma", dismiss: "Ficha kikumbusho"},
} satisfies Record<PublicProfileLocale, {title: string; action: string; dismiss: string}>;
