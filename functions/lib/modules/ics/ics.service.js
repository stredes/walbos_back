"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildIcsEvent = buildIcsEvent;
const ics_1 = require("ics");
function buildIcsEvent(params) {
    const start = params.startAt;
    const event = {
        title: params.title,
        description: params.description,
        location: params.location,
        start: [
            start.getFullYear(),
            start.getMonth() + 1,
            start.getDate(),
            start.getHours(),
            start.getMinutes()
        ],
        duration: { minutes: params.durationMinutes },
        status: "CONFIRMED",
        busyStatus: "BUSY"
    };
    const { error, value } = (0, ics_1.createEvents)([event]);
    if (error || !value) {
        throw new Error("Failed to generate ICS");
    }
    return value;
}
