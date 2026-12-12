// Starting data shared by seed.js and migrate.js
const SERVICES = {
    "Oil change": 800,
    "Brake inspection": 1200,
    "Tyre rotation": 400,
    "AC check": 900,
    "Full service": 2500
};

// Body colours a customer can choose. The website paints the car in the chosen hex.
const PALETTE = {
    ruby:      { name: "Ruby Red",       hex: "#c8102e" },
    pearl:     { name: "Pearl White",    hex: "#eeeeea" },
    onyx:      { name: "Onyx Black",     hex: "#16171a" },
    graphite:  { name: "Graphite Grey",  hex: "#5b6068" },
    silver:    { name: "Silver",         hex: "#b9bec6" },
    ocean:     { name: "Ocean Blue",     hex: "#1f4fb0" },
    forest:    { name: "Forest Green",   hex: "#1f5b46" },
    sunset:    { name: "Sunset Orange",  hex: "#e26a1b" },
    teal:      { name: "Deep Teal",      hex: "#0f6d75" },
    gold:      { name: "Champagne Gold", hex: "#c3a266" },
    burgundy:  { name: "Burgundy",       hex: "#6b1424" },
    yellow:    { name: "Racing Yellow",  hex: "#e6c016" }
};

const pick = (...keys) => keys.map((k) => ({ name: PALETTE[k].name, hex: PALETTE[k].hex }));

// Used for any car that has no colours of its own (for example a car the admin adds later).
const DEFAULT_COLORS = pick("pearl", "onyx", "silver", "ruby", "ocean");

