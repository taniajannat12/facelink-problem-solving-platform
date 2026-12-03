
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

    const body = await request.json();
    const solution = body.solution?.trim();

    if (!solution) {
      return NextResponse.json(
        { success: false, message: "Solution cannot be empty." },
        { status: 400 }
      );
    }

    await client.connect();
    const db = client.db("facelink");

    const problem = await db.collection("problems").findOne({
      _id: new ObjectId(problemId),
    });

    if (!problem) {
      return NextResponse.json(
        { success: false, message: "Problem not found." },
        { status: 404 }
      );
    }

    if (String(problem.solverId) !== String(session.user.id)) {
      return NextResponse.json(
        { success: false, message: "Only the assigned solver can submit a solution." },
        { status: 403 }
      );
    }

    if (!["Accepted", "In Progress"].includes(problem.status)) {
      return NextResponse.json(
        { success: false, message: "This problem cannot accept a solution now." },
        { status: 400 }
      );
    }

    await db.collection("problems").updateOne(
      {
        _id: new ObjectId(problemId),
        solverId: session.user.id,
        status: { $in: ["Accepted", "In Progress"] },
      },
      {
        $set: {
          finalSolution: solution,
          solutionSubmittedAt: new Date(),
          status: "Solution Submitted",
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json({
      success: true,
      message: "Final solution submitted successfully.",
    });
  } catch (error) {
    console.error("Solution submission error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error." },
      { status: 500 }
    );
  }
}
