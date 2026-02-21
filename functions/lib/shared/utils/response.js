"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ok = ok;
exports.fail = fail;
exports.health = health;
function ok(res, data, status = 200) {
    return res.status(status).json({ ok: true, data });
}
function fail(res, message, status = 400) {
    return res.status(status).json({ ok: false, error: message });
}
function health(_req, res) {
    return ok(res, { service: "walbos-backend", status: "up" });
}
