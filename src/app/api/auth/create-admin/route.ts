// Ugaseno u produkciji (01.12.2026): javna ruta je pravila admin/admin nalog kad admina nema.
export async function POST() {
  return new Response("Not found", { status: 404 });
}
