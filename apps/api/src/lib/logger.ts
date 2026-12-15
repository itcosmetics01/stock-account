import { pino } from "pino";
import { env } from "../config/env.js";

/**
 * The app logger. Never log request bodies, cookies or customer details (names, phones):
 * the request logger only records method, path, status and timing.
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: ["req.headers.cookie", "res.headers['set-cookie']", "*.password", "*.passwordHash"],
    censor: "[redacted]",
  },
  ...(env.NODE_ENV === "development" && {
    transport: { target: "pino-pretty", options: { colorize: true, ignore: "pid,hostname" } },
  }),
});
