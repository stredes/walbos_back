"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const response_1 = require("./shared/utils/response");
const availability_routes_1 = require("./modules/availability/availability.routes");
const bookings_routes_1 = require("./modules/bookings/bookings.routes");
const clawbot_routes_1 = require("./modules/clawbot/clawbot.routes");
const error_handler_1 = require("./shared/middleware/error-handler");
const booking_reminders_scheduler_1 = require("./modules/bookings/booking-reminders.scheduler");
const app = (0, express_1.default)();
exports.app = app;
app.use((0, cors_1.default)({ origin: true }));
app.use(express_1.default.json());
app.get("/", (_req, res) => {
    return res.status(200).json({
        ok: true,
        data: {
            service: "walbos-backend",
            docs: "/health",
        },
    });
});
app.get("/health", response_1.health);
app.use("/api/availability", availability_routes_1.availabilityRouter);
app.use("/api/bookings", bookings_routes_1.bookingsRouter);
app.use("/api/clawbot", clawbot_routes_1.clawbotRouter);
app.post("/internal/jobs/booking-reminders", async (req, res, next) => {
    try {
        const cronSecret = process.env.CRON_SECRET;
        if (cronSecret) {
            const authHeader = String(req.headers.authorization || "");
            const xCronSecret = String(req.headers["x-cron-secret"] || "");
            const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
            if (bearerToken !== cronSecret && xCronSecret !== cronSecret) {
                return res.status(401).json({ ok: false, error: "Unauthorized" });
            }
        }
        const result = await (0, booking_reminders_scheduler_1.runBookingRemindersJob)();
        return res.status(200).json({ ok: true, data: result });
    }
    catch (error) {
        return next(error);
    }
});
app.use(error_handler_1.notFound);
app.use(error_handler_1.errorHandler);
exports.default = app;
