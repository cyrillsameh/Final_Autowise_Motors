const mongoose = require("mongoose");

// Connects once. It throws on failure; the caller decides what to do (stop the server, or answer 503 and retry on the next request).
const connectDB = async () => {
    if (mongoose.connection.readyState === 1) return;

    if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set");

    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });

    console.log("MongoDB Connected Successfully!");
};

module.exports = connectDB;
