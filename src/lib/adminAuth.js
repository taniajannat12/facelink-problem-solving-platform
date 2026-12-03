
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

export async function verifyAdmin() {
  try {
    // Check Better Auth session
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.email) {
      return {
        authorized: false,
        response: NextResponse.json(
          {
            success: false,
            message: "Please login first.",
          },
          { status: 401 }
        ),
      };
    }

    // Check actual role from MongoDB
    const db = client.db("facelink");

    const user = await db.collection("user").findOne({
      email: session.user.email,
    });

    if (!user || user.role?.trim() !== "admin") {
      return {
        authorized: false,
        response: NextResponse.json(
          {
            success: false,
            message: "Access denied. Admin only.",
          },
          { status: 403 }
        ),
      };
    }

    return {
      authorized: true,
      user,
    };
  } catch (error) {
    console.error("VERIFY ADMIN ERROR:", error);

    return {
      authorized: false,
      response: NextResponse.json(
        {
          success: false,
          message: "Authentication failed.",
        },
        { status: 500 }
      ),
    };
  }
}
