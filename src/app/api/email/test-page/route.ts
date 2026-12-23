// Ugaseno u produkciji (01.12.2026): javni GET je slao probni mejl sa naloga sajta.
export async function GET() {
  return new Response("Not found", { status: 404 });
}
