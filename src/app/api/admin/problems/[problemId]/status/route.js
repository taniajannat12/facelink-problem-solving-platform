
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { verifyAdmin } from "@/lib/adminAuth";
import client from "@/lib/mongodb";

const STATUS_OPTIONS = [
  "Pending",
  "Accepted",
  "In Progress",
  "Solution Submitted",
  "Completed",
];

export async function PATCH(request, { params }) {
  try {
    const admin = await verifyAdmin();

    if (!admin.authorized) {
      return admin.response;
    }

    const { problemId } = await params;
    const { status } = await request.json();

    if (!ObjectId.isValid(problemId)) {
      return NextResponse.json(
        { success: false, message: "Invalid problem ID." },
        { status: 400 }
      );
    }

    if (!STATUS_OPTIONS.includes(status)) {
      return NextResponse.json(
        { success: false, message: "Invalid problem status." },
        { status: 400 }
      );
    }

    const db = client.db("facelink");

    const result = await db.collection("problems").updateOne(
      { _id: new ObjectId(problemId) },
      {
        $set: {
          status,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Problem not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      problem: {
        id: problemId,
        status,
      },
      message: "Problem status updated successfully.",
    });
  } catch (error) {
    console.error("Admin Problem Status Error:", error);

    return NextResponse.json(
      { success: false, message: "Could not update problem status." },
      { status: 500 }
    );
  }
}
