"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingRemindersJob = void 0;
exports.runBookingRemindersJob = runBookingRemindersJob;
const firebase_functions_1 = require("firebase-functions");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const firebase_1 = require("../../config/firebase");
async function sendReminder(phone, message) {
    firebase_functions_1.logger.info("WhatsApp reminder queued", { phone, message });
}
async function runBookingRemindersJob() {
    const now = Date.now();
    const bookings = await firebase_1.db.collection(firebase_1.BOOKINGS_COLLECTION).where("status", "==", "confirmed").get();
    let reminded24h = 0;
    let reminded2h = 0;
    for (const doc of bookings.docs) {
        const data = doc.data();
        const startTs = new Date(data.startAt).getTime();
        if (Number.isNaN(startTs))
            continue;
        const diffHours = (startTs - now) / (1000 * 60 * 60);
        const phone = data.customer?.phone;
        if (!phone)
            continue;
        const updates = {};
        const shouldSend24h = diffHours <= 24.2 && diffHours >= 23.8 && !data.reminders?.sent24h;
        if (shouldSend24h) {
            await sendReminder(phone, "Recordatorio: tu cita en Walbos es en 24 horas.");
            updates["reminders.sent24h"] = true;
            reminded24h += 1;
        }
        const shouldSend2h = diffHours <= 2.2 && diffHours >= 1.8 && !data.reminders?.sent2h;
        if (shouldSend2h) {
            await sendReminder(phone, "Recordatorio: tu cita en Walbos es en 2 horas.");
            updates["reminders.sent2h"] = true;
            reminded2h += 1;
        }
        if (Object.keys(updates).length > 0) {
            await doc.ref.update(updates);
        }
    }
    firebase_functions_1.logger.info("bookingRemindersJob completed", { scanned: bookings.size, reminded24h, reminded2h });
    return { scanned: bookings.size, reminded24h, reminded2h };
}
exports.bookingRemindersJob = (0, scheduler_1.onSchedule)({ schedule: "every 15 minutes", timeZone: "America/Santiago" }, async () => {
    await runBookingRemindersJob();
});
