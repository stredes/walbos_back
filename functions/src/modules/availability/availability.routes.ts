import { Router } from "express";
import { ok } from "../../shared/utils/response";

export const availabilityRouter = Router();

availabilityRouter.get("/", (req, res) => {
  const serviceId = String(req.query.serviceId || "");
  const date = String(req.query.date || "");

  return ok(res, {
    serviceId,
    date,
    slots: ["10:00", "11:00", "12:00", "15:00", "16:00"]
  });
});