const CARS = [
    { id: 1, name: "Ford Focus", type: "Hatchback", price: 650000, rent: 1200, image: "images/focus.jpg", colors: pick("ruby", "pearl", "onyx", "ocean", "graphite") },
    { id: 2, name: "Toyota Fortuner", type: "SUV", price: 3800000, rent: 3500, image: "images/fortuner.jpg", colors: pick("pearl", "onyx", "graphite", "silver", "burgundy") },
    { id: 3, name: "BMW 3 Series", type: "Sedan", price: 3500000, rent: 3000, image: "images/bmw-3-series.jpg", colors: pick("onyx", "pearl", "ocean", "graphite", "ruby") },
    { id: 4, name: "Nissan Sunny", type: "Sedan", price: 750000, rent: 900, image: "images/sunny.jpg", colors: pick("pearl", "silver", "ruby", "onyx", "ocean") },
    { id: 5, name: "Hyundai Tucson", type: "SUV", price: 1100000, rent: 1800, image: "images/tucson.jpg", colors: pick("pearl", "graphite", "forest", "ruby", "onyx") },
    { id: 6, name: "BMW M3 E30", type: "Classic coupe", price: 2500000, rent: 4000, image: "images/bmw-m3-e30.jpg", colors: pick("pearl", "onyx", "ruby", "yellow", "ocean") },
    { id: 7, name: "Volkswagen ID.4", type: "Electric", price: 1950000, rent: 2500, image: "images/id4.jpg", colors: pick("graphite", "pearl", "teal", "ocean", "onyx") },
    { id: 8, name: "Jeep Grand Cherokee SRT", type: "SUV", price: 4800000, rent: 5500, image: "images/jeep-grand-cherokee.jpg", colors: pick("graphite", "onyx", "ruby", "pearl", "sunset") },
    { id: 9, name: "Honda Accord", type: "Sedan", price: 900000, rent: 1300, image: "images/accord.jpg", colors: pick("onyx", "pearl", "silver", "burgundy", "ocean") },
    { id: 10, name: "Tesla Model 3", type: "Electric", price: 2400000, rent: 3200, image: "images/tesla-model-3.jpg", colors: pick("pearl", "onyx", "ruby", "ocean", "silver") },

    // --- new cars ---
    { id: 11, name: "Kia Sportage", type: "SUV", price: 1350000, rent: 2000, image: "", colors: pick("ruby", "pearl", "graphite", "forest", "onyx") },
    { id: 12, name: "Toyota Corolla", type: "Sedan", price: 850000, rent: 1100, image: "", colors: pick("pearl", "silver", "onyx", "ruby", "ocean") },
    { id: 13, name: "Hyundai Elantra", type: "Sedan", price: 950000, rent: 1200, image: "", colors: pick("graphite", "pearl", "ruby", "ocean", "onyx") },
    { id: 14, name: "Mercedes-Benz C-Class", type: "Sedan", price: 3200000, rent: 3800, image: "", colors: pick("silver", "onyx", "pearl", "ocean", "burgundy") },
    { id: 15, name: "Audi A4", type: "Sedan", price: 2900000, rent: 3400, image: "", colors: pick("graphite", "pearl", "onyx", "ruby", "teal") },
    { id: 16, name: "Porsche 911 Carrera", type: "Coupe", price: 9500000, rent: 9000, image: "", colors: pick("yellow", "onyx", "pearl", "ruby", "ocean", "silver") },
    { id: 17, name: "Chevrolet Camaro", type: "Coupe", price: 3900000, rent: 4200, image: "", colors: pick("yellow", "ruby", "onyx", "ocean", "sunset") },
    { id: 18, name: "Ford Mustang GT", type: "Coupe", price: 4300000, rent: 4500, image: "", colors: pick("ruby", "ocean", "onyx", "pearl", "sunset") },
    { id: 19, name: "Toyota Hilux", type: "Pickup", price: 1900000, rent: 2600, image: "", colors: pick("pearl", "graphite", "onyx", "forest", "ruby") },
    { id: 20, name: "Ford Ranger", type: "Pickup", price: 2100000, rent: 2700, image: "", colors: pick("sunset", "graphite", "pearl", "onyx", "ocean") },
    { id: 21, name: "Nissan Qashqai", type: "SUV", price: 1250000, rent: 1900, image: "", colors: pick("pearl", "ruby", "graphite", "ocean", "onyx") },
    { id: 22, name: "Volkswagen Golf GTI", type: "Hatchback", price: 1800000, rent: 2200, image: "", colors: pick("ruby", "pearl", "onyx", "ocean", "graphite") },
    { id: 23, name: "Kia Picanto", type: "Hatchback", price: 520000, rent: 800, image: "", colors: pick("yellow", "pearl", "ruby", "ocean", "silver") },
    { id: 24, name: "Hyundai Ioniq 5", type: "Electric", price: 2300000, rent: 2900, image: "", colors: pick("silver", "pearl", "teal", "onyx", "graphite") },
    { id: 25, name: "BYD Seal", type: "Electric", price: 1750000, rent: 2400, image: "", colors: pick("ocean", "pearl", "onyx", "ruby", "graphite") },
    { id: 26, name: "Range Rover Sport", type: "SUV", price: 7800000, rent: 7000, image: "", colors: pick("onyx", "pearl", "forest", "graphite", "gold") },
    { id: 27, name: "Mini Cooper", type: "Hatchback", price: 1500000, rent: 2000, image: "", colors: pick("ruby", "pearl", "onyx", "teal", "yellow") },
    // --- 25 more cars (ids 28-52) ---
    { id: 28, name: "Toyota Land Cruiser 300", type: "SUV", price: 7900000, rent: 8000, image: "", colors: pick("pearl", "onyx", "graphite", "silver", "burgundy") },
    { id: 29, name: "Mercedes-Benz G-Class", type: "SUV", price: 14500000, rent: 14000, image: "", colors: pick("onyx", "pearl", "forest", "graphite", "silver") },
    { id: 30, name: "BMW X5", type: "SUV", price: 5900000, rent: 5500, image: "", colors: pick("onyx", "pearl", "ocean", "graphite", "burgundy") },
    { id: 31, name: "Audi Q7", type: "SUV", price: 5400000, rent: 5200, image: "", colors: pick("graphite", "pearl", "onyx", "ocean", "silver") },
    { id: 32, name: "Mazda CX-5", type: "SUV", price: 1900000, rent: 2300, image: "", colors: pick("ruby", "pearl", "graphite", "onyx", "silver") },
    { id: 33, name: "MG ZS", type: "SUV", price: 1050000, rent: 1500, image: "", colors: pick("pearl", "onyx", "ruby", "ocean", "silver") },
    { id: 34, name: "Chery Tiggo 7 Pro", type: "SUV", price: 1250000, rent: 1700, image: "", colors: pick("pearl", "onyx", "graphite", "ruby", "ocean") },
    { id: 35, name: "Geely Coolray", type: "SUV", price: 1300000, rent: 1800, image: "", colors: pick("pearl", "onyx", "ruby", "ocean", "sunset") },
    { id: 36, name: "Renault Duster", type: "SUV", price: 1100000, rent: 1600, image: "", colors: pick("sunset", "pearl", "graphite", "onyx", "forest") },
    { id: 37, name: "Suzuki Swift", type: "Hatchback", price: 780000, rent: 1000, image: "", colors: pick("yellow", "pearl", "ruby", "ocean", "silver") },
    { id: 38, name: "Skoda Octavia", type: "Sedan", price: 1500000, rent: 1900, image: "", colors: pick("pearl", "graphite", "onyx", "ruby", "ocean") },
    { id: 39, name: "Honda Civic", type: "Sedan", price: 1650000, rent: 2000, image: "", colors: pick("pearl", "onyx", "ruby", "ocean", "graphite") },
    { id: 40, name: "Mazda 3", type: "Sedan", price: 1450000, rent: 1800, image: "", colors: pick("ruby", "pearl", "graphite", "onyx", "silver") },
    { id: 41, name: "Kia Cerato", type: "Sedan", price: 1000000, rent: 1200, image: "", colors: pick("pearl", "silver", "onyx", "ruby", "ocean") },
    { id: 42, name: "Mercedes-Benz E-Class", type: "Sedan", price: 4600000, rent: 4800, image: "", colors: pick("silver", "onyx", "pearl", "ocean", "burgundy") },
    { id: 43, name: "Lexus ES", type: "Sedan", price: 4100000, rent: 4500, image: "", colors: pick("pearl", "onyx", "graphite", "burgundy", "silver") },
    { id: 44, name: "Lamborghini Huracan", type: "Coupe", price: 18500000, rent: 18000, image: "", colors: pick("yellow", "sunset", "onyx", "pearl", "forest") },
    { id: 45, name: "Ferrari 488 GTB", type: "Coupe", price: 21000000, rent: 20000, image: "", colors: pick("ruby", "yellow", "onyx", "pearl", "graphite") },
    { id: 46, name: "Nissan GT-R", type: "Coupe", price: 9800000, rent: 9500, image: "", colors: pick("pearl", "onyx", "graphite", "ruby", "ocean") },
    { id: 47, name: "Toyota GR Supra", type: "Coupe", price: 5800000, rent: 6000, image: "", colors: pick("ruby", "pearl", "onyx", "yellow", "graphite") },
    { id: 48, name: "Dodge Challenger", type: "Coupe", price: 4700000, rent: 5000, image: "", colors: pick("sunset", "onyx", "ruby", "ocean", "graphite") },
    { id: 49, name: "Mitsubishi Triton", type: "Pickup", price: 1700000, rent: 2400, image: "", colors: pick("pearl", "graphite", "onyx", "ruby", "forest") },
    { id: 50, name: "Isuzu D-Max", type: "Pickup", price: 1650000, rent: 2300, image: "", colors: pick("pearl", "onyx", "silver", "ocean", "sunset") },
    { id: 51, name: "Tesla Model Y", type: "Electric", price: 2900000, rent: 3500, image: "", colors: pick("pearl", "onyx", "ruby", "ocean", "silver") },
    { id: 52, name: "Porsche Taycan", type: "Electric", price: 6900000, rent: 7500, image: "", colors: pick("graphite", "onyx", "pearl", "ocean", "silver") }
];


