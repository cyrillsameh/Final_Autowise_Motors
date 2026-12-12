const mongoose = require("mongoose");

// Small key/value records about the database itself (for example which starting catalogue it already received).
const metaSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    value: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model("Meta", metaSchema);
