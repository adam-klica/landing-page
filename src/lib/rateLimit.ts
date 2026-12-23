import { NextRequest, NextResponse } from "next/server";

// Ogranicenje broja zahtjeva po IP adresi (u memoriji procesa; 4 procesa => stvarna granica je do 4x veca).
// Vraca NextResponse 429 kad je granica prekoracena, inace null.
type Unos = { n: number; istice: number };
const store: Map<string, Unos> = (globalThis as any).__rateLimitStore ?? new Map();
(globalThis as any).__rateLimitStore = store;

export function limitiraj(req: NextRequest, naziv: string, max: number, prozorMs: number): NextResponse | null {
  const ip =
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "nepoznat";
  const kljuc = `${naziv}:${ip}`;
  const sad = Date.now();

  if (store.size > 5000) {
    for (const [k, v] of store) if (v.istice < sad) store.delete(k);
    if (store.size > 5000) store.clear();
  }

  const u = store.get(kljuc);
  if (!u || u.istice < sad) {
    store.set(kljuc, { n: 1, istice: sad + prozorMs });
    return null;
  }
  u.n += 1;
  if (u.n > max) {
    const cekaj = Math.max(1, Math.ceil((u.istice - sad) / 1000));
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(cekaj) } }
    );
  }
  return null;
}
