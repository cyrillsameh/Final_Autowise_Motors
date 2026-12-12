const mongoose = require("mongoose");

const carSchema = new mongoose.Schema({
    id: { type: Number, required: true, unique: true },   // public number used by the website
    name: { type: String, required: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    price: { type: Number, required: true, min: 1 },
    rent: { type: Number, required: true, min: 1 },
    image: { type: String, default: "" },
    // technical specs shown under the car: { engine, power, accel, gearbox, drive, fuel, seats }
    specs: { type: mongoose.Schema.Types.Mixed, default: null },
    // body colours the customer can choose; the website paints the car in the chosen hex
    colors: {
        type: [new mongoose.Schema({
            name: { type: String, required: true, trim: true },
            hex: { type: String, required: true, match: /^#[0-9a-fA-F]{6}$/ }
        }, { _id: false })],
        default: []
    }
}, { timestamps: true });

module.exports = mongoose.model("Car", carSchema);
