import express from "express";
import cors from "cors";
import { health } from "./shared/utils/response";
import { availabilityRouter } from "./modules/availability/availability.routes";
import { bookingsRouter } from "./modules/bookings/bookings.routes";
import { clawbotRouter } from "./modules/clawbot/clawbot.routes";
import { errorHandler, notFound } from "./shared/middleware/error-handler";
import { runBookingRemindersJob } from "./modules/bookings/booking-reminders.scheduler";

const app = express();

app.use(cors({ origin: true }));
app.use(express.json());

app.get("/", (_req, res) => {
  return res.status(200).json({
    ok: true,
    data: {
      service: "walbos-backend",
      docs: "/health",
    },
  });
});

app.get("/health", health);
app.use("/api/availability", availabilityRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/clawbot", clawbotRouter);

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

    const result = await runBookingRemindersJob();
    return res.status(200).json({ ok: true, data: result });
  } catch (error) {
    return next(error);
  }
});

app.use(notFound);
app.use(errorHandler);

export { app };
export default app;
