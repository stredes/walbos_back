"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.availabilityRouter = void 0;
const express_1 = require("express");
const response_1 = require("../../shared/utils/response");
exports.availabilityRouter = (0, express_1.Router)();
exports.availabilityRouter.get("/", (req, res) => {
    const serviceId = String(req.query.serviceId || "");
    const date = String(req.query.date || "");
    return (0, response_1.ok)(res, {
        serviceId,
        date,
        slots: ["10:00", "11:00", "12:00", "15:00", "16:00"]
    });
});
