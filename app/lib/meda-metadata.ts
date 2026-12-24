import type { Metadata } from "next";
import { discoveryPath, discoveryLocales, type DiscoveryLocale } from "./discovery-copy";
import { medaCopy } from "./meda-copy";
import { searchTitle } from "./marketplace-search";

export function medaMetadata(locale: DiscoveryLocale): Metadata {
  const title = searchTitle(locale, "meda"), description = medaCopy[locale].description;
  const path = (language: DiscoveryLocale) => discoveryPath(language,"/shida/meda/");
  const languages = Object.fromEntries(discoveryLocales.map(language => [language,path(language)]));
  return {title, description, alternates:{canonical:path(locale), languages:{...languages,"x-default":path("en")}},
    openGraph:{title, description, url:path(locale)}};
}
