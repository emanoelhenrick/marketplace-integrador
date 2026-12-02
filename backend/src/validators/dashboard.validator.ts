import { z } from "zod";

const isValidIsoDate = (value: string) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value;
  }

  return z.string().datetime({ offset: true }).safeParse(value).success;
};

export const dashboardPeriodSchema = z.object({
  startDate: z.string()
    .refine(isValidIsoDate, "O parâmetro startDate deve ser uma data ISO válida.")
    .optional(),
  endDate: z.string()
    .refine(isValidIsoDate, "O parâmetro endDate deve ser uma data ISO válida.")
    .optional(),
}).superRefine((period, context) => {
  const start = period.startDate ? new Date(period.startDate) : undefined;
  const end = period.endDate ? new Date(period.endDate) : undefined;

  if (start && end && start > end) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["startDate"],
      message: "A data inicial não pode ser posterior à data final.",
    });
  }
});
