import { z } from "zod";

export const positiveIntegerInputSchema = (message: string) =>
  z.union([z.number(), z.string()]).refine((value) => {
    if (typeof value === "number") {
      return Number.isSafeInteger(value) && value > 0;
    }

    return /^\d+$/.test(value) &&
      Number.isSafeInteger(Number(value)) &&
      Number(value) > 0;
  }, message);
