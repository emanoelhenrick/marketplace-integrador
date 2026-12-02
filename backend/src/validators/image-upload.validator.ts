import { z } from "zod";

const isSupportedImage = (file: Express.Multer.File) => {
  if (file.mimetype === "image/png") {
    return (
      file.buffer.length >= 8 &&
      file.buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      )
    );
  }

  if (file.mimetype === "image/jpeg" || file.mimetype === "image/jpg") {
    return (
      file.buffer.length >= 3 &&
      file.buffer[0] === 255 &&
      file.buffer[1] === 216 &&
      file.buffer[2] === 255
    );
  }

  return false;
};

export const imageUploadSchema = z.custom<Express.Multer.File>(
  (value): value is Express.Multer.File => {
    if (typeof value !== "object" || value === null) return false;
    const file = value as Record<string, unknown>;
    return typeof file.mimetype === "string" &&
      typeof file.size === "number" &&
      Number.isSafeInteger(file.size) &&
      file.size >= 0 &&
      Buffer.isBuffer(file.buffer);
  },
  "A imagem deve estar no formato PNG ou JPEG."
).superRefine((file, context) => {
  if (file.size > 5 * 1024 * 1024) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "A imagem deve ter no máximo 5 MB.",
    });
  }

  if (!isSupportedImage(file)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "A imagem deve estar no formato PNG ou JPEG.",
    });
  }
});
