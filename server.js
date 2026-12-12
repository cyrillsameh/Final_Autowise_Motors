require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const { systemPrompt, askGemini, splitCars, AssistantError } = require("./lib/assistant");
const { DEFAULT_COLORS, PALETTE } = require("./config/defaults");
const { seedCatalogue } = require("./lib/seedData");
const { User, Category, Car, Client, Booking, Payment, ServiceType, ServiceAppointment, Notification, Favorite, IdDocument, CarImage, Meta, Session, Lock } = require("./models");

const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();

// Every API / photo request waits until the database is connected (needed on Vercel, where the server starts per request).
app.use(["/api", "/uploads"], (req, res, next) => {
    init().then(() => next(), (e) => {
        console.error("Database not ready:", e.message);
        res.status(503).json({ error: "The database is not reachable right now. Try again in a moment." });
    });
});
const PORT = process.env.PORT || 3000;


/* ---------- validation helpers ---------- */
class HttpError extends Error {
    constructor(status, msg) {
        super(msg);
        this.status = status;
    }
}

const bad = (msg) => new HttpError(400, msg);

function text(v, field, max = 80) {
    const s = String(v == null ? "" : v).trim();
    if (!s || s.length > max) {
        throw bad(`${field} is required (max ${max} characters)`);
    }
    return s;
}

function phone(v) {
    const s = text(v, "phone", 20);
    if (s.length < 5 || !/^[0-9+\-\s()]+$/.test(s)) {
        throw bad("phone is not valid");
    }
    return s;
}

function date(v, field) {
    const s = String(v || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(new Date(s))) {
        throw bad(`${field} must look like 2026-12-31`);
    }
    return s;
}

function amount(v, field) {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0 || n > 1e9) {
        throw bad(`${field} must be a positive number`);
    }
    return Math.round(n);
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const PURCHASE_STATUS = { pending: "Pending approval", confirmed: "Approved", completed: "Approved", rejected: "Rejected", cancelled: "Cancelled" };
const KIND_LABEL = { rental: "Rental", test_drive: "Test drive", purchase: "Purchase", service: "Service" };

// Cars: the website expects { id, name, type, price, rent, image }
const carOut = (c, sold = false, reserved = false) => ({ id: c.id, name: c.name, type: c.category ? c.category.name : "", price: c.price, rent: c.rent, image: c.image, specs: c.specs || null, colors: c.colors && c.colors.length ? c.colors : DEFAULT_COLORS, sold, reserved });

// The colour a customer chose must be one of the car's own colours (empty = no choice made)
function colorOf(car, value) {
    const name = String(value == null ? "" : value).trim();

    if (!name) {
        return "";
    }

    const list = car.colors && car.colors.length ? car.colors : DEFAULT_COLORS;

    if (!list.some((c) => c.name === name)) {
        throw bad("Choose one of the colours offered for this car");
    }

    return name;
}

async function getCar(id) {
    const car = await Car.findOne({ id: Number(id) }).populate("category", "name").lean();

    if (!car) {
        throw new HttpError(404, "Car not found");
    }

    return car;
}

const HEX_BY_NAME = Object.fromEntries(Object.values(PALETTE).map((c) => [c.name, c.hex]));
const hexOf = (name) => HEX_BY_NAME[name] || "#8a8f98";

// Bookings and service appointments are shown to the website as one list of "records"
function recordOut(x, isService) {
    let kind, car, detail;

    if (isService) {
        kind = "service"; car = x.vehicle; detail = x.serviceName;
    } else {
        kind = x.kind; car = x.carName;
        detail = x.kind === "rental" ? `${x.startDate} to ${x.endDate}` : x.kind === "test_drive" ? x.time : `${x.paymentMethod}${x.paperworkDate ? " · paperwork on " + x.paperworkDate : ""}`;
    }

    const purchase = !isService && x.kind === "purchase";

    return {
        kind: KIND_LABEL[kind],
        car,
        color: !isService && x.color ? x.color : undefined,
        colorHex: !isService && x.color ? hexOf(x.color) : undefined,
        detail: detail || "",
        date: x.date,
        amount: isService ? x.price : x.amount,
        username: x.user && x.user.username ? x.user.username : undefined,
        status: purchase ? PURCHASE_STATUS[x.status] || x.status : undefined,   // only purchases need approval
        note: purchase && x.decisionNote ? x.decisionNote : undefined,
        createdAt: x.createdAt
    };
}

function who(req, b) {
    const u = req.user;

    // Customers are always saved under their own account.
    // Staff and admin can enter the client's details.
    if (u.role === "customer") {
        return { name: u.name, phone: u.phone, userId: u.id };
    }

    return { name: text(b.name, "name"), phone: phone(b.phone), userId: null };
}

async function findClient(w) {
    const set = w.userId ? { user: w.userId } : {};

    return Client.findOneAndUpdate(
        { phone: w.phone },
        Object.assign({ $setOnInsert: { name: w.name } }, Object.keys(set).length ? { $set: set } : {}),
        { upsert: true, returnDocument: "after" }
    );
}

async function notify(userId, title, message) {
    if (userId) {
        await Notification.create({ user: userId, title, message });
    }
}

// Saves one booking (+ its payment if money is involved) and answers in the same shape as before.
async function saveBooking(w, data, paymentMethod) {
    const client = await findClient(w);
    const booking = await Booking.create(Object.assign({ client: client._id, user: w.userId }, data));

    if (data.kind !== "test_drive") {
        await Payment.create({ booking: booking._id, amount: data.amount, method: paymentMethod || "pay on pickup" });
    }

    await notify(w.userId, KIND_LABEL[data.kind] + " booked", `${data.carName} - ${data.date}`);

    return { record: recordOut(booking, false), client: { name: client.name, phone: client.phone }, bookingId: booking._id };
}

