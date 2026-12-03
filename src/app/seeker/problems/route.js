
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

export async function POST(request) {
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

    const body = await request.json();

    const { title, description, category, solutionPath, solverId } = body;

    if (
      !title?.trim() ||
      !description?.trim() ||
      !category?.trim() ||
      !solutionPath
    ) {
      return NextResponse.json(
        { success: false, message: "All required fields must be filled." },
        { status: 400 }
      );
    }

    if (title.trim().length > 100 || description.trim().length > 500) {
      return NextResponse.json(
        { success: false, message: "Input length exceeded." },
        { status: 400 }
      );
    }

    await client.connect();

    const db = client.db("facelink");

    const problem = {
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      solutionPath,
      seekerId: session.user.id,
      seekerName: session.user.name || "",
      solverId: solutionPath === "human" ? solverId || null : null,
      status: "Pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("problems").insertOne(problem);

    return NextResponse.json(
      {
        success: true,
        message: "Problem submitted successfully.",
        problem: {
          ...problem,
          _id: result.insertedId.toString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Problem submission error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to submit problem." },
      { status: 500 }
    );
  }
}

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

    await client.connect();

    const db = client.db("facelink");

    const problems = await db
      .collection("problems")
      .find({ seekerId: session.user.id })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({
      success: true,
      problems: problems.map((item) => ({
        ...item,
        _id: item._id.toString(),
      })),
    });
  } catch (error) {
    console.error("Fetch problems error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch problems." },
      { status: 500 }
    );
  }
}
