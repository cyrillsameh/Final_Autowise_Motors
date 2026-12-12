const mongoose = require("mongoose");

// Login sessions live in MongoDB (not in the server's memory), so they survive restarts and work on Vercel.
const sessionSchema = new mongoose.Schema({
    token: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    username: String,
    role: String,
    name: String,
    phone: String,
    expires: { type: Date, required: true, index: { expireAfterSeconds: 0 } }   // MongoDB removes expired sessions by itself
});

module.exports = mongoose.model("Session", sessionSchema);
