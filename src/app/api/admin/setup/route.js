
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

export async function POST() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    const db = client.db("facelink");
    const usersCollection = db.collection("user");

    const currentUser = await usersCollection.findOne({
      id: session.user.id,
    });

    if (!currentUser) {
      return NextResponse.json(
        { success: false, message: "User account not found." },
        { status: 404 }
      );
    }

    if (currentUser.role === "admin") {
      return NextResponse.json({
        success: true,
        message: "You are already an admin.",
      });
    }

    const adminCount = await usersCollection.countDocuments({
      role: "admin",
    });

    if (adminCount > 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Admin setup has already been completed.",
        },
        { status: 403 }
      );
    }

    await usersCollection.updateOne(
      { _id: currentUser._id, role: { $ne: "admin" } },
      {
        $set: {
          role: "admin",
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json({
      success: true,
      message: "Admin account created successfully.",
    });
  } catch (error) {
    console.error("Admin Setup Error:", error);

    return NextResponse.json(
      { success: false, message: "Admin setup failed." },
      { status: 500 }
    );
  }
}
