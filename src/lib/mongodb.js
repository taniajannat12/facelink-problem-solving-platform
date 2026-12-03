
// import dns from "node:dns";

// dns.setServers(["8.8.8.8", "1.1.1.1"]);

// import { MongoClient } from "mongodb";

// const uri = process.env.MONGODB_URI;

// if (!uri) {
//   throw new Error("MONGODB_URI is missing");
// }

// const globalForMongo = globalThis;

// const client =
//   globalForMongo.mongoClient ||
//   new MongoClient(uri, {
//     serverSelectionTimeoutMS: 10000,
//   });

// if (process.env.NODE_ENV !== "production") {
//   globalForMongo.mongoClient = client;
// }

// export default client;

import dns from "node:dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("MONGODB_URI is missing");
}

const globalForMongo = globalThis;

const client =
  globalForMongo.mongoClient ||
  new MongoClient(uri, {
    serverSelectionTimeoutMS: 20000,
    connectTimeoutMS: 20000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForMongo.mongoClient = client;
}

export default client;
