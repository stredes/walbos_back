"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notFound = notFound;
exports.errorHandler = errorHandler;
const response_1 = require("../utils/response");
function notFound(_req, res) {
    return (0, response_1.fail)(res, "Route not found", 404);
}
function errorHandler(err, _req, res, _next) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return (0, response_1.fail)(res, message, 500);
}
