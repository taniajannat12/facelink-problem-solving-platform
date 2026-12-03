
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const { MongoClient } = require("mongodb");
require("dotenv").config({ path: ".env.local" });

async function testConnection() {
  const client = new MongoClient(process.env.MONGODB_URI);

  try {
    await client.connect();

    console.log("MongoDB Connected Successfully!");

    const result = await client.db("facelink").command({ ping: 1 });

    console.log("Ping Result:", result);
  } catch (error) {
    console.log("MongoDB Connection Failed:");
    console.log(error);
  } finally {
    await client.close();
  }
}

testConnection();
