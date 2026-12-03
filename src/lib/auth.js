
// // import dns from "node:dns";

// // dns.setServers(["8.8.8.8", "1.1.1.1"]);

// // import { betterAuth } from "better-auth";
// // import { mongodbAdapter } from "better-auth/adapters/mongodb";
// // import client from "@/lib/mongodb";

// // const db = client.db("facelink");

// // export const auth = betterAuth({
// //   database: mongodbAdapter(db, {
// //     client,
// //   }),

// //   baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
// //   secret: process.env.BETTER_AUTH_SECRET,

// //   emailAndPassword: {
// //     enabled: true,
// //   },

// //   user: {
// //     additionalFields: {
// //       accountType: {
// //         type: "string",
// //         required: true,
// //         defaultValue: "seeker",
// //         input: true,
// //       },
// //       skills: {
// //         type: "string",
// //         required: false,
// //         input: true,
// //       },
// //       role: {
// //         type: "string",
// //         required: true,
// //         defaultValue: "user",
// //         input: false,
// //       },
// //     },
// //   },
// // });




// import dns from "node:dns";

// dns.setServers(["8.8.8.8", "1.1.1.1"]);

// import { betterAuth } from "better-auth";
// import { APIError } from "better-auth/api";
// import { mongodbAdapter } from "better-auth/adapters/mongodb";
// import client from "@/lib/mongodb";

// const db = client.db("facelink");

// export const auth = betterAuth({
//   database: mongodbAdapter(db, {
//     client,
//   }),

//   baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
//   secret: process.env.BETTER_AUTH_SECRET,

//   emailAndPassword: {
//     enabled: true,
//   },

//   // Check registration permission before creating a new user
//   databaseHooks: {
//     user: {
//       create: {
//         before: async (user) => {
//           const settings = await db.collection("adminSettings").findOne({
//             _id: "platform",
//           });

//           // Default: registration allowed if no setting exists yet
//           if (settings?.platform?.allowRegistration === false) {
//             throw new APIError("BAD_REQUEST", {
//               message:
//                 "New registrations are currently disabled by the administrator.",
//             });
//           }

//           return {
//             data: user,
//           };
//         },
//       },
//     },
//   },

//   user: {
//     additionalFields: {
//       accountType: {
//         type: "string",
//         required: true,
//         defaultValue: "seeker",
//         input: true,
//       },
//       skills: {
//         type: "string",
//         required: false,
//         input: true,
//       },
//       role: {
//         type: "string",
//         required: true,
//         defaultValue: "user",
//         input: false,
//       },
//     },
//   },
// });



import dns from "node:dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

import { betterAuth } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
} from "better-auth/api";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import client from "@/lib/mongodb";

const db = client.db("facelink");

async function getPlatformSettings() {
  return await db.collection("adminSettings").findOne({
    _id: "platform",
  });
}

async function isAdmin(email) {
  if (!email) return false;

  const user = await db.collection("user").findOne({
    email: email.toLowerCase(),
  });

  return user?.role?.trim() === "admin";
}

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),

  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET,

  emailAndPassword: {
    enabled: true,
  },

  // Check login and registration permissions
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const settings = await getPlatformSettings();
      const platform = settings?.platform || {};

      // Allow Admin to access authentication even during maintenance
      const email = ctx.body?.email?.trim().toLowerCase();
      const admin = email ? await isAdmin(email) : false;

      // Registration control
      if (ctx.path === "/sign-up/email") {
        if (platform.allowRegistration === false) {
          throw new APIError("FORBIDDEN", {
            message:
              "New registrations are currently disabled by the administrator.",
          });
        }

        if (platform.maintenanceMode === true) {
          throw new APIError("FORBIDDEN", {
            message:
              "FaceLink is currently under maintenance. Please try again later.",
          });
        }
      }

      // Login control
      if (ctx.path === "/sign-in/email") {
        if (admin) return;

        if (platform.maintenanceMode === true) {
          throw new APIError("FORBIDDEN", {
            message:
              "FaceLink is currently under maintenance. Please try again later.",
          });
        }

        if (platform.allowLogin === false) {
          throw new APIError("FORBIDDEN", {
            message:
              "User login is currently disabled by the administrator.",
          });
        }

        // Check whether the user is deactivated
        if (email) {
          const user = await db.collection("user").findOne({
            email,
          });

          if (
            user &&
            (user.banned === true || user.status === "Inactive")
          ) {
            throw new APIError("FORBIDDEN", {
              message:
                "Your account has been deactivated. Please contact the administrator.",
            });
          }
        }
      }
    }),
  },

  // Extra protection before creating a user
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const settings = await getPlatformSettings();

          if (settings?.platform?.allowRegistration === false) {
            throw new APIError("FORBIDDEN", {
              message:
                "New registrations are currently disabled by the administrator.",
            });
          }

          return {
            data: user,
          };
        },
      },
    },
  },

  user: {
    additionalFields: {
      accountType: {
        type: "string",
        required: true,
        defaultValue: "seeker",
        input: true,
      },

      skills: {
        type: "string",
        required: false,
        input: true,
      },

      role: {
        type: "string",
        required: true,
        defaultValue: "user",
        input: false,
      },
    },
  },
});
