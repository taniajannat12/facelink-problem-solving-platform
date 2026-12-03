
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

export default async function AdminLayout({ children }) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  // Login না থাকলে Admin Login page
  if (!session?.user?.email) {
    redirect("/admin/login");
  }

  try {
    // MongoDB থেকে user's role যাচাই
    const db = client.db("facelink");

    const user = await db.collection("user").findOne({
      email: session.user.email,
    });

    if (!user || user.role?.trim() !== "admin") {
      redirect("/login");
    }
  } catch (error) {
    // Next.js redirect error হলে সেটি পুনরায় throw করতে হবে
    if (error?.digest?.startsWith("NEXT_REDIRECT")) {
      throw error;
    }

    console.error("ADMIN LAYOUT ERROR:", error);
    redirect("/login");
  }

  return (
    <>
      {children}
    </>
  );
}
