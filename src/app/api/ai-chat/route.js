
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const maxDuration = 60;

// ==========================================
// SAMPLE ANSWERS (BACKUP SYSTEM)
// ==========================================

const sampleAnswers = [
  {
    keywords: ["hello", "hi", "hey", "হাই", "হ্যালো"],
    answer:
      "Hello! Welcome to FaceLink. I'm your AI Assistant. You can ask me about programming, web development, debugging, or FaceLink. How can I help you?",
  },
  {
    keywords: ["what is facelink", "about facelink", "facelink ki", "facelink কী"],
    answer:
      "FaceLink is a problem-solving social networking platform where users can share technical problems, connect with problem solvers, and learn from each other.",
  },
  {
    keywords: ["submit problem", "post problem", "problem submission", "problem submit"],
    answer:
      "To submit a problem on FaceLink:\n\n1. Log in to your account.\n2. Open your Seeker Dashboard.\n3. Go to the problem submission section.\n4. Enter a clear problem title and description.\n5. Submit your problem.\n\nInclude relevant code and error messages to help solvers understand your problem.",
  },
  {
    keywords: ["become a solver", "problem solver", "solver account"],
    answer:
      "A Problem Solver helps other FaceLink users solve their technical problems. You can share your skills, review submitted problems, and provide useful solutions to the community.",
  },
  {
    keywords: ["update profile", "edit profile", "change profile"],
    answer:
      "To update your FaceLink profile, log in to your account, open your profile page, edit the information you want to change, and save your changes.",
  },
  {
    keywords: ["javascript", "what is js"],
    answer:
      "JavaScript is a programming language used to make websites interactive. It can handle user actions, update webpage content, communicate with APIs, and build full-stack applications using Node.js.",
  },
  {
    keywords: ["html"],
    answer:
      "HTML stands for HyperText Markup Language. It provides the structure of a webpage using elements such as headings, paragraphs, images, links, and forms.",
  },
  {
    keywords: ["css"],
    answer:
      "CSS stands for Cascading Style Sheets. It controls webpage appearance, including colors, fonts, spacing, layouts, responsiveness, and animations.",
  },
  {
    keywords: ["react"],
    answer:
      "React is a JavaScript library for building user interfaces. It uses reusable components and state to create interactive web applications.",
  },
  {
    keywords: ["next.js", "nextjs"],
    answer:
      "Next.js is a React framework for building web applications. It provides file-based routing, server components, API routes, and server-side rendering.",
  },
  {
    keywords: ["what is api", "api meaning", "api ki"],
    answer:
      "API stands for Application Programming Interface. It allows different software systems to communicate. For example, a frontend can send a request to a backend API to retrieve or save data.",
  },
  {
    keywords: ["mongodb"],
    answer:
      "MongoDB is a NoSQL database that stores data in flexible document-based structures. It is commonly used with Node.js, Express, and Next.js.",
  },
  {
    keywords: ["login problem", "cannot login", "can't login", "login issue"],
    answer:
      "If you cannot log in to FaceLink, check your email and password, make sure your account is active, and try again. If the problem continues, contact the administrator.",
  },
];

// ==========================================
// FIND MATCHING SAMPLE ANSWER
// ==========================================

function getSampleAnswer(message) {
  const normalized = message.toLowerCase().trim();

  const matched = sampleAnswers.find((item) =>
    item.keywords.some((keyword) => {
      const escaped = keyword.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const pattern = new RegExp(
        `(^|[^a-zA-Z0-9])${escaped}($|[^a-zA-Z0-9])`,
        "i"
      );

      return pattern.test(normalized);
    })
  );

  return matched?.answer || null;
}

// ==========================================
// SAMPLE FALLBACK RESPONSE
// ==========================================

function sendSampleResponse(message) {
  const sample = getSampleAnswer(message);

  return NextResponse.json({
    reply:
      sample ||
      "Sorry, the AI service is temporarily unavailable, and I don't have a matching sample answer for your question. Please try again later or ask about FaceLink, programming, JavaScript, React, Next.js, APIs, or MongoDB.",
    source: "sample",
    fallback: true,
  });
}

// ==========================================
// MAIN API
// ==========================================

export async function POST(request) {
  let userMessage = "";

  try {
    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    userMessage = body?.message;

    if (
      typeof userMessage !== "string" ||
      !userMessage.trim()
    ) {
      return NextResponse.json(
        { error: "Please enter a message." },
        { status: 400 }
      );
    }

    if (userMessage.length > 10000) {
      return NextResponse.json(
        { error: "Message is too long. Please shorten it." },
        { status: 400 }
      );
    }

    // Check Gemini API Key
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey?.trim()) {
      console.log("Gemini API key missing. Using sample answer.");
      return sendSampleResponse(userMessage);
    }

    // ======================================
    // ORIGINAL GEMINI AI INTEGRATION
    // ======================================

    const ai = new GoogleGenAI({
      apiKey: apiKey.trim(),
    });

    const result = await ai.interactions.create({
      model: "gemini-3.8-flash",
      input: userMessage.trim(),
      system_instruction:
        "You are FaceLink AI Assistant, a friendly technical assistant inside a problem-solving social networking platform. Help users with programming, web development, debugging, software engineering, education, and career questions. Give accurate, practical, easy-to-understand answers. When users share code, explain the problem and suggest a corrected solution. Use code examples when helpful. Reply in the same language as the user. If the user says hi or greets you, respond naturally and ask how you can help. Never claim to have executed code or accessed files unless you actually have.",
    });

    const reply = result.output_text;

    if (
      typeof reply !== "string" ||
      !reply.trim()
    ) {
      console.log("Gemini returned empty response. Using sample.");
      return sendSampleResponse(userMessage);
    }

    // Gemini successful
    return NextResponse.json({
      reply: reply.trim(),
      source: "ai",
      fallback: false,
    });

  } catch (error) {
    console.error("FaceLink AI error:", error);

    // Gemini failed: use sample backup
    return sendSampleResponse(userMessage);
  }
}
