// Ugaseno u produkciji (01.12.2026): javni dijagnosticki endpoint otkrivao je konfiguraciju slanja mejlova.
export async function GET() {
  return new Response("Not found", { status: 404 });
}
