import type { Request, RequestHandler } from "express";
import type { z } from "zod";
import { AppError } from "../errors/AppError.js";

/** The Zod schemas of one route. Each module declares them in its `x.validation.ts`. */
export interface IRequestSchemas {
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
}

type IParsed<TSchemas, TKey extends keyof IRequestSchemas> = TSchemas extends {
  [key in TKey]: infer TSchema extends z.ZodType;
}
  ? z.output<TSchema>
  : unknown;

/**
 * A request after `validateRequest(schemas)`: params, query and body have the parsed types
 * (coerced numbers, defaults applied). Type controllers with it:
 * `(req: IValidatedRequest<typeof ProductValidation.create>, res: Response) => ...`
 */
export type IValidatedRequest<TSchemas extends IRequestSchemas> = Request<
  IParsed<TSchemas, "params">,
  unknown,
  IParsed<TSchemas, "body">,
  IParsed<TSchemas, "query">
>;

// Express can't express that this middleware changes the request types, so it is typed loosely
// and each controller declares the parsed types with IValidatedRequest.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- see the comment above
type ILooseRequestHandler = RequestHandler<any, any, any, any>;

const LOCATIONS = ["params", "query", "body"] as const;
type ILocation = (typeof LOCATIONS)[number];

/** Body fields keep their own path ("newProduct.name"); query/params fields get a prefix. */
const fieldKey = (location: ILocation, path: string): string => {
  if (location === "body") return path || "body";
  return path ? `${location}.${path}` : location;
};

const collectIssues = (fields: Record<string, string>, location: ILocation, error: z.ZodError) => {
  for (const issue of error.issues) {
    const path = issue.path.map(String).join(".");
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) {
        fields[fieldKey(location, path ? `${path}.${key}` : key)] ??= "Unknown field";
      }
      continue;
    }
    fields[fieldKey(location, path)] ??= issue.message;
  }
};

/**
 * Validates params, query and body with Zod and replaces them with the parsed values.
 * Any problem becomes a 400 with a message per field.
 */
export const validateRequest =
  (schemas: IRequestSchemas): ILooseRequestHandler =>
  (req: Request, _res, next) => {
    const fields: Record<string, string> = {};

    for (const location of LOCATIONS) {
      const schema = schemas[location];
      if (!schema) continue;

      const input: unknown = location === "body" ? (req.body ?? {}) : req[location];
      const result = schema.safeParse(input);
      if (!result.success) {
        collectIssues(fields, location, result.error);
        continue;
      }

      if (location === "query") {
        // Express 5 exposes req.query through a getter, so replace it with an own property.
        Object.defineProperty(req, "query", {
          value: result.data,
          writable: true,
          configurable: true,
          enumerable: true,
        });
      } else {
        (req as { params: unknown; body: unknown })[location] = result.data;
      }
    }

    if (Object.keys(fields).length > 0) throw AppError.validation(fields);
    next();
  };
