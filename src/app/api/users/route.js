
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

export async function GET(request) {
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

    await client.connect();

    const { searchParams } = new URL(request.url);
    const accountType = searchParams.get("accountType");

    const filter = {
      _id: { $ne: session.user.id },
    };

    if (accountType && ["seeker", "solver"].includes(accountType.toLowerCase())) {
      filter.accountType = accountType.toLowerCase();
    }

    const users = await client
      .db("facelink")
      .collection("user")
      .find(filter, {
        projection: {
          name: 1,
          email: 1,
          accountType: 1,
          skills: 1,
        },
      })
      .toArray();

    return NextResponse.json({
      success: true,
      users: users.map((user) => ({
        id: user._id.toString(),
        name: user.name || "User",
        email: user.email || "",
        accountType: user.accountType || "seeker",
        skills: user.skills || "",
      })),
    });
  } catch (error) {
    console.error("Users API error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch users." },
      { status: 500 }
    );
  }
}
