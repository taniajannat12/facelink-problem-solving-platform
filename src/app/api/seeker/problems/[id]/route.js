
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

export async function GET(request, { params }) {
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

    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid problem ID." },
        { status: 400 }
      );
    }

    await client.connect();

    const db = client.db("facelink");

    const problem = await db.collection("problems").findOne({
      _id: new ObjectId(id),
      seekerId: session.user.id,
    });

    if (!problem) {
      return NextResponse.json(
        { success: false, message: "Problem not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      problem: {
        ...problem,
        _id: problem._id.toString(),
      },
    });
  } catch (error) {
    console.error("Problem details error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch problem details." },
      { status: 500 }
    );
  }
}
