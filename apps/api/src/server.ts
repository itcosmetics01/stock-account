import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./lib/logger.js";
import { prisma } from "./lib/prisma.js";

const server = createApp().listen(env.PORT, (error) => {
  if (error) {
    logger.fatal({ err: error }, "The API could not start");
    process.exit(1);
  }
  logger.info(`API listening on http://localhost:${env.PORT}/api`);
});

// The web app proxies /api/* to here with Node's keep-alive agent, which reuses an idle connection
// for up to 5 s. Node closes idle connections after 5 s too, so the proxy could send a request on
// a connection the API is closing (ECONNRESET, a 500 in the browser). Keep them open for longer.
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

const shutdown = (signal: NodeJS.Signals) => {
  logger.info(`${signal} received: closing the server`);
  server.close(() => {
    void prisma.$disconnect().finally(() => process.exit(0));
  });
  // Don't hang forever on keep-alive connections.
  setTimeout(() => process.exit(1), 10_000).unref();
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
