// Mali kes u memoriji procesa: isti upit prema bazi se ne ponavlja za svaku posjetu.
// - TTL u ms; paralelni zahtjevi za isti kljuc dijele jedan upit (nema navale na bazu)
// - rezultat se ne kesira ako ga `valjan` odbije (npr. prazna lista poslije greske baze)
type Unos = { istice: number; vrijednost: unknown };

const store: Map<string, Unos> = (globalThis as any).__ttlStore ?? new Map();
const u_toku: Map<string, Promise<unknown>> = (globalThis as any).__ttlUToku ?? new Map();
(globalThis as any).__ttlStore = store;
(globalThis as any).__ttlUToku = u_toku;

const MAX_UNOSA = 200;

export async function kesirano<T>(
  kljuc: string,
  ttlMs: number,
  ucitaj: () => Promise<T>,
  valjan: (v: T) => boolean = () => true
): Promise<T> {
  const sad = Date.now();
  const unos = store.get(kljuc);
  if (unos && unos.istice > sad) return unos.vrijednost as T;

  const postojeci = u_toku.get(kljuc);
  if (postojeci) return postojeci as Promise<T>;

  const obecanje = (async () => {
    try {
      const v = await ucitaj();
      if (valjan(v)) {
        if (store.size >= MAX_UNOSA) store.clear();
        store.set(kljuc, { istice: Date.now() + ttlMs, vrijednost: v });
      } else if (unos) {
        // svjez upit nije valjan: bolje stari podatak nego prazna strana
        return unos.vrijednost as T;
      }
      return v;
    } finally {
      u_toku.delete(kljuc);
    }
  })();
  u_toku.set(kljuc, obecanje);
  return obecanje;
}
