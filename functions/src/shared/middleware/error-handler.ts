import { NextFunction, Request, Response } from "express";
import { fail } from "../utils/response";

export function notFound(_req: Request, res: Response): Response {
  return fail(res, "Route not found", 404);
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): Response {
  const message = err instanceof Error ? err.message : "Unexpected error";
  return fail(res, message, 500);
}
