import type { Metadata } from "next";
import { discoveryPath, discoveryLocales, type DiscoveryLocale } from "./discovery-copy";

export function outsideJobPages(page: number, last: number) {
  return page > 1 && page > last;
}

export type Search = Record<string, string | string[] | undefined>;
export function jobCollectionMetadata(base: Metadata, locale: DiscoveryLocale, raw: Search): Metadata {
  const page = typeof raw.page === "string" && /^[1-9]\d{0,5}$/.test(raw.page) ? Number(raw.page) : 1;
  const filtered = Object.keys(raw).some(key => key !== "page" && !/^utm_(source|medium|campaign|content|term)$/.test(key));
  const invalid = raw.page !== undefined && (raw.page !== String(page) || page > 100000);
  const suffix = !filtered && !invalid && page > 1 ? `?page=${page}` : "";
  const path = (language: DiscoveryLocale) => discoveryPath(language, "/shida/emplois/") + suffix;
  const canonical = path(locale);
  const languages = Object.fromEntries(discoveryLocales.map(language => [language, path(language)]));
  return {
    ...base,
    ...(filtered || invalid ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical, languages: { ...languages, "x-default": path("en") } },
    openGraph: { ...base.openGraph, url: canonical },
  };
}

export function collectionMetadata(base: Metadata, raw: Search): Metadata {
  return Object.keys(raw).some(key => !/^utm_(source|medium|campaign|content|term)$/.test(key))
    ? {...base, robots: {index: false, follow: true}}
    : base;
}
