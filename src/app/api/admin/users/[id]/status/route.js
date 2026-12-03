
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { verifyAdmin } from "@/lib/adminAuth";
import client from "@/lib/mongodb";

export async function PATCH(request, { params }) {
  try {
    const admin = await verifyAdmin();

    if (!admin.authorized) {
      return admin.response;
    }

    const { id } = await params;
    const body = await request.json();

    if (!["Active", "Inactive"].includes(body.status)) {
      return NextResponse.json(
        { success: false, message: "Invalid user status." },
        { status: 400 }
      );
    }

    const db = client.db("facelink");
    const users = db.collection("user");

    const filter = ObjectId.isValid(id)
      ? { $or: [{ id }, { _id: new ObjectId(id) }] }
      : { id };

    const targetUser = await users.findOne(filter);

    if (!targetUser) {
      return NextResponse.json(
        { success: false, message: "User not found." },
        { status: 404 }
      );
    }

    // Never allow an admin to deactivate their own account
    if (
      String(targetUser.email).toLowerCase() ===
      String(admin.user.email).toLowerCase()
    ) {
      return NextResponse.json(
        { success: false, message: "You cannot deactivate your own account." },
        { status: 403 }
      );
    }

    // Protect other administrators
    if (targetUser.role === "admin") {
      return NextResponse.json(
        { success: false, message: "Administrator accounts cannot be changed here." },
        { status: 403 }
      );
    }

    const inactive = body.status === "Inactive";

    await users.updateOne(filter, {
      $set: {
        status: body.status,
        banned: inactive,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: `User ${inactive ? "deactivated" : "activated"} successfully.`,
      user: {
        id,
        status: body.status,
      },
    });
  } catch (error) {
    console.error("Update User Status Error:", error);

    return NextResponse.json(
      { success: false, message: "Could not update user status." },
      { status: 500 }
    );
  }
}
