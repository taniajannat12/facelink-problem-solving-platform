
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

    const users = await db
      .collection("user")
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

   
const formattedUsers = users.map((user) => ({
  id: String(user.id || user._id),
  name: user.name || user.fullName || "Unknown User",
  email: user.email || "",
  accountType: user.accountType || "seeker",
  role: user.role || "user",
  status: user.banned || user.status === "Inactive"
    ? "Inactive"
    : "Active",
  createdAt: user.createdAt || null,
}));


    return NextResponse.json({
      success: true,
      users: formattedUsers,
    });
  } catch (error) {
    console.error("Admin Users Error:", error);

    return NextResponse.json(
      { success: false, message: "Could not load users." },
      { status: 500 }
    );
  }
}
