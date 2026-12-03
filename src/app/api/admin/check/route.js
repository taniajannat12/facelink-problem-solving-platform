
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

export async function GET() {
  try {
    // Verify logged-in session
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    // Find actual user from MongoDB
    const db = client.db("facelink");

    const user = await db.collection("user").findOne({
      email: session.user.email,
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: "User not found." },
        { status: 404 }
      );
    }

    // Check administrator role directly from database
    if (user.role?.trim() !== "admin") {
      return NextResponse.json(
        {
          success: false,
          message: "Access denied. Only administrators can login here.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Administrator verified successfully.",
    });

  } catch (error) {
    console.error("ADMIN CHECK ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Admin verification failed.",
      },
      { status: 500 }
    );
  }
}
