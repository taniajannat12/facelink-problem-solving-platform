
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

export async function GET() {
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

    const user = session.user;
    const solverId = String(user.id);

    if (user.accountType?.toLowerCase() !== "solver") {
      return NextResponse.json(
        { success: false, message: "Only solvers can access this dashboard." },
        { status: 403 }
      );
    }

    const solverIds = [solverId];

    if (ObjectId.isValid(solverId)) {
      solverIds.push(new ObjectId(solverId));
    }

    const skills = (user.skills || "")
      .split(",")
      .map((skill) => skill.trim().toLowerCase())
      .filter(Boolean);

    await client.connect();

    const db = client.db("facelink");
    const problemsCollection = db.collection("problems");

    const assignedProblems = await problemsCollection
      .find({ solverId: { $in: solverIds } })
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray();

    const pendingProblems = await problemsCollection
      .find({
        solutionPath: "human",
        status: "Pending",
        rejectedSolverIds: { $ne: solverId },
        $or: [
          { solverId: { $in: [null, ""] } },
          { solverId: { $in: solverIds } },
        ],
      })
      .sort({ createdAt: -1 })
      .toArray();

    const matchedProblems = pendingProblems.filter((problem) => {
      const isAssignedToMe = solverIds.some(
        (id) => String(problem.solverId) === String(id)
      );

      if (isAssignedToMe) return true;

      const category = (problem.category || "").toLowerCase();

      return (
        skills.length > 0 &&
        skills.some(
          (skill) =>
            category.includes(skill) || skill.includes(category)
        )
      );
    });

    const activeStatuses = [
      "Accepted",
      "In Progress",
      "Solution Submitted",
    ];

    const conversations = assignedProblems
      .filter((problem) => activeStatuses.includes(problem.status))
      .map((problem) => ({
        _id: problem._id.toString(),
        title: problem.title,
        seekerName: problem.seekerName || "Problem Seeker",
        category: problem.category || "General",
        description: problem.description || "",
        status: problem.status,
        updatedAt: problem.updatedAt || problem.createdAt,
      }));

    const inProgress = assignedProblems.filter((problem) =>
      activeStatuses.includes(problem.status)
    );

    const solved = assignedProblems.filter(
      (problem) => problem.status === "Completed"
    );

    const recentSolved = solved.slice(0, 3).map((problem) => ({
      _id: problem._id.toString(),
      title: problem.title,
      seeker: problem.seekerName || "Problem Seeker",
      satisfaction: problem.satisfaction || 0,
    }));

    return NextResponse.json({
      success: true,
      solver: {
        id: solverId,
        name: user.name || "Solver",
        email: user.email || "",
        skills: user.skills || "",
      },
      stats: {
        newRequests: matchedProblems.length,
        inProgress: inProgress.length,
        solved: solved.length,
        satisfaction:
          solved.length > 0
            ? Math.round(
                solved.reduce(
                  (total, problem) =>
                    total + (problem.satisfaction || 0),
                  0
                ) / solved.length
              )
            : 0,
      },
      requests: matchedProblems.map((problem) => ({
        _id: problem._id.toString(),
        title: problem.title,
        seeker: problem.seekerName || "Problem Seeker",
        category: problem.category || "General",
        description: problem.description || "",
        time: problem.createdAt,
        status: problem.status,
      })),
      conversations,
      solvedProblems: recentSolved,
    });
  } catch (error) {
    console.error("Solver dashboard error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to load solver dashboard.",
      },
      { status: 500 }
    );
  }
}