/* ---------- async route wrapper ---------- */
const route = (fn) => (req, res) => {
    Promise.resolve()
        .then(() => fn(req, res))
        .catch((e) => {
            if (e instanceof HttpError) {
                return res.status(e.status).json({ error: e.message });
            }

            if (e && e.code === 11000) {
                return res.status(409).json({ error: "That username or record already exists" });
            }

            console.error(e);
            return res.status(500).json({ error: "Server error" });
        });
};

/* ---------- middleware ---------- */
app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");

    if (req.path.startsWith("/api")) {
        res.setHeader("Cache-Control", "no-store");
    }

    next();
});

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);   // Render / Railway sit behind a proxy; needed for real client IPs and Secure cookies
}

/* CORS: only the websites listed in CORS_ORIGIN (comma separated) may call the API from a browser */
const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN || "").split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean);
const CROSS_SITE = ALLOWED_ORIGINS.length > 0;

app.use((req, res, next) => {
    const origin = req.headers.origin;

    if (origin && ALLOWED_ORIGINS.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Credentials", "true");
        res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type");
        res.setHeader("Vary", "Origin");
    }

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});

app.use(express.json());

/* Uploaded car photos are served by the API; the website itself is the React app in /client */
const IMAGE_TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Car photos uploaded by the admin are stored in MongoDB; files still on disk (older versions) are served by the next handler.
app.get("/uploads/:name", async (req, res, next) => {
    try {
        if (!/^[\w.\-]{1,80}$/.test(req.params.name)) return next();

        const img = await CarImage.findOne({ name: req.params.name });

        if (!img) return next();

        res.setHeader("Content-Type", img.contentType);
        res.setHeader("Cache-Control", "public, max-age=86400");
        res.send(img.data);
    } catch (e) {
        next(e);
    }
});

app.use("/uploads", express.static(path.join(__dirname, "public", "uploads")));

/* ---------- health check (public) ---------- */
function health(req, res) {
    const ok = mongoose.connection.readyState === 1;

    res.status(ok ? 200 : 503).json({
        status: ok ? "ok" : "unavailable",
        database: ok ? "connected" : "disconnected",
        uptimeSeconds: Math.round(process.uptime())
    });
}

app.get("/api/health", health);
app.get("/api/v1/health", health);

/* ---------- accounts and login ---------- */
const SESSION_MS = 8 * 60 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;


function hashPassword(password, salt) {
    salt = salt || crypto.randomBytes(16).toString("hex");

    return {
        salt,
        hash: crypto.scryptSync(password, salt, 64).toString("hex")
    };
}

function checkPassword(password, rec) {
    const a = Buffer.from(hashPassword(password, rec.salt).hash);
    const b = Buffer.from(rec.hash);

    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const DUMMY = hashPassword(crypto.randomBytes(8).toString("hex"));

async function currentUser(req) {
    const m = (req.headers.cookie || "").match(/(?:^|;\s*)sid=([a-f0-9]{64})/);
    const s = m && await Session.findOne({ token: m[1] }).lean();

    if (!s) {
        return null;
    }

    if (s.expires < Date.now()) {
        await Session.deleteOne({ token: m[1] });
        return null;
    }

    return { token: s.token, expires: s.expires.getTime(), id: s.userId, username: s.username, role: s.role, name: s.name, phone: s.phone };
}

const requireRole = (...roles) => async (req, res, next) => {
    try {
        const s = await currentUser(req);

        if (!s) {
            return res.status(401).json({ error: "Login required" });
        }

        if (!roles.includes(s.role)) {
            return res.status(403).json({ error: "You do not have permission to do this" });
        }

        req.user = s;
        next();
    } catch (e) {
        next(e);
    }
};

// Same website and API -> Strict. Website on another domain (CORS_ORIGIN set) -> the cookie must be SameSite=None + Secure.
const cookie = (value, maxAge) =>
    `sid=${value}; HttpOnly; Path=/; Max-Age=${maxAge}` +
    (CROSS_SITE ? "; SameSite=None; Secure" : "; SameSite=Strict" + (process.env.NODE_ENV === "production" ? "; Secure" : ""));

async function startSession(res, user) {
    const info = {
        username: user.username,
        role: user.role,
        name: user.name || user.username,
        phone: user.phone || ""
    };

    const token = crypto.randomBytes(32).toString("hex");

    await Session.create(Object.assign({ token, userId: user._id, expires: new Date(Date.now() + SESSION_MS) }, info));

    res.setHeader("Set-Cookie", cookie(token, SESSION_MS / 1000));

    return info;
}

app.get("/api/v1/auth/me", route(async (req, res) => {
    const s = await currentUser(req);

    res.json(
        s
            ? {
                role: s.role,
                username: s.username,
                name: s.name,
                phone: s.phone
            }
            : { role: null }
    );
}));

app.post("/api/v1/auth/login", route(async (req, res) => {
    const failKey = "login:" + req.ip;
    const a = await Lock.findById(failKey).lean();

    if (a && Date.now() - a.first < LOCK_MS && a.count >= MAX_FAILS) {
        throw new HttpError(429, "Too many failed attempts. Try again in 15 minutes.");
    }

    const b = req.body || {};
    let user = null;

    if (typeof b.username === "string") {
        const username = b.username.trim();

        user = await User.findOne({
            username: { $regex: `^${escapeRegex(username)}$`, $options: "i" }
        }).lean();
    }

    const okPass =
        typeof b.password === "string" &&
        b.password.length <= 200 &&
        checkPassword(b.password, user || DUMMY);

    if (!user || !okPass) {
        if (!a || Date.now() - a.first >= LOCK_MS) {
            await Lock.updateOne({ _id: failKey }, { $set: { count: 1, first: new Date(), expiresAt: new Date(Date.now() + LOCK_MS) } }, { upsert: true });
        } else {
            await Lock.updateOne({ _id: failKey }, { $inc: { count: 1 } });
        }

        throw new HttpError(401, "Wrong username or password");
    }

    await Lock.deleteOne({ _id: failKey });
    res.json(await startSession(res, user));
}));

app.post("/api/v1/auth/logout", route(async (req, res) => {
    const s = await currentUser(req);

    if (s) {
        await Session.deleteOne({ token: s.token });
    }

    res.setHeader("Set-Cookie", cookie("", 0));
    res.json({ role: null });
}));

/* ---------- customer sign-up ---------- */
const signups = new Map();

app.post("/api/v1/auth/register", route(async (req, res) => {
    const recent = (signups.get(req.ip) || []).filter(
        (t) => Date.now() - t < 3600e3
    );

    if (recent.length >= 10) {
        throw new HttpError(429, "Too many sign-ups from this address. Try again later.");
    }

    const b = req.body || {};
    const name = text(b.name, "name", 60);
    const ph = phone(b.phone);
    const username = text(b.username, "username", 30);
    const password = String(b.password || "");

    if (name.length < 2) {
        throw bad("name is too short");
    }

    if (!/^[A-Za-z0-9_.-]{3,30}$/.test(username)) {
        throw bad("username must be 3 to 30 letters, numbers, dots, dashes or underscores");
    }

    if (password.length < 8 || password.length > 200) {
        throw bad("password must be 8 to 200 characters");
    }

    const existingUser = await User.findOne({
        username: { $regex: `^${escapeRegex(username)}$`, $options: "i" }
    }).lean();

    if (existingUser) {
        throw new HttpError(409, "That username is already taken");
    }

    recent.push(Date.now());
    signups.set(req.ip, recent);

    const user = Object.assign(
        { username, role: "customer", name, phone: ph },
        hashPassword(password)
    );

    const created = await User.create(user);

    res.status(201).json(await startSession(res, created));
}));

/* Every API route below needs a login. */
app.use("/api/v1", requireRole("admin", "staff", "customer"));   // sets req.user for every route below

/* ---------- accounts (admin only) ---------- */
app.get("/api/v1/users", requireRole("admin"), route(async (req, res) => {
    const users = await User.find()
        .select("username role name phone -_id")
        .lean();

    res.json(
        users.map((u) => ({
            username: u.username,
            role: u.role,
            name: u.name || "",
            phone: u.phone || ""
        }))
    );
}));

app.post("/api/v1/users", requireRole("admin"), route(async (req, res) => {
    const b = req.body || {};
    const username = text(b.username, "username", 30);
    const password = String(b.password || "");

    if (!/^[A-Za-z0-9_.-]{3,30}$/.test(username)) {
        throw bad("username must be 3 to 30 letters, numbers, dots, dashes or underscores");
    }

    if (password.length < 8 || password.length > 200) {
        throw bad("password must be 8 to 200 characters");
    }

    const existingUser = await User.findOne({
        username: { $regex: `^${escapeRegex(username)}$`, $options: "i" }
    }).lean();

    if (existingUser) {
        throw new HttpError(409, "That username is already taken");
    }

    await User.create(
        Object.assign(
            { username, role: "staff" },
            hashPassword(password)
        )
    );

    res.status(201).json({ username, role: "staff" });
}));

app.delete("/api/v1/users/:username", requireRole("admin"), route(async (req, res) => {
    const user = await User.findOne({ username: req.params.username });

    if (!user) {
        throw new HttpError(404, "User not found");
    }

    if (user.role === "admin") {
        throw bad("The admin account cannot be removed");
    }

    await User.deleteOne({ _id: user._id });
    await Notification.deleteMany({ user: user._id });
    await Favorite.deleteMany({ user: user._id });

    await Session.deleteMany({ userId: user._id });

    res.json({ deleted: user.username });
}));

/* ---------- cars ---------- */
function pageOf(req, defLimit = 12) {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || defLimit));

    return { page, limit, skip: (page - 1) * limit };
}

