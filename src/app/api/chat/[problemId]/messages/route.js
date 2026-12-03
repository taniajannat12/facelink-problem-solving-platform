
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";

import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

function normalizeId(value) {
  if (!value) return "";

  if (typeof value === "object" && value.toHexString) {
    return value.toHexString();
  }

  return String(value);
}

function getIdVariants(value) {
  const id = normalizeId(value);

  if (!id) return [];

  const variants = [id];

  if (ObjectId.isValid(id)) {
    variants.push(new ObjectId(id));
  }

  return variants;
}

async function getChatAccess(problemId) {
  if (!ObjectId.isValid(problemId)) {
    return { error: "Invalid problem ID.", status: 400 };
  }

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return { error: "Please login first.", status: 401 };
  }

  await client.connect();

  const db = client.db("facelink");

  const problem = await db.collection("problems").findOne({
    _id: new ObjectId(problemId),
  });

  if (!problem) {
    return { error: "Problem not found.", status: 404 };
  }

  const sessionId = normalizeId(session.user.id);

  const userConditions = [
    { id: sessionId },
    { _id: sessionId },
  ];

  if (ObjectId.isValid(sessionId)) {
    userConditions.push({ _id: new ObjectId(sessionId) });
  }

  const registeredUser = await db.collection("user").findOne({
    $or: userConditions,
  });

  const currentUserIds = [
    ...getIdVariants(session.user.id),
    ...getIdVariants(registeredUser?.id),
    ...getIdVariants(registeredUser?._id),
  ];

  const seekerIds = getIdVariants(problem.seekerId);
  const solverIds = getIdVariants(problem.solverId);

  const matchesUser = (participantIds) =>
    currentUserIds.some((currentId) =>
      participantIds.some(
        (participantId) =>
          normalizeId(currentId) === normalizeId(participantId)
      )
    );

  const isSeeker = matchesUser(seekerIds);
  const isSolver = matchesUser(solverIds);

  if (!isSeeker && !isSolver) {
    return {
      error: "You are not allowed to access this conversation.",
      status: 403,
    };
  }

  if (
    !["Accepted", "In Progress", "Solution Submitted", "Completed"].includes(
      problem.status
    )
  ) {
    return {
      error: "Solver must accept the problem before chat starts.",
      status: 403,
    };
  }

  const findUserName = async (id, fallback) => {
    const conditions = [
      { id: normalizeId(id) },
      { _id: normalizeId(id) },
    ];

    if (ObjectId.isValid(normalizeId(id))) {
      conditions.push({
        _id: new ObjectId(normalizeId(id)),
      });
    }

    const user = await db.collection("user").findOne({
      $or: conditions,
    });

    return user?.name || fallback;
  };

  const seekerName = await findUserName(
    problem.seekerId,
    problem.seekerName || "Problem Seeker"
  );

  const solverName = await findUserName(
    problem.solverId,
    problem.solverName || "Human Solver"
  );

  return {
    db,
    problem,
    role: isSeeker ? "seeker" : "solver",
    senderId: normalizeId(isSeeker ? problem.seekerId : problem.solverId),
    senderName: isSeeker ? seekerName : solverName,
    problemInfo: {
      title: problem.title,
      description: problem.description,
      seekerId: normalizeId(problem.seekerId),
      solverId: normalizeId(problem.solverId),
      seekerName,
      solverName,
      status: problem.status,
      finalSolution: problem.finalSolution || "",
    },
  };
}

export async function GET(request, { params }) {
  try {
    const { problemId } = await params;

    const access = await getChatAccess(problemId);

    if (access.error) {
      return NextResponse.json(
        { success: false, message: access.error },
        { status: access.status }
      );
    }

    const messages = await access.db
      .collection("messages")
      .find({ problemId })
      .sort({ createdAt: 1 })
      .toArray();

    return NextResponse.json({
      success: true,
      role: access.role,
      problem: access.problemInfo,
      messages: messages.map((item) => ({
        ...item,
        _id: item._id.toString(),
        senderId: normalizeId(item.senderId),
      })),
    });
  } catch (error) {
    console.error("Load chat error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to load conversation." },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  try {
    const { problemId } = await params;

    const access = await getChatAccess(problemId);

    if (access.error) {
      return NextResponse.json(
        { success: false, message: access.error },
        { status: access.status }
      );
    }

    if (access.problem.status === "Completed") {
      return NextResponse.json(
        { success: false, message: "This problem has been completed." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const text = body.text?.trim();

    if (!text) {
      return NextResponse.json(
        { success: false, message: "Message cannot be empty." },
        { status: 400 }
      );
    }

    if (text.length > 5000) {
      return NextResponse.json(
        { success: false, message: "Message is too long." },
        { status: 400 }
      );
    }

    const newMessage = {
      problemId,
      senderId: access.senderId,
      senderName: access.senderName,
      senderRole: access.role,
      text,
      createdAt: new Date(),
    };

    const result = await access.db
      .collection("messages")
      .insertOne(newMessage);

    if (access.problem.status === "Accepted") {
      await access.db.collection("problems").updateOne(
        {
          _id: new ObjectId(problemId),
          status: "Accepted",
        },
        {
          $set: {
            status: "In Progress",
            updatedAt: new Date(),
          },
        }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Message sent successfully.",
        data: {
          ...newMessage,
          _id: result.insertedId.toString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Send chat message error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to send message." },
      { status: 500 }
    );
  }
}
