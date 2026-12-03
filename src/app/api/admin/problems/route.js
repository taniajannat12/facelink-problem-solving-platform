
import { NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/adminAuth";
import client from "@/lib/mongodb";

export async function GET() {
  try {
    const admin = await verifyAdmin();

    if (!admin.authorized) {
      return admin.response;
    }

    const db = client.db("facelink");

    const problems = await db
      .collection("problems")
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({
      success: true,
      problems: problems.map((problem) => ({
        id: String(problem._id),
        title: problem.title || "Untitled Problem",
        seeker: problem.seekerName || "Unknown",
        seekerId: String(problem.seekerId || ""),
        solver: problem.solverName || "Not assigned",
        solverId: String(problem.solverId || ""),
        technology: problem.category || "Not specified",
        description: problem.description || "No description available.",
        status: problem.status || "Pending",
        createdAt: problem.createdAt || null,
        solutionPath: problem.solutionPath || "Not specified",
      })),
    });
  } catch (error) {
    console.error("Admin Problems Error:", error);

    return NextResponse.json(
      { success: false, message: "Could not load problems." },
      { status: 500 }
    );
  }
}