const pageOut = (items, total, p) => ({ items, total, page: p.page, limit: p.limit, pages: Math.max(1, Math.ceil(total / p.limit)) });

app.get("/api/v1/categories", route(async (req, res) => {
    const list = await Category.find().sort({ name: 1 }).lean();

    res.json(list.map((c) => c.name));
}));

app.get("/api/v1/service-types", route(async (req, res) => {
    const list = await ServiceType.find().sort({ price: 1 }).lean();

    res.json(list.map((t) => ({ name: t.name, price: t.price })));
}));

// GET /cars?page=1&limit=12&q=bmw&type=SUV&minPrice=&maxPrice=&sort=price_asc
app.get("/api/v1/cars", route(async (req, res) => {
    const p = pageOf(req);
    const filter = {};
    const q = String(req.query.q || "").trim().slice(0, 60);

    if (q) filter.name = { $regex: escapeRegex(q), $options: "i" };

    if (req.query.type) {
        const cat = await Category.findOne({ name: String(req.query.type) }).lean();
        filter.category = cat ? cat._id : null;
    }

    const min = Number(req.query.minPrice), max = Number(req.query.maxPrice);

    if (Number.isFinite(min) || Number.isFinite(max)) {
        filter.price = {};
        if (Number.isFinite(min) && req.query.minPrice !== "") filter.price.$gte = min;
        if (Number.isFinite(max) && req.query.maxPrice !== "") filter.price.$lte = max;
        if (!Object.keys(filter.price).length) delete filter.price;
    }

    const sorts = { price_asc: { price: 1 }, price_desc: { price: -1 }, name: { name: 1 }, newest: { id: -1 } };
    const sort = sorts[req.query.sort] || { id: 1 };

    const [cars, total, soldIds, reservedIds] = await Promise.all([
        Car.find(filter).populate("category", "name").sort(sort).skip(p.skip).limit(p.limit).lean(),
        Car.countDocuments(filter),
        Booking.distinct("car", { kind: "purchase", status: { $in: ["confirmed", "completed"] } }),
        Booking.distinct("car", { kind: "purchase", status: "pending" })
    ]);

    const sold = new Set(soldIds.map(String)), reserved = new Set(reservedIds.map(String));

    res.json(pageOut(cars.map((c) => carOut(c, sold.has(String(c._id)), reserved.has(String(c._id)))), total, p));
}));

