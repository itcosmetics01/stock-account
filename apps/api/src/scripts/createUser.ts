/**
 * Creates a user from the command line. There is no public sign-up page.
 *
 *   npm run user:create -w apps/api -- --email me@x.com --name "Anisul" --business "My shop"
 *   npm run user:create -w apps/api -- --email staff@x.com --name "Rahim" --business-id <id> --role STAFF
 *
 * The password is asked for (hidden) and never passed as an argument.
 */
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import {
  businessNameSchema,
  emailSchema,
  idSchema,
  passwordSchema,
  personNameSchema,
  ROLES,
} from "@stock-sales/shared";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { hashPassword } from "../utils/password.js";

const argsSchema = z
  .object({
    email: emailSchema,
    name: personNameSchema,
    business: businessNameSchema.optional(),
    "business-id": idSchema.optional(),
    role: z.enum(ROLES).default("OWNER"),
  })
  .refine((args) => (args.business === undefined) !== (args["business-id"] === undefined), {
    error: "Pass either --business <name> (new business) or --business-id <id> (existing one)",
  });

const USAGE = `Usage:
  npm run user:create -w apps/api -- --email me@x.com --name "Anisul" --business "My shop"
  npm run user:create -w apps/api -- --email staff@x.com --name "Rahim" --business-id <id> --role STAFF`;

/** Reads lines from a pipe, e.g. `printf 'pw\\npw\\n' | npm run user:create ...`. */
const createLineReader = () => {
  const lines = createInterface({ input: process.stdin })[Symbol.asyncIterator]();
  return async (question: string): Promise<string> => {
    process.stdout.write(question);
    const { value, done } = await lines.next();
    process.stdout.write("\n");
    if (done) throw new Error("No input");
    return String(value);
  };
};

/** Reads a line from the terminal without echoing it. */
const askHidden = (question: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    let value = "";
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    const finish = (callback: () => void) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off("data", onData);
      stdout.write("\n");
      callback();
    };

    function onData(chunk: string) {
      for (const char of chunk) {
        if (char === "\r" || char === "\n" || char === "\u0004")
          return finish(() => resolve(value));
        if (char === "\u0003") return finish(() => reject(new Error("Cancelled")));
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else value += char;
      }
    }

    stdin.on("data", onData);
  });

const main = async () => {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      name: { type: "string" },
      business: { type: "string" },
      "business-id": { type: "string" },
      role: { type: "string" },
    },
  });

  const parsed = argsSchema.safeParse(values);
  if (!parsed.success) {
    console.error(`${z.prettifyError(parsed.error)}\n\n${USAGE}`);
    process.exitCode = 1;
    return;
  }
  const args = parsed.data;

  if (await prisma.user.findUnique({ where: { email: args.email }, select: { id: true } })) {
    console.error(`A user with the email ${args.email} already exists.`);
    process.exitCode = 1;
    return;
  }

  const businessId = args["business-id"];
  if (businessId && !(await prisma.business.findUnique({ where: { id: businessId } }))) {
    console.error(`No business with the id ${businessId}.`);
    process.exitCode = 1;
    return;
  }

  const ask = process.stdin.isTTY ? askHidden : createLineReader();
  const password = await ask("Password (at least 8 characters): ");
  const passwordCheck = passwordSchema.safeParse(password);
  if (!passwordCheck.success) {
    console.error(passwordCheck.error.issues[0]?.message ?? "Invalid password");
    process.exitCode = 1;
    return;
  }
  if ((await ask("Repeat the password: ")) !== password) {
    console.error("The passwords don't match.");
    process.exitCode = 1;
    return;
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      email: args.email,
      name: args.name,
      role: args.role,
      passwordHash,
      business: businessId
        ? { connect: { id: businessId } }
        : { create: { name: args.business ?? "My shop" } },
    },
    include: { business: true },
  });

  console.log(
    `Created ${user.role.toLowerCase()} ${user.email} in "${user.business.name}" (business id ${user.businessId}).`,
  );
};

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
