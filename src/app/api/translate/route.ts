import { limitiraj } from "@/lib/rateLimit";
import { NextRequest, NextResponse } from "next/server";
import { autoTranslate, translateHTML } from "@/lib/translate";
import { type Locale } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  { const lim = limitiraj(request, "translate", 60, 10 * 60 * 1000); if (lim) return lim; }
  try {
    // Samo za prijavljene korisnike i sa ogranicenom duzinom (javni prevod je trosio tudje besplatne servise)
    const korisnik = await getCurrentUser();
    if (!korisnik) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json();
    if (String(body?.text ?? body?.html ?? "").length > 20000) {
      return NextResponse.json({ error: "Text too long" }, { status: 413 });
    }
    const { text, html, sourceLocale = "en" } = body;

    if (!text && !html) {
      return NextResponse.json(
        { error: "Text or HTML is required" },
        { status: 400 }
      );
    }

    let translations: Record<Locale, string>;

    if (html) {
      translations = await translateHTML(html, sourceLocale as Locale);
    } else {
      translations = await autoTranslate(text, sourceLocale as Locale);
    }

    return NextResponse.json({ translations });
  } catch (error: any) {
    console.error("Translation API error:", error);
    return NextResponse.json(
      { error: error.message || "Translation failed" },
      { status: 500 }
    );
  }
}
