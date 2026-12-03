
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

export async function GET(request, { params }) {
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

    const { id } = await params;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid conversation ID." },
        { status: 400 }
      );
    }

    await client.connect();

    const db = client.db("facelink");

    const conversation = await db.collection("conversations").findOne({
      _id: new ObjectId(id),
      participants: session.user.id,
    });

    if (!conversation) {
      return NextResponse.json(
        { success: false, message: "Conversation not found." },
        { status: 404 }
      );
    }

    const messages = await db
      .collection("directMessages")
      .find({ conversationId: id })
      .sort({ createdAt: 1 })
      .toArray();

    await db.collection("directMessages").updateMany(
      {
        conversationId: id,
        senderId: { $ne: session.user.id },
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );

    await db.collection("notifications").updateMany(
      {
        recipientId: session.user.id,
        conversationId: id,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );

    return NextResponse.json({
      success: true,
      conversation: {
        _id: conversation._id.toString(),
        participants: conversation.participants,
        participantNames: conversation.participantNames,
      },
      messages: messages.map((message) => ({
        _id: message._id.toString(),
        senderId: message.senderId,
        senderName: message.senderName,
        text: message.text,
        createdAt: message.createdAt,
        isRead: message.isRead || false,
      })),
      currentUserId: session.user.id,
    });
  } catch (error) {
    console.error("Direct messages GET error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to load messages." },
      { status: 500 }
    );
  }
}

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

    const { id } = await params;
    const { text } = await request.json();

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid conversation ID." },
        { status: 400 }
      );
    }

    if (!text?.trim()) {
      return NextResponse.json(
        { success: false, message: "Message cannot be empty." },
        { status: 400 }
      );
    }

    await client.connect();

    const db = client.db("facelink");

    const conversation = await db.collection("conversations").findOne({
      _id: new ObjectId(id),
      participants: session.user.id,
    });

    if (!conversation) {
      return NextResponse.json(
        { success: false, message: "Conversation not found." },
        { status: 404 }
      );
    }

    const recipientId = conversation.participants.find(
      (participantId) => participantId !== session.user.id
    );

    const now = new Date();

    const newMessage = {
      conversationId: id,
      senderId: session.user.id,
      senderName: session.user.name || "User",
      text: text.trim(),
      createdAt: now,
      isRead: false,
    };

    const result = await db
      .collection("directMessages")
      .insertOne(newMessage);

    await db.collection("conversations").updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          lastMessage: text.trim(),
          updatedAt: now,
        },
      }
    );

    await db.collection("notifications").insertOne({
      recipientId,
      senderId: session.user.id,
      senderName: session.user.name || "User",
      type: "new_message",
      message: `${session.user.name || "Someone"} sent you a message.`,
      conversationId: id,
      isRead: false,
      createdAt: now,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Message sent successfully.",
        newMessage: {
          _id: result.insertedId.toString(),
          ...newMessage,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Direct messages POST error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to send message." },
      { status: 500 }
    );
  }
}