// Specs per car id. Figures are approximate (typical version of each model); the website says so.
const SPECS = {
    "1": {
        "engine": "1.5L turbo, 4-cyl",
        "power": "182 hp",
        "accel": "8.3 s",
        "gearbox": "6-speed auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "2": {
        "engine": "2.8L turbo diesel",
        "power": "204 hp",
        "accel": "10.5 s",
        "gearbox": "6-speed auto",
        "drive": "4WD",
        "fuel": "Diesel",
        "seats": 7
    },
    "3": {
        "engine": "2.0L turbo, 4-cyl",
        "power": "258 hp",
        "accel": "5.8 s",
        "gearbox": "8-speed auto",
        "drive": "RWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "4": {
        "engine": "1.5L, 4-cyl",
        "power": "99 hp",
        "accel": "12.0 s",
        "gearbox": "CVT auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "5": {
        "engine": "1.6L turbo, 4-cyl",
        "power": "177 hp",
        "accel": "8.9 s",
        "gearbox": "7-speed DCT",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "6": {
        "engine": "2.3L, 4-cyl",
        "power": "195 hp",
        "accel": "6.7 s",
        "gearbox": "5-speed manual",
        "drive": "RWD",
        "fuel": "Petrol",
        "seats": 4
    },
    "7": {
        "engine": "Electric, 77 kWh battery",
        "power": "204 hp",
        "accel": "8.5 s",
        "gearbox": "Single-speed",
        "drive": "RWD",
        "fuel": "Electric, ~520 km range",
        "seats": 5
    },
    "8": {
        "engine": "6.4L V8",
        "power": "475 hp",
        "accel": "4.8 s",
        "gearbox": "8-speed auto",
        "drive": "AWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "9": {
        "engine": "1.5L turbo, 4-cyl",
        "power": "192 hp",
        "accel": "7.5 s",
        "gearbox": "CVT auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "10": {
        "engine": "Dual electric motor",
        "power": "~340 hp",
        "accel": "4.4 s",
        "gearbox": "Single-speed",
        "drive": "AWD",
        "fuel": "Electric, ~580 km range",
        "seats": 5
    },
    "11": {
        "engine": "1.6L turbo, 4-cyl",
        "power": "177 hp",
        "accel": "9.0 s",
        "gearbox": "7-speed DCT",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "12": {
        "engine": "1.6L, 4-cyl",
        "power": "122 hp",
        "accel": "10.6 s",
        "gearbox": "CVT auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "13": {
        "engine": "1.6L, 4-cyl",
        "power": "128 hp",
        "accel": "10.5 s",
        "gearbox": "6-speed auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "14": {
        "engine": "1.5L turbo mild-hybrid",
        "power": "204 hp",
        "accel": "7.3 s",
        "gearbox": "9-speed auto",
        "drive": "RWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "15": {
        "engine": "2.0L turbo, 4-cyl",
        "power": "190 hp",
        "accel": "7.3 s",
        "gearbox": "7-speed S tronic",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "16": {
        "engine": "3.0L twin-turbo flat-6",
        "power": "385 hp",
        "accel": "4.2 s",
        "gearbox": "8-speed PDK",
        "drive": "RWD",
        "fuel": "Petrol",
        "seats": 4
    },
    "17": {
        "engine": "6.2L V8",
        "power": "455 hp",
        "accel": "4.0 s",
        "gearbox": "10-speed auto",
        "drive": "RWD",
        "fuel": "Petrol",
        "seats": 4
    },
    "18": {
        "engine": "5.0L V8",
        "power": "450 hp",
        "accel": "4.3 s",
        "gearbox": "10-speed auto",
        "drive": "RWD",
        "fuel": "Petrol",
        "seats": 4
    },
    "19": {
        "engine": "2.8L turbo diesel",
        "power": "204 hp",
        "accel": "10.5 s",
        "gearbox": "6-speed auto",
        "drive": "4WD",
        "fuel": "Diesel",
        "seats": 5
    },
    "20": {
        "engine": "2.0L bi-turbo diesel",
        "power": "210 hp",
        "accel": "10.0 s",
        "gearbox": "10-speed auto",
        "drive": "4WD",
        "fuel": "Diesel",
        "seats": 5
    },
    "21": {
        "engine": "1.3L turbo mild-hybrid",
        "power": "158 hp",
        "accel": "9.9 s",
        "gearbox": "CVT auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "22": {
        "engine": "2.0L turbo, 4-cyl",
        "power": "245 hp",
        "accel": "6.2 s",
        "gearbox": "7-speed DSG",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "23": {
        "engine": "1.2L, 4-cyl",
        "power": "83 hp",
        "accel": "13.0 s",
        "gearbox": "4-speed auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "24": {
        "engine": "Electric, 77.4 kWh battery",
        "power": "225 hp",
        "accel": "7.4 s",
        "gearbox": "Single-speed",
        "drive": "RWD",
        "fuel": "Electric, ~450 km range",
        "seats": 5
    },
    "25": {
        "engine": "Electric, 82.5 kWh battery",
        "power": "313 hp",
        "accel": "5.9 s",
        "gearbox": "Single-speed",
        "drive": "RWD",
        "fuel": "Electric, ~570 km range",
        "seats": 5
    },
    "26": {
        "engine": "3.0L turbo mild-hybrid I6",
        "power": "395 hp",
        "accel": "5.9 s",
        "gearbox": "8-speed auto",
        "drive": "AWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "27": {
        "engine": "1.5L turbo, 3-cyl",
        "power": "136 hp",
        "accel": "7.8 s",
        "gearbox": "7-speed DCT",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 4
    },
    "28": {
        "engine": "3.5L twin-turbo V6",
        "power": "409 hp",
        "accel": "6.7 s",
        "gearbox": "10-speed auto",
        "drive": "4WD",
        "fuel": "Petrol",
        "seats": 7
    },
    "29": {
        "engine": "4.0L twin-turbo V8",
        "power": "416 hp",
        "accel": "5.6 s",
        "gearbox": "9-speed auto",
        "drive": "AWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "30": {
        "engine": "3.0L turbo I6",
        "power": "340 hp",
        "accel": "5.5 s",
        "gearbox": "8-speed auto",
        "drive": "AWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "31": {
        "engine": "3.0L turbo V6",
        "power": "340 hp",
        "accel": "5.9 s",
        "gearbox": "8-speed auto",
        "drive": "AWD",
        "fuel": "Petrol",
        "seats": 7
    },
    "32": {
        "engine": "2.5L, 4-cyl",
        "power": "187 hp",
        "accel": "9.2 s",
        "gearbox": "6-speed auto",
        "drive": "AWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "33": {
        "engine": "1.5L, 4-cyl",
        "power": "106 hp",
        "accel": "11 s",
        "gearbox": "CVT auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "34": {
        "engine": "1.5L turbo, 4-cyl",
        "power": "147 hp",
        "accel": "9.5 s",
        "gearbox": "CVT auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "35": {
        "engine": "1.5L turbo, 3-cyl",
        "power": "177 hp",
        "accel": "7.9 s",
        "gearbox": "7-speed DCT",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "36": {
        "engine": "1.3L turbo, 4-cyl",
        "power": "150 hp",
        "accel": "9.5 s",
        "gearbox": "6-speed auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "37": {
        "engine": "1.2L, 4-cyl",
        "power": "82 hp",
        "accel": "12.0 s",
        "gearbox": "CVT auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "38": {
        "engine": "1.4L turbo, 4-cyl",
        "power": "150 hp",
        "accel": "8.2 s",
        "gearbox": "7-speed DSG",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "39": {
        "engine": "1.5L turbo, 4-cyl",
        "power": "182 hp",
        "accel": "8.2 s",
        "gearbox": "CVT auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "40": {
        "engine": "2.0L, 4-cyl",
        "power": "150 hp",
        "accel": "9.0 s",
        "gearbox": "6-speed auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "41": {
        "engine": "1.6L, 4-cyl",
        "power": "128 hp",
        "accel": "10.5 s",
        "gearbox": "6-speed auto",
        "drive": "FWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "42": {
        "engine": "2.0L turbo, 4-cyl",
        "power": "204 hp",
        "accel": "7.4 s",
        "gearbox": "9-speed auto",
        "drive": "RWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "43": {
        "engine": "2.5L hybrid, 4-cyl",
        "power": "215 hp",
        "accel": "8.1 s",
        "gearbox": "e-CVT",
        "drive": "FWD",
        "fuel": "Hybrid",
        "seats": 5
    },
    "44": {
        "engine": "5.2L V10",
        "power": "631 hp",
        "accel": "2.9 s",
        "gearbox": "7-speed DCT",
        "drive": "AWD",
        "fuel": "Petrol",
        "seats": 2
    },
    "45": {
        "engine": "3.9L twin-turbo V8",
        "power": "661 hp",
        "accel": "3.0 s",
        "gearbox": "7-speed DCT",
        "drive": "RWD",
        "fuel": "Petrol",
        "seats": 2
    },
    "46": {
        "engine": "3.8L twin-turbo V6",
        "power": "~560 hp",
        "accel": "2.9 s",
        "gearbox": "6-speed DCT",
        "drive": "AWD",
        "fuel": "Petrol",
        "seats": 4
    },
    "47": {
        "engine": "3.0L turbo I6",
        "power": "382 hp",
        "accel": "4.1 s",
        "gearbox": "8-speed auto",
        "drive": "RWD",
        "fuel": "Petrol",
        "seats": 2
    },
    "48": {
        "engine": "5.7L V8",
        "power": "375 hp",
        "accel": "5.1 s",
        "gearbox": "8-speed auto",
        "drive": "RWD",
        "fuel": "Petrol",
        "seats": 5
    },
    "49": {
        "engine": "2.4L turbo diesel",
        "power": "181 hp",
        "accel": "11 s",
        "gearbox": "6-speed auto",
        "drive": "4WD",
        "fuel": "Diesel",
        "seats": 5
    },
    "50": {
        "engine": "1.9L turbo diesel",
        "power": "150 hp",
        "accel": "12.5 s",
        "gearbox": "6-speed auto",
        "drive": "4WD",
        "fuel": "Diesel",
        "seats": 5
    },
    "51": {
        "engine": "Dual electric motor",
        "power": "~380 hp",
        "accel": "5.0 s",
        "gearbox": "Single-speed",
        "drive": "AWD",
        "fuel": "Electric, ~530 km range",
        "seats": 5
    },
    "52": {
        "engine": "Electric, 93.4 kWh battery",
        "power": "408 hp",
        "accel": "5.4 s",
        "gearbox": "2-speed auto",
        "drive": "RWD",
        "fuel": "Electric, ~480 km range",
        "seats": 4
    }
};

module.exports = { SERVICES, CARS, PALETTE, DEFAULT_COLORS, SPECS };
