"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clawbotRouter = void 0;
const express_1 = require("express");
const response_1 = require("../../shared/utils/response");
exports.clawbotRouter = (0, express_1.Router)();
exports.clawbotRouter.post("/webhook", (req, res) => {
    const eventType = String(req.body?.type || "unknown");
    if (!eventType) {
        return (0, response_1.fail)(res, "Invalid webhook payload", 422);
    }
    return (0, response_1.ok)(res, {
        received: true,
        eventType
    });
});
