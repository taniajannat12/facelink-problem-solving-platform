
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
        { success: false, message: "Only solvers can accept requests." },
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

    const solverId = String(session.user.id);
    const solverIds = [solverId];

    if (ObjectId.isValid(solverId)) {
      solverIds.push(new ObjectId(solverId));
    }

    const result = await problems.updateOne(
      {
        _id: new ObjectId(id),
        solutionPath: "human",
        status: "Pending",
        $or: [
          { solverId: { $in: [null, ""] } },
          { solverId: { $in: solverIds } },
        ],
      },
      {
        $set: {
          solverId,
          solverName: session.user.name || "Solver",
          status: "Accepted",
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

    const problem = await problems.findOne({
      _id: new ObjectId(id),
    });

    return NextResponse.json({
      success: true,
      message: "Problem request accepted successfully.",
      problem: {
        _id: problem._id.toString(),
        title: problem.title,
        seekerId: problem.seekerId,
        solverId: problem.solverId,
        status: problem.status,
      },
    });
  } catch (error) {
    console.error("Accept problem error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to accept request." },
      { status: 500 }
    );
  }
}
