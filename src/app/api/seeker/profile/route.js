
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

const db = client.db("facelink");
const profiles = db.collection("seekerProfiles");

const defaultProfile = {
  location: "",
  bio: "",
  about: "",
  interests: [],
};

async function getLoggedInSeeker() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return { error: "Please login first.", status: 401 };
  }

  if (session.user.accountType !== "seeker") {
    return {
      error: "Only seeker accounts can access this profile.",
      status: 403,
    };
  }

  return { user: session.user };
}

function formatJoined(createdAt) {
  if (!createdAt) return "Recently joined";

  return new Date(createdAt).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export async function GET() {
  try {
    const result = await getLoggedInSeeker();

    if (result.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    const user = result.user;

    const savedProfile = await profiles.findOne({
      userId: user.id,
    });

    const profile = {
      id: user.id,
      name: user.name || "",
      email: user.email || "",
      role: "Seeker",
      joined: formatJoined(user.createdAt),
      ...defaultProfile,
      ...(savedProfile || {}),
    };

    // Identity information always comes from Better Auth.
    profile.id = user.id;
    profile.name = user.name || "";
    profile.email = user.email || "";
    profile.role = "Seeker";
    profile.joined = formatJoined(user.createdAt);

    return NextResponse.json(
      {
        success: true,
        profile,
        stats: {
          totalProblems: 0,
          solvedProblems: 0,
          connections: 0,
        },
        problems: [],
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Seeker Profile GET Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load seeker profile.",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const result = await getLoggedInSeeker();

    if (result.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    const user = result.user;
    const body = await request.json();

    const { location, bio, about, interests } = body;

    if (
      (location !== undefined && typeof location !== "string") ||
      (bio !== undefined && typeof bio !== "string") ||
      (about !== undefined && typeof about !== "string") ||
      (interests !== undefined &&
        (!Array.isArray(interests) ||
          !interests.every((item) => typeof item === "string")))
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid profile data.",
        },
        { status: 400 }
      );
    }

    const updateData = {
      updatedAt: new Date(),
    };

    if (location !== undefined) {
      updateData.location = location.trim();
    }

    if (bio !== undefined) {
      updateData.bio = bio.trim();
    }

    if (about !== undefined) {
      updateData.about = about.trim();
    }

    if (interests !== undefined) {
      updateData.interests = interests
        .map((item) => item.trim())
        .filter(Boolean);
    }

    await profiles.updateOne(
      { userId: user.id },
      {
        $set: updateData,
        $setOnInsert: {
          userId: user.id,
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    const savedProfile = await profiles.findOne({
      userId: user.id,
    });

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully.",
      profile: {
        id: user.id,
        name: user.name || "",
        email: user.email || "",
        role: "Seeker",
        joined: formatJoined(user.createdAt),
        ...defaultProfile,
        ...savedProfile,
      },
    });
  } catch (error) {
    console.error("Seeker Profile PUT Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update seeker profile.",
      },
      { status: 500 }
    );
  }
}