app.post("/api/v1/cars", requireRole("admin"), route(async (req, res) => {
    const b = req.body || {};
    const image = b.image ? String(b.image) : "";

    if (image && !/^(images|uploads)\/[\w.\-]+$/.test(image)) {
        throw bad("image must be an uploaded file");
    }

    const typeName = text(b.type, "type", 30);
    const category = await Category.findOneAndUpdate(
        { name: typeName },
        { $setOnInsert: { name: typeName } },
        { upsert: true, returnDocument: "after" }
    );

    const lastCar = await Car.findOne().sort({ id: -1 }).select("id").lean();

    const car = await Car.create({
        id: lastCar ? lastCar.id + 1 : 1,
        name: text(b.name, "name"),
        category: category._id,
        price: amount(b.price, "price"),
        rent: amount(b.rent, "rent"),
        image,
        colors: DEFAULT_COLORS
    });

    res.status(201).json(carOut(Object.assign(car.toObject(), { category })));
}));

app.delete("/api/v1/cars/:id", requireRole("admin"), route(async (req, res) => {
    const car = await getCar(req.params.id);

    await Car.deleteOne({ id: car.id });
    await Favorite.deleteMany({ car: car._id });   // old bookings keep the car's name, so history is not lost

    if (car.image && car.image.startsWith("uploads/")) {
        const anotherCarUsesImage = await Car.exists({ image: car.image });

        if (!anotherCarUsesImage) {
            await CarImage.deleteOne({ name: car.image.slice("uploads/".length) });
            fs.unlink(path.join(__dirname, "public", car.image), () => {});   // an old copy on disk, if any
        }
    }

    res.json({ deleted: car.id });
}));

/* ---------- clients (staff and admin) ---------- */
// GET /clients?page=1&limit=10&q=text&kind=Rental
app.get("/api/v1/clients", requireRole("admin", "staff"), route(async (req, res) => {
    const p = pageOf(req, 10);
    const filter = {};
    const q = String(req.query.q || "").trim().slice(0, 60);

    if (q) {
        const rx = { $regex: escapeRegex(q), $options: "i" };
        filter.$or = [{ name: rx }, { phone: rx }];
    }

    const kinds = { Rental: "rental", "Test drive": "test_drive", Purchase: "purchase" };
    const kind = String(req.query.kind || "");

    if (kind === "Service") {
        filter._id = { $in: await ServiceAppointment.distinct("client") };
    } else if (kinds[kind]) {
        filter._id = { $in: await Booking.distinct("client", { kind: kinds[kind] }) };
    }

    const [clients, total] = await Promise.all([
        Client.find(filter).sort({ name: 1 }).skip(p.skip).limit(p.limit).lean(),
        Client.countDocuments(filter)
    ]);

    const ids = clients.map((c) => c._id);

    const [bookings, appointments] = await Promise.all([
        Booking.find({ client: { $in: ids } }).populate("user", "username").lean(),
        ServiceAppointment.find({ client: { $in: ids } }).populate("user", "username").lean()
    ]);

    const byClient = new Map();

    const add = (x, isService) => {
        const k = String(x.client);
        if (!byClient.has(k)) byClient.set(k, []);
        byClient.get(k).push(recordOut(x, isService));
    };

    bookings.forEach((x) => add(x, false));
    appointments.forEach((x) => add(x, true));

    res.json(pageOut(clients.map((c) => ({
        phone: c.phone,
        name: c.name,
        records: (byClient.get(String(c._id)) || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    })), total, p));
}));

/* ---------- dashboard numbers (staff and admin) ---------- */
app.get("/api/v1/stats", requireRole("admin", "staff"), route(async (req, res) => {
    const live = { status: { $nin: ["cancelled", "rejected"] } };

    const [cars, clients, users, pendingPurchases, bookings, appointments, byKind, bookingMonths, serviceMonths, topCars, byCategory] = await Promise.all([
        Car.countDocuments(), Client.countDocuments(), User.countDocuments(), Booking.countDocuments({ kind: "purchase", status: "pending" }),
        Booking.countDocuments(live), ServiceAppointment.countDocuments(live),
        Booking.aggregate([{ $match: live }, { $group: { _id: "$kind", count: { $sum: 1 }, revenue: { $sum: { $cond: [{ $and: [{ $eq: ["$kind", "purchase"] }, { $eq: ["$status", "pending"] }] }, 0, "$amount"] } } } }]),
        Booking.aggregate([{ $match: live }, { $group: { _id: { $substrCP: ["$date", 0, 7] }, revenue: { $sum: { $cond: [{ $and: [{ $eq: ["$kind", "purchase"] }, { $eq: ["$status", "pending"] }] }, 0, "$amount"] } }, count: { $sum: 1 } } }]),
        ServiceAppointment.aggregate([{ $match: live }, { $group: { _id: { $substrCP: ["$date", 0, 7] }, revenue: { $sum: "$price" }, count: { $sum: 1 } } }]),
        Booking.aggregate([{ $match: live }, { $group: { _id: "$carName", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 5 }]),
        Car.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "c" } }])
    ]);

    const [recentB, recentS] = await Promise.all([
        Booking.find({}).sort({ createdAt: -1 }).limit(6).populate("user", "username").lean(),
        ServiceAppointment.find({}).sort({ createdAt: -1 }).limit(6).populate("user", "username").lean()
    ]);
    const latest = recentB.map((x) => ({ ...recordOut(x, false), state: x.status }))
        .concat(recentS.map((x) => ({ ...recordOut(x, true), state: x.status || "confirmed" })))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);

    const months = new Map();

    for (const m of bookingMonths.concat(serviceMonths)) {
        const cur = months.get(m._id) || { month: m._id, revenue: 0, count: 0 };
        cur.revenue += m.revenue;
        cur.count += m.count;
        months.set(m._id, cur);
    }

    const serviceRevenue = serviceMonths.reduce((t, m) => t + m.revenue, 0);
    const kindRows = byKind.map((k) => ({ kind: KIND_LABEL[k._id], count: k.count, revenue: k.revenue }));

    if (appointments) kindRows.push({ kind: "Service", count: appointments, revenue: serviceRevenue });

    res.json({
        totals: {
            cars, clients, users, pendingPurchases,
            bookings: bookings + appointments,
            revenue: kindRows.reduce((t, k) => t + k.revenue, 0)
        },
        byKind: kindRows,
        latest,
        monthly: [...months.values()].filter((m) => /^\d{4}-\d{2}$/.test(m.month)).sort((a, b) => a.month.localeCompare(b.month)).slice(-12),
        topCars: topCars.map((c) => ({ car: c._id, count: c.count })),
        carsByCategory: byCategory.map((c) => ({ category: c.c[0] ? c.c[0].name : "Other", count: c.count }))
    });
}));

