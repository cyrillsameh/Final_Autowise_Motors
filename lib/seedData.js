// Starting data, shared by `npm run seed` and the automatic first-run seeding in server.js.
// Safe to run again: it only adds what is missing.
const crypto = require("crypto");
const { SERVICES, CARS, SPECS } = require("../config/defaults");
const { User, Category, Car, ServiceType } = require("../models");

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    return { salt, hash: crypto.scryptSync(password, salt, 64).toString("hex") };
}

async function seedCatalogue() {
    for (const [name, price] of Object.entries(SERVICES)) {
        await ServiceType.updateOne({ name }, { $setOnInsert: { name, price } }, { upsert: true });
    }

    for (const c of CARS) {
        const category = await Category.findOneAndUpdate({ name: c.type }, { $setOnInsert: { name: c.type } }, { upsert: true, returnDocument: "after" });
        await Car.updateOne({ id: c.id }, { $setOnInsert: { id: c.id, name: c.name, category: category._id, price: c.price, rent: c.rent, image: c.image, colors: c.colors, specs: SPECS[c.id] || null } }, { upsert: true });
        // cars saved before colours existed get their colours now (cars that already have colours are left alone)
        await Car.updateOne({ id: c.id, name: c.name, "colors.0": { $exists: false } }, { $set: { colors: c.colors } });
    }

    for (const c of CARS) {
        // cars saved before specs existed get their specs now
        if (SPECS[c.id]) await Car.updateOne({ id: c.id, name: c.name, $or: [{ specs: null }, { specs: { $exists: false } }] }, { $set: { specs: SPECS[c.id] } });
    }

    if (!(await User.exists({ role: "admin" }))) {
        const username = process.env.ADMIN_USERNAME || "admin";
        const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString("base64url");
        await User.create(Object.assign({ username, role: "admin" }, hashPassword(password)));
        console.log("\n=== Admin account created ===");
        console.log("Username: " + username);
        console.log(process.env.ADMIN_PASSWORD ? "Password: (the ADMIN_PASSWORD you set)" : "Password: " + password + "   <- shown only once, save it\n");
    }

}

module.exports = { seedCatalogue };
