"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingsRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const blob_1 = require("@vercel/blob");
const ics_service_1 = require("../ics/ics.service");
const response_1 = require("../../shared/utils/response");
const firebase_1 = require("../../config/firebase");
const bookingSchema = zod_1.z.object({
    serviceId: zod_1.z.string().min(1),
    startAt: zod_1.z.string().datetime(),
    timezone: zod_1.z.string().min(1),
    customer: zod_1.z.object({
        name: zod_1.z.string().min(1),
        phone: zod_1.z.string().min(6),
        email: zod_1.z.string().email().optional(),
    }),
    staffId: zod_1.z.string().optional(),
    location: zod_1.z.string().optional(),
});
exports.bookingsRouter = (0, express_1.Router)();
exports.bookingsRouter.post("/confirm", async (req, res) => {
    const parsed = bookingSchema.safeParse(req.body);
    if (!parsed.success) {
        return (0, response_1.fail)(res, "Invalid booking payload", 422);
    }
    const payload = parsed.data;
    const startDate = new Date(payload.startAt);
    if (Number.isNaN(startDate.getTime())) {
        return (0, response_1.fail)(res, "Invalid booking date", 422);
    }
    const bookingRef = firebase_1.db.collection(firebase_1.BOOKINGS_COLLECTION).doc();
    const bookingId = bookingRef.id;
    const location = payload.location || "Walbos Barberia";
    const ics = (0, ics_service_1.buildIcsEvent)({
        startAt: startDate,
        durationMinutes: 60,
        title: "Cita en Walbos Barberia",
        description: `Servicio: ${payload.serviceId} | Cliente: ${payload.customer.name} | WhatsApp: ${payload.customer.phone}`,
        location,
    });
    let icsPath = null;
    let icsBlobUrl = null;
    const useVercelBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
    if (firebase_1.SHOULD_PERSIST_ICS && useVercelBlob) {
        const blob = await (0, blob_1.put)(`ics/${bookingId}.ics`, ics, {
            access: "public",
            contentType: "text/calendar; charset=utf-8",
            addRandomSuffix: false,
            token: process.env.BLOB_READ_WRITE_TOKEN,
        });
        icsBlobUrl = blob.url;
    }
    else if (firebase_1.SHOULD_PERSIST_ICS && firebase_1.DEFAULT_BUCKET) {
        icsPath = `ics/${bookingId}.ics`;
        await firebase_1.storage.bucket(firebase_1.DEFAULT_BUCKET).file(icsPath).save(ics, {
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
    return (0, response_1.ok)(res, {
        ...bookingDoc,
        icsBase64: firebase_1.SHOULD_PERSIST_ICS ? null : Buffer.from(ics).toString("base64"),
        icsDownloadUrl: firebase_1.SHOULD_PERSIST_ICS ? `/api/bookings/${bookingId}/ics` : null,
    }, 201);
});
exports.bookingsRouter.get("/:bookingId/ics", async (req, res) => {
    const bookingId = String(req.params.bookingId || "").trim();
    if (!bookingId) {
        return (0, response_1.fail)(res, "Missing bookingId", 400);
    }
    const doc = await firebase_1.db.collection(firebase_1.BOOKINGS_COLLECTION).doc(bookingId).get();
    if (!doc.exists) {
        return (0, response_1.fail)(res, "Booking not found", 404);
    }
    const data = doc.data();
    if (data.icsBlobUrl) {
        const response = await fetch(data.icsBlobUrl);
        if (response.ok) {
            const content = await response.text();
            res.setHeader("Content-Type", "text/calendar; charset=utf-8");
            res.setHeader("Content-Disposition", `attachment; filename=walbos-${bookingId}.ics`);
            return res.status(200).send(content);
        }
    }
    if (data.icsPath && firebase_1.DEFAULT_BUCKET) {
        const [content] = await firebase_1.storage.bucket(firebase_1.DEFAULT_BUCKET).file(data.icsPath).download();
        res.setHeader("Content-Type", "text/calendar; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename=walbos-${bookingId}.ics`);
        return res.status(200).send(content);
    }
    const startDate = new Date(data.startAt);
    const ics = (0, ics_service_1.buildIcsEvent)({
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
