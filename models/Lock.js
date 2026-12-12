const mongoose = require("mongoose");

// Short-lived locks (one car at a time) and counters (failed logins), shared by every server instance.
const lockSchema = new mongoose.Schema({
    _id: String,
    count: { type: Number, default: 0 },
    first: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }
});

module.exports = mongoose.model("Lock", lockSchema);
