
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";

import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

export async function POST(request, { params }) {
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

    if (session.user.accountType?.toLowerCase() !== "solver") {
      return NextResponse.json(
        { success: false, message: "Only solvers can reject requests." },
        { status: 403 }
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
    const problems = db.collection("problems");

    const result = await problems.updateOne(
      {
        _id: new ObjectId(id),
        solutionPath: "human",
        status: "Pending",
      },
      {
        $addToSet: {
          rejectedSolverIds: session.user.id,
        },
        $set: {
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "This request is no longer available.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Problem request rejected successfully.",
    });
  } catch (error) {
    console.error("Reject problem error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to reject request." },
      { status: 500 }
    );
  }
}
