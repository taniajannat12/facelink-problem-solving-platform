
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import client from "@/lib/mongodb";

const initialSolutions = [
  {
    title: "Next.js Authentication Issue",
    category: "Next.js",
    keywords: ["next.js", "nextjs", "authentication", "auth", "login", "session"],
    problem: "Authentication is not working correctly in a Next.js application.",
    answer:
      "Check your authentication provider configuration, session settings, environment variables, and authentication routes. Make sure your environment variables are correctly configured and restart the development server after changing them.",
    steps: [
      "Verify your authentication provider configuration.",
      "Check the required environment variables in your .env.local file.",
      "Confirm that the login and callback routes are correct.",
      "Check the browser console and terminal for error messages.",
      "Restart the development server after configuration changes.",
    ],
  },
  {
    title: "React State Management",
    category: "React",
    keywords: ["react", "state", "usestate", "hooks", "component", "render"],
    problem: "React component state is not updating or the UI is showing outdated data.",
    answer:
      "Use the appropriate React state hook and update state through its setter function. Avoid directly modifying arrays or objects stored in state.",
    steps: [
      "Check whether the component uses useState correctly.",
      "Update state using the setter function.",
      "Create a new array or object instead of mutating existing state.",
      "Check the component props and state dependencies.",
      "Inspect the browser console for React errors.",
    ],
  },
  {
    title: "MongoDB Connection Error",
    category: "MongoDB",
    keywords: ["mongodb", "mongo", "database", "connection", "mongoose"],
    problem: "The application cannot connect to the MongoDB database.",
    answer:
      "Verify the connection string, database credentials, network access, and server status. Keep database credentials in environment variables rather than exposing them in frontend code.",
    steps: [
      "Confirm that the database service or cluster is running.",
      "Check the MongoDB connection string.",
      "Verify database username and password.",
      "Check network access and IP allowlist settings.",
      "Review the backend terminal for the complete error message.",
    ],
  },
  {
    title: "API Fetching Error",
    category: "JavaScript",
    keywords: ["api", "fetch", "javascript", "request", "response", "404"],
    problem: "The application cannot retrieve data from an API.",
    answer:
      "Verify the API URL, HTTP method, server status, and response status. Handle loading and error states, and make sure the frontend is requesting the correct backend endpoint.",
    steps: [
      "Verify the API endpoint and port number.",
      "Check that the backend server is running.",
      "Use the correct HTTP method and request headers.",
      "Check response.ok before processing the response.",
      "Inspect the browser Network tab and backend terminal.",
    ],
  },
  {
    title: "Tailwind CSS Styles Not Working",
    category: "Tailwind CSS",
    keywords: ["tailwind", "css", "style", "design", "class", "styling"],
    problem: "Tailwind CSS utility classes are not applying to the page.",
    answer:
      "Check your Tailwind CSS setup, global stylesheet imports, and the files included in your CSS configuration. Confirm that the class names are valid and restart the development server if configuration files were changed.",
    steps: [
      "Confirm that the global CSS file is imported in the root layout.",
      "Verify that Tailwind CSS is configured for your project version.",
      "Check for spelling errors in utility class names.",
      "Avoid dynamically constructing class names that Tailwind cannot detect.",
      "Restart the development server after configuration changes.",
    ],
  },
];

export async function GET(request) {
  try {
    // Check user session
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    // Connect MongoDB
    await client.connect();

    const db = client.db("facelink");
    const collection = db.collection("solutions");

    // Insert initial solutions only if collection is empty
    const count = await collection.countDocuments();

    if (count === 0) {
      await collection.insertMany(
        initialSolutions.map((item) => ({
          ...item,
          createdAt: new Date(),
          updatedAt: new Date(),
        }))
      );
    }

    // Get search query
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() || "";

    let filter = {};

    if (query) {
      const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(safeQuery, "i");

      filter = {
        $or: [
          { title: regex },
          { category: regex },
          { problem: regex },
          { answer: regex },
          { keywords: regex },
        ],
      };
    }

    // Fetch solutions
    const solutions = await collection
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({
      success: true,
      solutions: solutions.map((item) => ({
        ...item,
        _id: item._id.toString(),
      })),
    });
  } catch (error) {
    console.error("Fetch solutions error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch solutions.",
      },
      { status: 500 }
    );
  }
}
