import { Router } from "express";
import { fail, ok } from "../../shared/utils/response";

export const clawbotRouter = Router();

clawbotRouter.post("/webhook", (req, res) => {
  const eventType = String(req.body?.type || "unknown");

  if (!eventType) {
    return fail(res, "Invalid webhook payload", 422);
  }

  return ok(res, {
    received: true,
    eventType
  });
});