/* ---------- a customer's own bookings ---------- */
app.get("/api/v1/my", requireRole("customer"), route(async (req, res) => {
    const [bookings, appointments] = await Promise.all([
        Booking.find({ user: req.user.id }).lean(),
        ServiceAppointment.find({ user: req.user.id }).lean()
    ]);

    const mine = bookings.map((x) => recordOut(x, false)).concat(appointments.map((x) => recordOut(x, true)));

    mine.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json(mine);
}));

/* ---------- availability: one car can only be in one place at a time ---------- */
const active = { status: { $nin: ["cancelled", "rejected"] } };   // cancelled or rejected bookings free the car again
const todayStr = () => new Date().toISOString().slice(0, 10);
const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const DRIVE_MINUTES = 30;                                   // a test drive takes the car for 30 minutes

// Two requests for the same car are handled one after the other, so both cannot pass the check at the same moment.
// The lock is a record in MongoDB (unique _id), so it also works when several server instances run at once (Vercel).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function withCarLock(key, fn) {
    const id = "car:" + key;
    const giveUp = Date.now() + 8000;

    for (;;) {
        try {
            await Lock.create({ _id: id, expiresAt: new Date(Date.now() + 10000) });
            break;
        } catch (e) {
            if (e.code !== 11000) throw e;
            await Lock.deleteOne({ _id: id, expiresAt: { $lt: new Date() } });   // a lock nobody released (crashed request)
            if (Date.now() > giveUp) throw new HttpError(409, "Another request for this car is being processed. Please try again.");
            await sleep(60);
        }
    }

    try {
        return await fn();
    } finally {
        await Lock.deleteOne({ _id: id });
    }
}

const taken = (msg) => new HttpError(409, msg);

async function assertNotSold(car) {
    const p = await Booking.findOne({ car: car._id, kind: "purchase", ...active }).lean();

    if (p) {
        throw taken(p.status === "pending" ? "This car is reserved: another purchase is waiting for the admin's approval" : "This car has already been sold");
    }
}

// a rental covers the days start .. end-1 (the return day is free for the next customer)
async function assertRentalFree(car, start, end) {
    await assertNotSold(car);

    const r = await Booking.findOne({ car: car._id, kind: "rental", ...active, startDate: { $lt: end }, endDate: { $gt: start } }).lean();

    if (r) throw taken(`This car is already rented from ${r.startDate} to ${r.endDate}. Choose other dates.`);

    const d = await Booking.findOne({ car: car._id, kind: "test_drive", ...active, date: { $gte: start, $lt: end } }).lean();

    if (d) throw taken(`A test drive is booked for this car on ${d.date} at ${d.time}. Choose other dates.`);
}

async function assertDriveFree(car, day, time) {
    await assertNotSold(car);

    const r = await Booking.findOne({ car: car._id, kind: "rental", ...active, startDate: { $lte: day }, endDate: { $gt: day } }).lean();

    if (r) throw taken(`This car is rented from ${r.startDate} to ${r.endDate}. Choose another day.`);

    const same = await Booking.find({ car: car._id, kind: "test_drive", ...active, date: day }).lean();

    if (same.some((x) => x.time && Math.abs(minutes(x.time) - minutes(time)) < DRIVE_MINUTES)) {
        throw taken("This time is already booked for a test drive. Choose another time.");
    }
}

async function assertPurchasable(car) {
    await assertNotSold(car);

    const r = await Booking.findOne({ car: car._id, kind: "rental", ...active, endDate: { $gte: todayStr() } }).lean();

    if (r) throw taken(`This car is booked for rental until ${r.endDate}, so it cannot be sold now.`);
}

// GET /cars/:id/availability  -> what is already taken, so the website can show it before the customer tries
app.get("/api/v1/cars/:id/availability", route(async (req, res) => {
    const car = await getCar(req.params.id);
    const t = todayStr();

    const [purchase, rentals, drives] = await Promise.all([
        Booking.findOne({ car: car._id, kind: "purchase", ...active }).lean(),
        Booking.find({ car: car._id, kind: "rental", ...active, endDate: { $gte: t } }).sort({ startDate: 1 }).lean(),
        Booking.find({ car: car._id, kind: "test_drive", ...active, date: { $gte: t } }).sort({ date: 1, time: 1 }).lean()
    ]);

    res.json({
        sold: !!purchase && purchase.status !== "pending",
        reserved: !!purchase && purchase.status === "pending",
        rentals: rentals.map((r) => ({ start: r.startDate, end: r.endDate })),
        testDrives: drives.map((d) => ({ date: d.date, time: d.time }))
    });
}));

/* ---------- bookings ---------- */
app.post("/api/v1/rentals", route(async (req, res) => {
    const b = req.body || {};
    const car = await getCar(b.carId);
    const color = colorOf(car, b.color);

    const start = date(b.start, "start");
    const end = date(b.end, "end");
    const days = Math.round(
        (new Date(end) - new Date(start)) / 864e5
    );

    if (days < 1 || days > 90) {
        throw bad("A rental must be between 1 and 90 days");
    }

    if (start < todayStr()) {
        throw bad("The pick-up date cannot be in the past");
    }

    let total = days * car.rent;

    if (days >= 7) {
        total = Math.round(total * 0.9);
    }

    const w = who(req, b);

    res.status(201).json(await withCarLock(car.id, async () => {
        await assertRentalFree(car, start, end);

        return saveBooking(w, {
            kind: "rental", car: car._id, carName: car.name, color,
            date: start, startDate: start, endDate: end, days, amount: total
        });
    }));
}));

