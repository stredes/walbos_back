import { Router } from "express";
import { z } from "zod";
import { put } from "@vercel/blob";
import { buildIcsEvent } from "../ics/ics.service";
import { fail, ok } from "../../shared/utils/response";
import { BOOKINGS_COLLECTION, DEFAULT_BUCKET, SHOULD_PERSIST_ICS, db, storage } from "../../config/firebase";

const bookingSchema = z.object({
  serviceId: z.string().min(1),
  startAt: z.string().datetime(),
  timezone: z.string().min(1),
  customer: z.object({
    name: z.string().min(1),
    phone: z.string().min(6),
    email: z.string().email().optional(),
  }),
  staffId: z.string().optional(),
  location: z.string().optional(),
});

export const bookingsRouter = Router();

bookingsRouter.post("/confirm", async (req, res) => {
  const parsed = bookingSchema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, "Invalid booking payload", 422);
  }

  const payload = parsed.data;
  const startDate = new Date(payload.startAt);
  if (Number.isNaN(startDate.getTime())) {
    return fail(res, "Invalid booking date", 422);
  }

  const bookingRef = db.collection(BOOKINGS_COLLECTION).doc();
  const bookingId = bookingRef.id;

  const location = payload.location || "Walbos Barberia";
  const ics = buildIcsEvent({
    startAt: startDate,
    durationMinutes: 60,
    title: "Cita en Walbos Barberia",
    description: `Servicio: ${payload.serviceId} | Cliente: ${payload.customer.name} | WhatsApp: ${payload.customer.phone}`,
    location,
  });

  let icsPath: string | null = null;
  let icsBlobUrl: string | null = null;
  const useVercelBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

  if (SHOULD_PERSIST_ICS && useVercelBlob) {
    const blob = await put(`ics/${bookingId}.ics`, ics, {
      access: "public",
      contentType: "text/calendar; charset=utf-8",
      addRandomSuffix: false,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    icsBlobUrl = blob.url;
  } else if (SHOULD_PERSIST_ICS && DEFAULT_BUCKET) {
    icsPath = `ics/${bookingId}.ics`;
    await storage.bucket(DEFAULT_BUCKET).file(icsPath).save(ics, {
      contentType: "text/calendar; charset=utf-8",
      metadata: {
        cacheControl: "private, max-age=0, no-cache",
      },
    });
  }

  const bookingDoc = {
    bookingId,
    serviceId: payload.serviceId,
    staffId: payload.staffId || null,
    startAt: payload.startAt,
    timezone: payload.timezone,
    location,
    customer: payload.customer,
    status: "confirmed",
    reminders: {
      sent24h: false,
      sent2h: false,
    },
    icsPath,
    icsBlobUrl,
    createdAt: new Date().toISOString(),
  };

  await bookingRef.set(bookingDoc);

  return ok(
    res,
    {
      ...bookingDoc,
      icsBase64: SHOULD_PERSIST_ICS ? null : Buffer.from(ics).toString("base64"),
      icsDownloadUrl: SHOULD_PERSIST_ICS ? `/api/bookings/${bookingId}/ics` : null,
    },
    201
  );
});

bookingsRouter.get("/:bookingId/ics", async (req, res) => {
  const bookingId = String(req.params.bookingId || "").trim();
  if (!bookingId) {
    return fail(res, "Missing bookingId", 400);
  }

  const doc = await db.collection(BOOKINGS_COLLECTION).doc(bookingId).get();
  if (!doc.exists) {
    return fail(res, "Booking not found", 404);
  }

  const data = doc.data() as {
    serviceId: string;
    startAt: string;
    location?: string;
    customer?: { name?: string; phone?: string };
    icsPath?: string | null;
    icsBlobUrl?: string | null;
  };

  if (data.icsBlobUrl) {
    const response = await fetch(data.icsBlobUrl);
    if (response.ok) {
      const content = await response.text();
      res.setHeader("Content-Type", "text/calendar; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename=walbos-${bookingId}.ics`);
      return res.status(200).send(content);
    }
  }

  if (data.icsPath && DEFAULT_BUCKET) {
    const [content] = await storage.bucket(DEFAULT_BUCKET).file(data.icsPath).download();
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename=walbos-${bookingId}.ics`);
    return res.status(200).send(content);
  }

  const startDate = new Date(data.startAt);
  const ics = buildIcsEvent({
    startAt: startDate,
    durationMinutes: 60,
    title: "Cita en Walbos Barberia",
    description: `Servicio: ${data.serviceId} | Cliente: ${data.customer?.name || "Cliente"} | WhatsApp: ${data.customer?.phone || ""}`,
    location: data.location || "Walbos Barberia",
  });

  res.setHeader("Content-Type", "text/calendar; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename=walbos-${bookingId}.ics`);
  return res.status(200).send(ics);
});
