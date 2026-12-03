
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export async function GET() {
  try {
    // Get logged-in user's session
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    // Check login
    if (!session?.user) {
      return NextResponse.json(
        {
          success: false,
          message: "Please login first.",
        },
        { status: 401 }
      );
    }

    const user = session.user;

    // Check account type
    if (user.accountType !== "solver") {
      return NextResponse.json(
        {
          success: false,
          message: "Only solver accounts can access this profile.",
        },
        { status: 403 }
      );
    }

    // Dynamic profile data
    const profile = {
      id: user.id,
      name: user.name || "Solver",
      email: user.email || "",
      role: "Solver",

      title: "Full Stack Developer · Web Problem Solver",
      verified: false,
      available: true,
      about: "",
      skills: [],

      problemsSolved: 0,
      satisfaction: 0,
      fullySatisfied: 0,
      satisfied: 0,
      partial: 0,
      peopleHelped: 0,

      joined: user.createdAt
        ? new Date(user.createdAt).toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })
        : "Recently joined",
    };

    return NextResponse.json({
      success: true,
      profile,
      problems: [],
    });
  } catch (error) {
    console.error("Solver Profile API Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load solver profile.",
      },
      { status: 500 }
    );
  }
}