app.post("/api/v1/test-drives", route(async (req, res) => {
    const b = req.body || {};
    const car = await getCar(b.carId);
    const color = colorOf(car, b.color);

    const when = date(b.date, "date");
    const time = text(b.time, "time", 5);

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
        throw bad("time must look like 13:00");
    }

    if (when < todayStr()) {
        throw bad("The date cannot be in the past");
    }

    const w = who(req, b);

    res.status(201).json(await withCarLock(car.id, async () => {
        await assertDriveFree(car, when, time);

        return saveBooking(w, {
            kind: "test_drive", car: car._id, carName: car.name, color,
            date: when, time, amount: 0
        });
    }));
}));

/* ---------- buying a car: paperwork date + ID card photo + admin approval ---------- */

// Step 1: the buyer uploads a photo of the ID card (raw image bytes). It stays private.
app.post(
    "/api/v1/id-documents",
    express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: "4mb" }),
    route(async (req, res) => {
        if (!Buffer.isBuffer(req.body) || !req.body.length) {
            throw bad("Choose a JPG, PNG or WebP photo of the ID card (max 4 MB)");
        }

        const ext = imageType(req.body);

        if (!ext) {
            throw bad("That file is not a valid JPG, PNG or WebP image");
        }

        if (await IdDocument.countDocuments({ owner: req.user.id, attached: false }) >= 5) {
            throw new HttpError(429, "Too many unused ID photos. Finish a purchase first.");
        }

        const doc = await IdDocument.create({
            owner: req.user.id,
            contentType: ext === "jpg" ? "image/jpeg" : "image/" + ext,
            size: req.body.length,
            data: req.body
        });

        res.status(201).json({ id: doc._id });
    })
);

// Step 2: the purchase itself. It waits for the admin ("pending") and the car is reserved meanwhile.
app.post("/api/v1/purchases", route(async (req, res) => {
    const b = req.body || {};
    const car = await getCar(b.carId);
    const color = colorOf(car, b.color);
    const pay = text(b.payment, "payment", 40);
    const paperwork = date(b.paperworkDate, "paperworkDate");

    if (paperwork < todayStr()) {
        throw bad("The paperwork date cannot be in the past");
    }

    if (paperwork > new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10)) {
        throw bad("Choose a paperwork date within the next 90 days");
    }

    const doc = mongoose.isValidObjectId(b.idDocumentId)
        ? await IdDocument.findOne({ _id: b.idDocumentId, owner: req.user.id, attached: false })
        : null;

    if (!doc) {
        throw bad("Upload a photo of the ID card first");
    }

    const w = who(req, b);

    const result = await withCarLock(car.id, async () => {
        await assertPurchasable(car);

        const saved = await saveBooking(w, {
            kind: "purchase", car: car._id, carName: car.name, color, status: "pending",
            date: todayStr(), paperworkDate: paperwork, paymentMethod: pay, amount: car.price
        }, pay);

        await IdDocument.updateOne({ _id: doc._id }, { booking: saved.bookingId, attached: true });

        return saved;
    });

    res.status(201).json(result);
}));

const PURCHASE_FILTERS = { pending: ["pending"], approved: ["confirmed", "completed"], rejected: ["rejected"] };

// GET /purchases?status=pending|approved|rejected&page=1  (admin): the approvals list
app.get("/api/v1/purchases", requireRole("admin"), route(async (req, res) => {
    const p = pageOf(req, 10);
    const statuses = PURCHASE_FILTERS[req.query.status] || PURCHASE_FILTERS.pending;
    const filter = { kind: "purchase", status: { $in: statuses } };

    const [list, total] = await Promise.all([
        Booking.find(filter).populate("client", "name phone").populate("user", "username").sort({ createdAt: -1 }).skip(p.skip).limit(p.limit).lean(),
        Booking.countDocuments(filter)
    ]);

    const withPhoto = new Set((await IdDocument.distinct("booking", { booking: { $in: list.map((x) => x._id) } })).map(String));

    res.json(pageOut(list.map((x) => ({
        id: x._id,
        car: x.carName,
        color: x.color || "",
        colorHex: x.color ? hexOf(x.color) : "",
        clientName: x.client ? x.client.name : "",
        clientPhone: x.client ? x.client.phone : "",
        username: x.user ? x.user.username : "",
        amount: x.amount,
        paymentMethod: x.paymentMethod || "",
        paperworkDate: x.paperworkDate || "",
        status: PURCHASE_STATUS[x.status] || x.status,
        note: x.decisionNote || "",
        hasIdPhoto: withPhoto.has(String(x._id)),
        createdAt: x.createdAt
    })), total, p));
}));

// POST /purchases/:id/decision  { decision: "approve" | "reject", note }  (admin)
app.post("/api/v1/purchases/:id/decision", requireRole("admin"), route(async (req, res) => {
    const b = req.body || {};

    if (!mongoose.isValidObjectId(req.params.id)) throw bad("invalid id");
    if (b.decision !== "approve" && b.decision !== "reject") throw bad('decision must be "approve" or "reject"');

    const note = b.note ? String(b.note).replace(/[<>]/g, "").trim().slice(0, 200) : "";
    const approve = b.decision === "approve";

    // only a purchase that is still waiting can be decided, and only once
    const booking = await Booking.findOneAndUpdate(
        { _id: req.params.id, kind: "purchase", status: "pending" },
        { $set: { status: approve ? "confirmed" : "rejected", decisionNote: note, decidedBy: req.user.id, decidedAt: new Date() } },
        { returnDocument: "after" }
    );

    if (!booking) {
        if (await Booking.exists({ _id: req.params.id, kind: "purchase" })) throw new HttpError(409, "This purchase was already decided");
        throw new HttpError(404, "Purchase not found");
    }

    if (!approve) {
        await Payment.updateMany({ booking: booking._id }, { status: "cancelled" });   // the car is free again
    }

    await notify(
        booking.user,
        approve ? "Purchase approved" : "Purchase rejected",
        approve ? `Your purchase of ${booking.carName} was approved. Please come on ${booking.paperworkDate} with your ID to finish the paperwork.`
            : `Your purchase of ${booking.carName} was rejected.${note ? " Reason: " + note : ""}`
    );

    res.json({ id: booking._id, status: PURCHASE_STATUS[booking.status] });
}));

