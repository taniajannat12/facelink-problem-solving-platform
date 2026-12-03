
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";

import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

export async function POST(request, { params }) {
  try {
    const { problemId } = await params;

    if (!ObjectId.isValid(problemId)) {
      return NextResponse.json(
        { success: false, message: "Invalid problem ID." },
        { status: 400 }
      );
    }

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
    const db = client.db("facelink");

    const result = await db.collection("problems").updateOne(
      {
        _id: new ObjectId(problemId),
        seekerId: session.user.id,
        status: "Solution Submitted",
        finalSolution: { $exists: true, $ne: "" },
      },
      {
        $set: {
          status: "Completed",
          solutionConfirmedAt: new Date(),
          updatedAt: new Date(),
        },
      }
    );

    if (result.modifiedCount === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Problem not found or solution cannot be confirmed.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Solution confirmed. Problem completed.",
    });
  } catch (error) {
    console.error("Solution confirmation error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error." },
      { status: 500 }
    );
  }
}
