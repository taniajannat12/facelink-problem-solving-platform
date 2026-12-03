const express = require("express");
const router = express.Router();

const profile = {
  title: "Full Stack Developer · Web Problem Solver",
  verified: true,
  available: true,
  about:
    "Helps developers understand difficult technical issues, debug errors, and find practical solutions.",
  skills: [
    "React",
    "Next.js",
    "JavaScript",
    "Node.js",
    "Express.js",
    "MongoDB",
  ],
  problemsSolved: 0,
  satisfaction: 0,
  fullySatisfied: 0,
  satisfied: 0,
  partial: 0,
  peopleHelped: 0,
};

const problems = [];

router.get("/profile", async (req, res) => {
  try {
    const response = await fetch(
      "http://localhost:3000/api/solver/profile",
      {
        headers: {
          cookie: req.headers.cookie || "",
        },
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      return res.status(response.status || 500).json({
        success: false,
        message: data.message || "Unable to load solver profile.",
      });
    }

    const userProfile = {
      ...profile,
      ...data.profile,
    };

    return res.json({
      success: true,
      profile: userProfile,
      problems,
    });
  } catch (error) {
    console.error("Solver profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load solver profile.",
    });
  }
});

module.exports = router;