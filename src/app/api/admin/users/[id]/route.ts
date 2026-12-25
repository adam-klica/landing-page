import { NextRequest, NextResponse } from "next/server";
import { getCollection } from "@/lib/db";
import { requireAdmin, authErrorResponse } from "@/lib/auth";
import { ObjectId } from "mongodb";
import { invalidateUser } from "@/lib/userCache";

const VALID_ROLES = ["user", "editor", "moderator", "admin"];

// PUT - Update user (role change)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const admin = await requireAdmin();

    // Handle params as Promise (Next.js 16) or direct object
    const resolvedParams = params instanceof Promise ? await params : params;
    if (!ObjectId.isValid(resolvedParams.id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    const body = await request.json();
    const collection = await getCollection("users");

    const update: any = {
      updatedAt: new Date(),
    };

    if (body.role) {
      if (!VALID_ROLES.includes(body.role)) {
        return NextResponse.json({ error: "Invalid role" }, { status: 400 });
      }
      // Admin ne smije sam sebi oduzeti admin ulogu (zakljucavanje)
      if (resolvedParams.id === admin.userId && body.role !== "admin") {
        return NextResponse.json({ error: "You cannot remove your own admin role" }, { status: 400 });
      }
      update.role = body.role;
    }

    const result = await collection.updateOne(
      { _id: new ObjectId(resolvedParams.id) },
      { $set: update }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    invalidateUser(resolvedParams.id);

    const updated = await collection.findOne({
      _id: new ObjectId(resolvedParams.id),
    });

    return NextResponse.json({
      user: {
        _id: updated!._id.toString(),
        username: updated!.username,
        email: updated!.email,
        role: updated!.role,
        displayName: updated!.displayName || updated!.username,
      },
    });
  } catch (error: any) {
    const authErr = authErrorResponse(error);
    if (authErr) return authErr;
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

// DELETE - Delete user
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const admin = await requireAdmin();

    // Handle params as Promise (Next.js 16) or direct object
    const resolvedParams = params instanceof Promise ? await params : params;
    if (!ObjectId.isValid(resolvedParams.id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }
    if (resolvedParams.id === admin.userId) {
      return NextResponse.json({ error: "You cannot delete your own account" }, { status: 400 });
    }

    const collection = await getCollection("users");
    const result = await collection.deleteOne({
      _id: new ObjectId(resolvedParams.id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    invalidateUser(resolvedParams.id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    const authErr = authErrorResponse(error);
    if (authErr) return authErr;
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
