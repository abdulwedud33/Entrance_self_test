import { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";

/** An error whose message is safe to show to the user. */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Runs a handler and turns every failure into a JSON error. */
export const route =
  (failure: string, handler: (req: Request, res: Response) => Promise<void>) =>
  async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof HttpError) {
        res.status(error.status).json({ error: error.message });
      } else if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0].message });
      } else {
        console.error(failure, error);
        res.status(500).json({ error: failure });
      }
    }
  };

export const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";

export const queryText = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
