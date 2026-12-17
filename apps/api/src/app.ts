import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { notFound } from "./middlewares/notFound.js";
import { requestLogger } from "./middlewares/requestLogger.js";
import { apiRouter } from "./routes/index.js";

/** Builds the Express app. Tests build their own with it; the app below is the one that serves. */
export const createApp = (): Express => {
  const app = express();

  // Behind the host's proxy: trust one hop so rate limits see the real client IP.
  app.set("trust proxy", 1);
  // Responses are per user and must not be cached or revalidated.
  app.set("etag", false);

  app.use(helmet());
  // The browser calls the API through Next.js rewrites (same origin), so CORS is only for local dev.
  if (!env.isProduction && env.WEB_ORIGIN) {
    app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  }
  app.use(requestLogger);
  app.use(express.json({ limit: "200kb" }));
  app.use(cookieParser());

  app.use(
    "/api",
    (_req, res, next) => {
      res.setHeader("Cache-Control", "no-store");
      next();
    },
    apiRouter,
  );

  app.use(notFound);
  app.use(errorHandler);
  return app;
};

/**
 * The app that serves requests. Vercel serves this default export from the compiled dist/app.js
 * (vercel.json: framework "express", output directory dist). server.ts listens on PORT with it
 * for `npm start` and `npm run dev`.
 */
export default createApp();
