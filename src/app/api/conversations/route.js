
import { NextResponse } from "next/server";
import { headers } from "next/headers";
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

    await client.connect();

    const db = client.db("facelink");

    const conversations = await db
      .collection("conversations")
      .find({
        participants: session.user.id,
      })
      .sort({ updatedAt: -1 })
      .toArray();

    return NextResponse.json({
      success: true,
      conversations: conversations.map((conversation) => ({
        _id: conversation._id.toString(),
        participants: conversation.participants,
        participantNames: conversation.participantNames,
        lastMessage: conversation.lastMessage || "",
        updatedAt: conversation.updatedAt,
      })),
    });
  } catch (error) {
    console.error("Conversation GET error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to load conversations." },
      { status: 500 }
    );
  }
}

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

    const { recipientId, message } = await request.json();

    if (!recipientId || !message?.trim()) {
      return NextResponse.json(
        { success: false, message: "Recipient and message are required." },
        { status: 400 }
      );
    }

    if (recipientId === session.user.id) {
      return NextResponse.json(
        { success: false, message: "You cannot message yourself." },
        { status: 400 }
      );
    }

    await client.connect();

    const db = client.db("facelink");

    const recipient = await db.collection("user").findOne({
      _id: recipientId,
    });

    if (!recipient) {
      return NextResponse.json(
        { success: false, message: "Recipient not found." },
        { status: 404 }
      );
    }

    const sender = session.user;
    const now = new Date();
    const conversationCollection = db.collection("conversations");
    const messagesCollection = db.collection("directMessages");

    const participants = [sender.id, recipientId].sort();

    let conversation = await conversationCollection.findOne({
      participants,
    });

    if (!conversation) {
      const result = await conversationCollection.insertOne({
        participants,
        participantNames: {
          [sender.id]: sender.name || "User",
          [recipientId]: recipient.name || "User",
        },
        lastMessage: message.trim(),
        createdAt: now,
        updatedAt: now,
      });

      conversation = await conversationCollection.findOne({
        _id: result.insertedId,
      });
    }

    const messageResult = await messagesCollection.insertOne({
      conversationId: conversation._id.toString(),
      senderId: sender.id,
      senderName: sender.name || "User",
      text: message.trim(),
      createdAt: now,
      isRead: false,
    });

    await conversationCollection.updateOne(
      { _id: conversation._id },
      {
        $set: {
          lastMessage: message.trim(),
          updatedAt: now,
        },
      }
    );

    await db.collection("notifications").insertOne({
      recipientId,
      senderId: sender.id,
      senderName: sender.name || "User",
      type: "new_message",
      message: `${sender.name || "Someone"} sent you a message.`,
      conversationId: conversation._id.toString(),
      isRead: false,
      createdAt: now,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Message sent successfully.",
        conversationId: conversation._id.toString(),
        messageId: messageResult.insertedId.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Conversation POST error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to send message." },
      { status: 500 }
    );
  }
}