// GET /purchases/:id/id-photo : only the admin and the buyer himself may look at the ID card
app.get("/api/v1/purchases/:id/id-photo", route(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw bad("invalid id");

    const booking = await Booking.findOne({ _id: req.params.id, kind: "purchase" }).lean();

    if (!booking) throw new HttpError(404, "Purchase not found");

    const owner = booking.user && String(booking.user) === String(req.user.id);

    if (req.user.role !== "admin" && !owner) {
        throw new HttpError(403, "You do not have permission to do this");
    }

    const doc = await IdDocument.findOne({ booking: booking._id });

    if (!doc) throw new HttpError(404, "No ID photo was uploaded for this purchase");

    res.setHeader("Content-Type", doc.contentType);
    res.setHeader("Cache-Control", "private, no-store");
    res.send(doc.data);
}));

app.post("/api/v1/services", route(async (req, res) => {
    const b = req.body || {};
    const type = text(b.type, "type", 40);
    const serviceType = await ServiceType.findOne({ name: type }).lean();

    if (!serviceType) {
        throw bad("Unknown service type");
    }

    const w = who(req, b);
    const client = await findClient(w);

    const appointment = await ServiceAppointment.create({
        client: client._id, user: w.userId, serviceType: serviceType._id, serviceName: serviceType.name,
        vehicle: text(b.car, "car"), date: date(b.date, "date"), price: serviceType.price
    });

    await notify(w.userId, "Service booked", `${serviceType.name} - ${appointment.date}`);

    res.status(201).json({ record: recordOut(appointment, true), client: { name: client.name, phone: client.phone } });
}));

/* ---------- customer assistant (Gemini) ---------- */
const money = (n) => "EGP " + Number(n).toLocaleString("en-US");
let catalogueCache = { at: 0, text: "" };

// What the assistant knows: our real cars, prices, availability and service prices (no customer data at all).
async function catalogueText() {
    if (Date.now() - catalogueCache.at < 30000) {
        return catalogueCache.text;
    }

    const [cars, soldIds, reservedIds, rentals, services] = await Promise.all([
        Car.find().populate("category", "name").sort({ id: 1 }).lean(),
        Booking.distinct("car", { kind: "purchase", status: { $in: ["confirmed", "completed"] } }),
        Booking.distinct("car", { kind: "purchase", status: "pending" }),
        Booking.find({ kind: "rental", ...active, endDate: { $gte: todayStr() } }).sort({ startDate: 1 }).lean(),
        ServiceType.find().sort({ price: 1 }).lean()
    ]);

    const sold = new Set(soldIds.map(String)), reserved = new Set(reservedIds.map(String));

    const lines = cars.map((c) => {
        const state = sold.has(String(c._id)) ? "SOLD" : reserved.has(String(c._id)) ? "RESERVED (a purchase is waiting for approval)" : "available";
        const taken = rentals.filter((r) => String(r.car) === String(c._id)).map((r) => `${r.startDate} to ${r.endDate}`);

        return `#${c.id} ${c.name} | ${c.category ? c.category.name : "?"} | price ${money(c.price)} | rent ${money(c.rent)} per day | colours: ${(c.colors && c.colors.length ? c.colors : DEFAULT_COLORS).map((x) => x.name).join(", ")} | ${state}` +
            (taken.length ? ` | rented on: ${taken.join("; ")}` : "");
    });

    const text = (lines.length ? lines.join("\n") : "(no cars yet)") +
        "\n\nSERVICES (maintenance prices)\n" + (services.length ? services.map((x) => `${x.name}: ${money(x.price)}`).join("\n") : "(none)");

    catalogueCache = { at: Date.now(), text };

    return text;
}

const askLog = new Map();   // user id -> times of recent questions

app.post("/api/v1/assistant", route(async (req, res) => {
    const list = (req.body || {}).messages;

    if (!Array.isArray(list) || !list.length || list.length > 40) {
        throw bad("messages must be a list of 1 to 40 items");
    }

    const messages = list.slice(-10).map((m) => {
        if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") {
            throw bad("each message needs a role (user or assistant) and text");
        }

        const content = m.content.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim();

        if (!content || content.length > 800) {
            throw bad("each message must be 1 to 800 characters");
        }

        return { role: m.role, content };
    });

    if (messages[messages.length - 1].role !== "user") {
        throw bad("the last message must be from the user");
    }

    while (messages[0].role !== "user") {
        messages.shift();
    }

    // 15 questions per 10 minutes per person keeps the free Gemini quota for everybody
    const now = Date.now();
    const recent = (askLog.get(String(req.user.id)) || []).filter((t) => now - t < 10 * 60 * 1000);

    if (recent.length >= 15) {
        throw new HttpError(429, "You asked many questions. Please wait a few minutes and ask again.");
    }

    recent.push(now);
    askLog.set(String(req.user.id), recent);

    try {
        const raw = await askGemini(systemPrompt(await catalogueText()), messages);
        const { text, ids } = splitCars(raw);
        const found = ids.length ? await Car.find({ id: { $in: ids } }).select("id name").lean() : [];

        res.json({ reply: text, cars: ids.map((id) => found.find((c) => c.id === id)).filter(Boolean).map((c) => ({ id: c.id, name: c.name })) });
    } catch (e) {
        if (e instanceof AssistantError) {
            throw new HttpError(e.status, e.message);
        }

        throw e;
    }
}));

