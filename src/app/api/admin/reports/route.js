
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
      .toArray();

    const users = await db.collection("user").find({}).toArray();

    const totalProblems = problems.length;
    const completed = problems.filter(
      (p) => p.status === "Completed"
    ).length;
    const pending = problems.filter(
      (p) => p.status === "Pending"
    ).length;
    const accepted = problems.filter(
      (p) => p.status === "Accepted"
    ).length;
    const inProgress = problems.filter(
      (p) => p.status === "In Progress"
    ).length;
    const solutionSubmitted = problems.filter(
      (p) => p.status === "Solution Submitted"
    ).length;

    const totalSeekers = users.filter(
      (u) => u.accountType === "seeker"
    ).length;

    const totalSolvers = users.filter(
      (u) => u.accountType === "solver"
    ).length;

    const categoryMap = {};

    problems.forEach((problem) => {
      const category = problem.category || "Other";
      categoryMap[category] = (categoryMap[category] || 0) + 1;
    });

    const categoryBreakdown = Object.entries(categoryMap).map(
      ([name, count]) => ({
        name,
        count,
      })
    );

    const solverMap = {};

    problems.forEach((problem) => {
      if (problem.solverId) {
        const id = String(problem.solverId);

        if (!solverMap[id]) {
          solverMap[id] = {
            solverId: id,
            name: problem.solverName || "Unknown Solver",
            completed: 0,
            total: 0,
          };
        }

        solverMap[id].total += 1;

        if (problem.status === "Completed") {
          solverMap[id].completed += 1;
        }
      }
    });

    const topSolvers = Object.values(solverMap)
      .sort((a, b) => b.completed - a.completed)
      .slice(0, 5);

    const monthlyMap = {};

    problems.forEach((problem) => {
      if (!problem.createdAt) return;

      const date = new Date(problem.createdAt);

      if (Number.isNaN(date.getTime())) return;

      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = {
          month: date.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
          }),
          count: 0,
        };
      }

      monthlyMap[monthKey].count += 1;
    });

    const monthlyTrend = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, value]) => value);

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers: users.length,
        totalSeekers,
        totalSolvers,
        totalProblems,
        completed,
        pending,
        accepted,
        inProgress,
        solutionSubmitted,
      },
      categoryBreakdown,
      topSolvers,
      monthlyTrend,
    });
  } catch (error) {
    console.error("Admin Reports Error:", error);

    return NextResponse.json(
      { success: false, message: "Could not load reports." },
      { status: 500 }
    );
  }
}
