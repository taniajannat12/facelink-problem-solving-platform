
import { NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/adminAuth";
import client from "@/lib/mongodb";

const defaultSettings = {
  notifications: {
    newUsers: true,
    newProblems: true,
    reports: false,
  },

  security: {
    twoFactor: false,
    loginAlerts: true,
  },

  platform: {
    siteName: "FaceLink",
    maintenanceMode: false,
    allowRegistration: true,
    allowLogin: true,
  },
};

function createSettingsResponse(admin, saved) {
  return {
    profile: {
      name: admin.user.name || "Admin User",
      email: admin.user.email || "admin@facelink.com",
      role: admin.user.role || "Super Admin",
    },

    notifications: {
      ...defaultSettings.notifications,
      ...(saved?.notifications || {}),
    },

    security: {
      ...defaultSettings.security,
      ...(saved?.security || {}),
    },

    platform: {
      ...defaultSettings.platform,
      ...(saved?.platform || {}),
    },
  };
}

// GET: Load Admin Settings
export async function GET() {
  try {
    const admin = await verifyAdmin();

    if (!admin.authorized) {
      return admin.response;
    }

    const db = client.db("facelink");

    const saved = await db.collection("adminSettings").findOne({
      _id: "platform",
    });

    return NextResponse.json({
      success: true,
      settings: createSettingsResponse(admin, saved),
    });
  } catch (error) {
    console.error("ADMIN SETTINGS GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not load settings.",
      },
      { status: 500 }
    );
  }
}

// PUT: Save Admin Settings
export async function PUT(request) {
  try {
    const admin = await verifyAdmin();

    if (!admin.authorized) {
      return admin.response;
    }

    const body = await request.json();

    const siteName = String(
      body.platform?.siteName ?? "FaceLink"
    ).trim();

    if (!siteName) {
      return NextResponse.json(
        {
          success: false,
          message: "Platform name is required.",
        },
        { status: 400 }
      );
    }

    const settings = {
      notifications: {
        newUsers: body.notifications?.newUsers !== false,
        newProblems: body.notifications?.newProblems !== false,
        reports: body.notifications?.reports === true,
      },

      security: {
        twoFactor: body.security?.twoFactor === true,
        loginAlerts: body.security?.loginAlerts !== false,
      },

      platform: {
        siteName: siteName.slice(0, 100),

        maintenanceMode:
          body.platform?.maintenanceMode === true,

        allowRegistration:
          body.platform?.allowRegistration !== false,

        allowLogin:
          body.platform?.allowLogin !== false,
      },
    };

    const db = client.db("facelink");

    await db.collection("adminSettings").updateOne(
      { _id: "platform" },
      {
        $set: {
          ...settings,
          updatedAt: new Date(),
          updatedBy: String(
            admin.user.id || admin.user._id || ""
          ),
        },
      },
      { upsert: true }
    );

    const saved = await db.collection("adminSettings").findOne({
      _id: "platform",
    });

    return NextResponse.json({
      success: true,
      message: "Settings saved successfully.",
      settings: createSettingsResponse(admin, saved),
    });
  } catch (error) {
    console.error("ADMIN SETTINGS PUT ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Could not save settings.",
      },
      { status: 500 }
    );
  }
}
