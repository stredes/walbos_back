import { Request, Response } from "express";

export function ok<T>(res: Response, data: T, status = 200): Response {
  return res.status(status).json({ ok: true, data });
}

export function fail(res: Response, message: string, status = 400): Response {
  return res.status(status).json({ ok: false, error: message });
}

export function health(_req: Request, res: Response): Response {
  return ok(res, { service: "walbos-backend", status: "up" });
}
