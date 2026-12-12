const mongoose = require("mongoose");

// A car photo uploaded by the admin. It lives in MongoDB (not on the server's disk), so it survives
// new deployments, restarts and unzipping the project somewhere else.
const carImageSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true },   // file name used in the car's "image" path: uploads/<name>
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true }
}, { timestamps: true });

module.exports = mongoose.model("CarImage", carImageSchema);
