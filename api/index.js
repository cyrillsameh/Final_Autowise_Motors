// Vercel entry point: the whole Express API runs as one serverless function (see vercel.json).
const app = require("../server");

module.exports = (req, res) => {
    // Vercel normally reads the request body for us; Express reads it itself, so switch Vercel's reader off.
    try {
        Object.defineProperty(req, "body", { value: undefined, writable: true, configurable: true, enumerable: true });
    } catch (e) { /* not needed on other hosts */ }

    return app(req, res);
};
