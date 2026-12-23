"use client";

import { useEffect } from "react";

// Postavlja <html lang> prema jeziku stranice (korijenski layout je isti za sve jezike).
export function LangSetter({ locale }: { locale: string }) {
  useEffect(() => {
    const map: Record<string, string> = { me: "sr-Latn-ME", en: "en", it: "it", sq: "sq" };
    document.documentElement.lang = map[locale] || locale;
  }, [locale]);
  return null;
}
