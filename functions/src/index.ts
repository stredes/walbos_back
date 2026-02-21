import { onRequest } from "firebase-functions/v2/https";
import { setGlobalOptions } from "firebase-functions/v2";
import { app } from "./app";
import { bookingRemindersJob } from "./modules/bookings/booking-reminders.scheduler";

setGlobalOptions({ region: "southamerica-west1", maxInstances: 10 });

export const api = onRequest({ invoker: "public" }, app);
export { bookingRemindersJob };
