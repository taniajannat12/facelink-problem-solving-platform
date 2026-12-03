
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import client from "@/lib/mongodb";
import { verifyAdmin } from "@/lib/adminAuth";

export async function GET() {
  try {
    const admin = await verifyAdmin();

    if (!admin.authorized) {
      return admin.response;
    }

    const db = client.db("facelink");

    const usersCollection = db.collection("user");
    const problemsCollection = db.collection("problems");

    const [
      totalUsers,
      totalSeekers,
      totalSolvers,
      totalProblems,
      solvedProblems,
      pendingProblems,
      inProgressProblems,
      users,
      problems,
      completedProblems,
    ] = await Promise.all([
      usersCollection.countDocuments(),
      usersCollection.countDocuments({ accountType: "seeker" }),
      usersCollection.countDocuments({ accountType: "solver" }),
      problemsCollection.countDocuments(),
      problemsCollection.countDocuments({ status: "Completed" }),
      problemsCollection.countDocuments({ status: "Pending" }),
      problemsCollection.countDocuments({ status: "In Progress" }),
      usersCollection.find({}).sort({ createdAt: -1 }).limit(5).toArray(),
      problemsCollection.find({}).sort({ createdAt: -1 }).limit(5).toArray(),
      problemsCollection.find({ status: "Completed" }).toArray(),
    ]);

    const solverCounts = {};

    completedProblems.forEach((problem) => {
      if (!problem.solverId) return;

      const id = String(problem.solverId);
      solverCounts[id] = (solverCounts[id] || 0) + 1;
    });

    const solverIds = Object.keys(solverCounts);

    const solverObjectIds = solverIds
      .filter((id) => ObjectId.isValid(id))
      .map((id) => new ObjectId(id));

    const solverUsers = solverIds.length
      ? await usersCollection.find({
          $or: [
            { id: { $in: solverIds } },
            { _id: { $in: solverObjectIds } },
          ],
        }).toArray()
      : [];

    const topSolvers = solverIds
      .map((id) => {
        const solver = solverUsers.find(
          (user) =>
            String(user.id) === id || String(user._id) === id
        );

        return {
          id,
          name: solver?.name || "Unknown Solver",
          role: "Solver",
          solved: solverCounts[id],
        };
      })
      .sort((a, b) => b.solved - a.solved)
      .slice(0, 5);

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers,
        totalSeekers,
        totalSolvers,
        totalProblems,
        solvedProblems,
        pendingProblems,
        inProgressProblems,
      },
      recentUsers: users.map((user) => ({
        id: String(user._id),
        name: user.name || "Unknown",
        email: user.email || "",
        role: user.accountType || "user",
        status: user.banned ? "Inactive" : "Active",
      })),
      recentProblems: problems.map((problem) => ({
        id: String(problem._id),
        title: problem.title || "Untitled Problem",
        technology: problem.category || "General",
        seeker: problem.seekerName || "Unknown",
        status: problem.status || "Pending",
        date: problem.createdAt,
      })),
      topSolvers,
    });
  } catch (error) {
    console.error("Admin Dashboard Error:", error);

    return NextResponse.json(
      { success: false, message: "Could not load dashboard data." },
      { status: 500 }
    );
  }
}
