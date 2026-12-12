// Fills the database with starting data: categories, service types, demo cars (with colours and specs) and the admin account.
// Safe to run again: it only adds what is missing.   Usage: npm run seed
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const { seedCatalogue } = require("./lib/seedData");

(async () => {
    await connectDB();
    await seedCatalogue();
    console.log("Seed finished.");
    await mongoose.disconnect();
})().catch((e) => { console.error("Seed failed:", e.message); process.exit(1); });
