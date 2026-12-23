import type { Metadata } from "next";
import { locales, localeHreflang, type Locale } from "@/lib/i18n";

export const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "https://southadriaticskills.org";
export const OG_IMAGE = {
  url: `${BASE_URL}/wp-content/uploads/2025/09/00ad0771c445ce2057c0b8cf1fc2e6dd9b6d84b8-scaled.webp`,
  width: 800,
  height: 600,
  alt: "Adriatic Blue Growth Cluster",
};

const NASLOVI: Record<string, Record<Locale, string>> = {
  about: { en: "About", me: "O nama", it: "Chi siamo", sq: "Rreth nesh" },
  contact: { en: "Contact", me: "Kontakt", it: "Contatti", sq: "Kontakt" },
  terms: { en: "Terms & Privacy", me: "Uslovi i privatnost", it: "Termini e privacy", sq: "Kushtet dhe privatësia" },
};
const OPISI: Record<Locale, string> = {
  en: "Adriatic Blue Growth Cluster: connecting maritime professionals, researchers and organizations across the Adriatic region.",
  me: "Adriatic Blue Growth Cluster: povezivanje pomorskih profesionalaca, istraživača i organizacija na Jadranu.",
  it: "Adriatic Blue Growth Cluster: collegamento di professionisti marittimi, ricercatori e organizzazioni nell'Adriatico.",
  sq: "Adriatic Blue Growth Cluster: lidhja e profesionistëve detarë, studiuesve dhe organizatave në Adriatik.",
};

export async function metaStranice(params: Promise<{ locale: string }>, kljuc: "about" | "contact" | "terms"): Promise<Metadata> {
  const { locale: loc } = await params;
  const locale = (locales as readonly string[]).includes(loc) ? (loc as Locale) : "en";
  const title = NASLOVI[kljuc][locale];
  const description = OPISI[locale];
  const languages: Record<string, string> = {};
  for (const l of locales) languages[localeHreflang[l]] = `${BASE_URL}/${l}/${kljuc}`;
  return {
    title,
    description,
    alternates: { canonical: `${BASE_URL}/${locale}/${kljuc}`, languages },
    openGraph: { title, description, url: `${BASE_URL}/${locale}/${kljuc}`, images: [OG_IMAGE] },
  };
}
