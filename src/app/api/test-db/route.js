import { NextResponse } from "next/server";
import client from "@/lib/mongodb";

export const runtime = "nodejs";

export async function GET() {
  try {
    await client.connect();

    const db = client.db("facelink");
    await db.command({ ping: 1 });

    return NextResponse.json({
      success: true,
      message: "MongoDB Atlas connected successfully!",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}