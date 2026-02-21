import { logger } from "firebase-functions";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { BOOKINGS_COLLECTION, db } from "../../config/firebase";

type BookingReminderDoc = {
  bookingId: string;
  startAt: string;
  customer?: { phone?: string; name?: string };
  reminders?: { sent24h?: boolean; sent2h?: boolean };
};

async function sendReminder(phone: string, message: string): Promise<void> {
  logger.info("WhatsApp reminder queued", { phone, message });
}

export async function runBookingRemindersJob(): Promise<{ scanned: number; reminded24h: number; reminded2h: number }> {
  const now = Date.now();
  const bookings = await db.collection(BOOKINGS_COLLECTION).where("status", "==", "confirmed").get();
  let reminded24h = 0;
  let reminded2h = 0;

  for (const doc of bookings.docs) {
    const data = doc.data() as BookingReminderDoc;
    const startTs = new Date(data.startAt).getTime();
    if (Number.isNaN(startTs)) continue;

    const diffHours = (startTs - now) / (1000 * 60 * 60);
    const phone = data.customer?.phone;
    if (!phone) continue;

    const updates: Record<string, boolean> = {};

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

  logger.info("bookingRemindersJob completed", { scanned: bookings.size, reminded24h, reminded2h });
  return { scanned: bookings.size, reminded24h, reminded2h };
}

export const bookingRemindersJob = onSchedule({ schedule: "every 15 minutes", timeZone: "America/Santiago" }, async () => {
  await runBookingRemindersJob();
});