/* ---------- notifications and favourites (the logged-in user's own) ---------- */
app.get("/api/v1/notifications", route(async (req, res) => {
    const list = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50).lean();

    res.json(list.map((n) => ({ id: n._id, title: n.title, message: n.message, read: n.read, createdAt: n.createdAt })));
}));

app.post("/api/v1/notifications/:id/read", route(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw bad("invalid id");

    const r = await Notification.updateOne({ _id: req.params.id, user: req.user.id }, { read: true });

    if (!r.matchedCount) throw new HttpError(404, "Notification not found");

    res.json({ read: true });
}));

app.get("/api/v1/favorites", route(async (req, res) => {
    const list = await Favorite.find({ user: req.user.id }).populate("car", "id").lean();

    res.json(list.filter((f) => f.car).map((f) => f.car.id));
}));

app.put("/api/v1/favorites/:carId", route(async (req, res) => {
    const car = await getCar(req.params.carId);

    await Favorite.updateOne({ user: req.user.id, car: car._id }, { $setOnInsert: { user: req.user.id, car: car._id } }, { upsert: true });

    res.json({ favorite: car.id });
}));

app.delete("/api/v1/favorites/:carId", route(async (req, res) => {
    const car = await getCar(req.params.carId);

    await Favorite.deleteOne({ user: req.user.id, car: car._id });

    res.json({ removed: car.id });
}));

/* ---------- car photo upload (admin only) ---------- */
const UPLOAD_DIR = path.join(__dirname, "public", "uploads");

function imageType(b) {
    if (b.length > 12) {
        if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
            return "jpg";
        }

        if (
            b.subarray(0, 8).equals(
                Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
            )
        ) {
            return "png";
        }

        if (
            b.subarray(0, 4).toString() === "RIFF" &&
            b.subarray(8, 12).toString() === "WEBP"
        ) {
            return "webp";
        }
    }

    return null;
}

app.post(
    "/api/v1/uploads",
    requireRole("admin"),
    express.raw({
        type: ["image/jpeg", "image/png", "image/webp"],
        limit: "4mb"
    }),
    route(async (req, res) => {
        if (!Buffer.isBuffer(req.body) || !req.body.length) {
            throw bad("Choose a JPG, PNG or WebP image (max 4 MB)");
        }

        const ext = imageType(req.body);

        if (!ext) {
            throw bad("That file is not a valid JPG, PNG or WebP image");
        }

        const name = crypto.randomBytes(8).toString("hex") + "." + ext;

        await CarImage.create({ name, contentType: IMAGE_TYPES[ext], size: req.body.length, data: req.body });

        res.status(201).json({ path: "uploads/" + name });
    })
);

/* ---------- the website (built React app), only when `npm run build` was run in /client ---------- */
const DIST = path.join(__dirname, "client", "dist");

if (fs.existsSync(path.join(DIST, "index.html"))) {
    app.use(express.static(DIST));
    app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => res.sendFile(path.join(DIST, "index.html")));
}

/* ---------- errors ---------- */
app.use("/api", (req, res) => {
    res.status(404).json({ error: "Not found" });
});

app.use((err, req, res, next) => {
    console.error(err);

    res.status(err.status || 500).json({
        error:
            err.type === "entity.too.large"
                ? "Image is too large (max 4 MB)"
                : "Invalid request"
    });
});

/* ---------- start server after MongoDB connects ---------- */
try { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); } catch (e) { /* read-only disk is fine: photos live in MongoDB */ }

// Photos uploaded before this version are files in public/uploads: copy each one into MongoDB, once.
async function importOldPhotos() {
    let files = [];

    try { files = fs.readdirSync(UPLOAD_DIR); } catch (e) { return; }

    let n = 0;

    for (const name of files) {
        const ext = name.split(".").pop().toLowerCase();

        if (!IMAGE_TYPES[ext] || !/^[\w.\-]{1,80}$/.test(name) || await CarImage.exists({ name })) continue;

        const data = fs.readFileSync(path.join(UPLOAD_DIR, name));

        if (data.length && data.length <= 5 * 1024 * 1024 && imageType(data)) {
            await CarImage.create({ name, contentType: IMAGE_TYPES[ext], size: data.length, data });
            n++;
        }
    }

    if (n) console.log(`${n} car photo(s) copied from public/uploads into MongoDB`);
}

// The starting catalogue (52 cars with specs and colours, services, admin) is added once per catalogue version,
// so a new or older database is filled automatically. Cars the admin deletes later do not come back.
const CATALOGUE_VERSION = 2;

async function syncCatalogue() {
    const done = await Meta.findOne({ key: "catalogue" });

    if (done && done.value >= CATALOGUE_VERSION) return;

    console.log("Adding the starting catalogue (only what is missing)...");
    await seedCatalogue();
    await Meta.updateOne({ key: "catalogue" }, { $set: { value: CATALOGUE_VERSION } }, { upsert: true });
}

// Everything that must happen once before the first request: connect, small fixes, photos, catalogue.
let ready = null;

function init() {
    if (!ready) {
        ready = connectDB()
            .then(async () => {
                // purchases made before the approval step existed have no paperwork date: treat them as already approved
                const old = await Booking.updateMany({ kind: "purchase", status: "pending", paperworkDate: { $exists: false } }, { status: "confirmed" });
                if (old.modifiedCount) console.log(`${old.modifiedCount} older purchase(s) marked as approved`);
                await importOldPhotos();
                await syncCatalogue();
            })
            .catch((e) => { ready = null; throw e; });   // try again on the next request
    }

    return ready;
}

if (require.main === module) {
    // npm start / Render / your own computer: a normal long-running server
    init()
        .then(() => {
            app.listen(PORT, () => {
                console.log(`Autowise Motors running at http://localhost:${PORT}`);
            });
        })
        .catch((error) => {
            console.error("Server startup failed:", error.message);
            process.exit(1);
        });
} else {
    // Vercel (api/index.js): there is no long-running server, so every request waits for init() first
    module.exports = app;
}

module.exports.init = init;
