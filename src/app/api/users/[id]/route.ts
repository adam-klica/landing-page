import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ObjectId } from "mongodb";

// Polja koja se nikad ne vracaju klijentu
const SKRIVENA_POLJA = [
  "password",
  "resetPasswordToken",
  "resetPasswordExpiry",
  "resetToken",
  "resetTokenExpiry",
  "phone",
];

// GET - Dohvatanje profila korisnika po ID-u (samo za prijavljene)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const viewer = await getCurrentUser();
    if (!viewer) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    const db = await getDb();
    const user = await db.collection("users").findOne({ _id: new ObjectId(id) });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Calculate status based on last activity
    let status: "online" | "away" | "offline" = "offline";
    if (user.lastActivity) {
      const now = new Date();
      const diff = now.getTime() - new Date(user.lastActivity).getTime();
      const minutesAgo = diff / (1000 * 60);

      if (minutesAgo < 5) {
        status = "online";
      } else if (minutesAgo < 30) {
        status = "away";
      } else {
        status = "offline";
      }
    }

    const sopstveni = viewer.userId === user._id.toString();
    const upravljac = viewer.role === "admin" || viewer.role === "moderator";

    const javni: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(user)) {
      if (SKRIVENA_POLJA.includes(k)) continue;
      // mejl vide samo vlasnik profila i admin/moderator
      if (k === "email" && !sopstveni && !upravljac) continue;
      javni[k] = v;
    }

    return NextResponse.json({ user: { ...javni, status } });
  } catch (error) {
    console.error("Error fetching user:", error);
    return NextResponse.json(
      { error: "Failed to fetch user" },
      { status: 500 }
    );
  }
}
