// server.ts (or index.ts)
import express from "express";
import cron from "node-cron";
import dotenv from "dotenv";
import { MongoClient, Db } from "mongodb";

dotenv.config();

const app = express();
app.use(express.json());

const port = process.env.PORT || 3000;
const uri = process.env.DATABASE_URL!;

let client: MongoClient | null = null;
let db: Db | null = null;

// Connect to MongoDB
async function connectToDB(): Promise<Db> {
  if (db) {
    return db;
  }

  if (!uri) {
    throw new Error("CSI_MONGODB_URI is not set.");
  }

  client = new MongoClient(uri);
  await client.connect();

  const dbName = new URL(uri).pathname.substring(1);
  db = client.db(dbName);

  console.log("✅ Connected to MongoDB:", dbName);
  return db;
}

// Optional: Close DB when needed
async function closeDBConnection(): Promise<void> {
  if (client) {
    await client.close();
    console.log("🛑 MongoDB connection closed");
  }
}

// Cron Job: Room checkout at 11 AM IST
cron.schedule(
  "*/10 * * * * *", // Every day at 11 AM
  async () => {
    console.log("🏨 Running room checkout cron job @ 11AM IST");

    try {
      const db = await connectToDB();
      const bookingsCollection = db.collection("bookings");

      const result = await bookingsCollection.updateMany(
        { status: "active", checkoutTime: { $lte: new Date() } },
        { $set: { status: "checked_out" } }
      );

      console.log(`✅ ${result.modifiedCount} bookings checked out`);
    } catch (err) {
      console.error("❌ Error in cron job:", err);
    }
  },
  {
    timezone: "Asia/Kolkata",
  }
);

// Start server
app.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
});
