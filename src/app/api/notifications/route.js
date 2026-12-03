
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

    await client.connect();

    const db = client.db("facelink");

    const notifications = await db
      .collection("notifications")
      .find({ recipientId: session.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    const unreadCount = notifications.filter(
      (notification) => !notification.isRead
    ).length;

    return NextResponse.json({
      success: true,
      notifications: notifications.map((notification) => ({
        _id: notification._id.toString(),
        senderId: notification.senderId,
        senderName: notification.senderName,
        type: notification.type,
        message: notification.message,
        conversationId: notification.conversationId || null,
        isRead: notification.isRead || false,
        createdAt: notification.createdAt,
      })),
      unreadCount,
    });
  } catch (error) {
    console.error("Notification GET error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to load notifications." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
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

    const { notificationId } = await request.json();

    if (!ObjectId.isValid(notificationId)) {
      return NextResponse.json(
        { success: false, message: "Invalid notification ID." },
        { status: 400 }
      );
    }

    await client.connect();

    const result = await client
      .db("facelink")
      .collection("notifications")
      .updateOne(
        {
          _id: new ObjectId(notificationId),
          recipientId: session.user.id,
        },
        {
          $set: {
            isRead: true,
            readAt: new Date(),
          },
        }
      );

    if (!result.matchedCount) {
      return NextResponse.json(
        { success: false, message: "Notification not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Notification marked as read.",
    });
  } catch (error) {
    console.error("Notification PATCH error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update notification." },
      { status: 500 }
    );
  }
}
