import { limitiraj } from "@/lib/rateLimit";
import { NextRequest, NextResponse } from "next/server";
import { getCollection } from "@/lib/db";

// POST - Track a page visit
// Posjete se skupljaju u memoriji i upisuju u paketima (insertMany) svakih nekoliko sekundi,
// da navala posjetilaca ne pravi po jedan upis u bazu za svaku posjetu.
type Posjeta = {
  visit_date: string;
  page: string;
  referrer: string;
  visitedAt: Date;
  createdAt: Date;
};

const g = globalThis as any;
if (!g.__posjeteBuffer) g.__posjeteBuffer = [] as Posjeta[];
const buffer: Posjeta[] = g.__posjeteBuffer;

const FLUSH_MS = 5000;
const MAX_BUFFER = 500; // ako baza kasni, ne puni memoriju bez kraja

async function flush() {
  if (buffer.length === 0) return;
  const paket = buffer.splice(0, buffer.length);
  try {
    const collection = await getCollection("visitors");
    await collection.insertMany(paket, { ordered: false });
  } catch (error) {
    console.error("Error flushing visitors:", error);
    // vrati paket nazad (do ogranicenja) da se pokusa ponovo
    buffer.unshift(...paket.slice(-MAX_BUFFER));
  }
}

if (!g.__posjeteTimer) {
  g.__posjeteTimer = setInterval(flush, FLUSH_MS);
  g.__posjeteTimer.unref?.();
}

export async function POST(request: NextRequest) {
  { const lim = limitiraj(request, "track", 600, 10 * 60 * 1000); if (lim) return lim; }
  try {
    const body = await request.json();
    const { page, referrer } = body;
    const today = new Date();

    if (buffer.length < MAX_BUFFER) {
      buffer.push({
        visit_date: today.toISOString().split("T")[0],
        page: typeof page === "string" ? page.slice(0, 300) : "/",
        referrer: typeof referrer === "string" ? referrer.slice(0, 500) : "",
        visitedAt: today,
        createdAt: today,
      });
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error tracking visitor:", error);
    // Don't fail the request if tracking fails
    return NextResponse.json({ success: false, error: error.message }, { status: 200 });
  }
}
