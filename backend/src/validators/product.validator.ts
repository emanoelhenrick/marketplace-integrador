import { z } from "zod";
import {
  CreateProductDto,
  ProductFiltersDto,
  StatusUpdateDto,
  StockUpdateDto,
  UpdateProductDto,
} from "../dto/product.dto";

export interface ValidatedCreateProductData {
  name: string;
  category: string;
  technique: string;
  price: number;
  location: string;
  region: string | null;
  description: string | null;
  story: string | null;
  image: string | null;
  quantity: number;
}

export interface ValidatedUpdateProductData {
  name: string;
  category: string;
  technique: string;
  price: number;
  location?: string;
  region?: string | null;
  description?: string;
  story?: string | null;
  image?: string;
  quantity?: number;
}

const MAX_PRICE = 99999999.99;
const MAX_QUANTITY = 2147483647;

export const productIdParamsSchema = z.object({
  id: z.string().regex(/^\d+$/, "Produto não encontrado."),
}).refine((params) => Number.isSafeInteger(Number(params.id)) && Number(params.id) > 0, {
  path: ["id"],
  message: "Produto não encontrado.",
});

export const productIdSchema = z.string()
  .regex(/^\d+$/, "Produto não encontrado.")
  .transform(Number)
  .pipe(z.number().safe().positive("Produto não encontrado."));

export const requiredProductLocationSchema = z.string()
  .trim()
  .min(1, "Localização é obrigatória.");

export const requiredProductImageSchema = z.string()
  .trim()
  .min(1, "A imagem do produto é obrigatória.");

const priceSchema = z.union([z.number(), z.string()]).transform((value, context) => {
  const normalizedValue =
    typeof value === "string" ? value.trim().replace(",", ".") : String(value);

  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(normalizedValue)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Preço inválido.",
    });
    return z.NEVER;
  }

  const price = Number(normalizedValue);
  if (!Number.isFinite(price)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Preço inválido.",
    });
    return z.NEVER;
  }
  if (price <= 0) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "O preço deve ser maior que zero.",
    });
  }

  const [coefficient, exponentText] = normalizedValue.toLowerCase().split("e");
  const decimalPlaces = coefficient.split(".")[1]?.length ?? 0;
  const exponent = exponentText ? Number(exponentText) : 0;
  if (Math.max(0, decimalPlaces - exponent) > 2) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "O preço deve ter no máximo 2 casas decimais.",
    });
  }
  if (price > MAX_PRICE) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "O preço informado excede o valor máximo permitido.",
    });
  }

  return price;
});

const quantitySchema = z.union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((value, context) => {
    if (value === undefined || value === null || (typeof value === "string" && !value.trim())) {
      return 0;
    }

    if (typeof value === "number") {
      if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "A quantidade deve ser um número inteiro maior ou igual a zero.",
        });
        return z.NEVER;
      }
      if (value > MAX_QUANTITY) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "A quantidade informada excede o valor máximo permitido.",
        });
        return z.NEVER;
      }
      return value;
    }

    if (!/^\d+$/.test(value.trim())) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A quantidade deve ser um número inteiro maior ou igual a zero.",
      });
      return z.NEVER;
    }

    const quantity = Number(value.trim());
    if (quantity > MAX_QUANTITY) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A quantidade informada excede o valor máximo permitido.",
      });
      return z.NEVER;
    }
    return quantity;
  });

const productInputSchema = z.object({
  name: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  technique: z.string().nullable().optional(),
  price: z.union([z.number(), z.string()]).nullable().optional(),
  location: z.string().nullable().optional(),
  region: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  story: z.string().nullable().optional(),
  image: z.string().nullable().optional(),
  quantity: z.union([z.number(), z.string()]).nullable().optional(),
});

function isBlank(value: unknown): boolean {
  return value === undefined || value === null ||
    (typeof value === "string" && value.trim() === "");
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  return value?.trim() || null;
}

function addPriceIssues(
  value: number | string | null | undefined,
  context: z.RefinementCtx
): number {
  const result = priceSchema.safeParse(value);
  if (!result.success) {
    result.error.issues.forEach((issue) => context.addIssue(issue));
    return 0;
  }
  return result.data;
}

function addQuantityIssues(
  value: number | string | null | undefined,
  context: z.RefinementCtx
): number {
  const result = quantitySchema.safeParse(value);
  if (!result.success) {
    result.error.issues.forEach((issue) => context.addIssue(issue));
    return 0;
  }
  return result.data;
}

const createProductSchema = productInputSchema
  .superRefine((data, context) => {
    const missingFields: string[] = [];
    if (isBlank(data.name)) missingFields.push("nome");
    if (isBlank(data.category ?? data.technique)) missingFields.push("categoria");
    if (isBlank(data.technique ?? data.category)) missingFields.push("técnica");
    if (isBlank(data.location)) missingFields.push("município");
    if (isBlank(data.price)) missingFields.push("preço");
    if (isBlank(data.quantity)) missingFields.push("estoque inicial");

    if (missingFields.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Campos obrigatórios não preenchidos: ${missingFields.join(", ")}.`,
      });
    }

    if (!isBlank(data.price)) addPriceIssues(data.price, context);
    if (!isBlank(data.quantity)) addQuantityIssues(data.quantity, context);
  })
  .transform((data): ValidatedCreateProductData => {
    const name = data.name ?? "";
    const category = data.category ?? data.technique ?? "";
    const technique = data.technique ?? data.category ?? "";
    return {
      name: name.trim(),
      category: category.trim(),
      technique: technique.trim(),
      price: priceSchema.parse(data.price ?? 0),
      location: data.location?.trim() ?? "",
      region: normalizeOptionalText(data.region),
      description: data.description?.trim() || null,
      story: normalizeOptionalText(data.story),
      image: data.image?.trim() || null,
      quantity: quantitySchema.parse(data.quantity),
    };
  });

const updateProductSchema = productInputSchema
  .superRefine((data, context) => {
    const missingFields: string[] = [];
    if (isBlank(data.name)) missingFields.push("nome");
    if (isBlank(data.category)) missingFields.push("categoria");
    if (isBlank(data.technique)) missingFields.push("técnica");
    if (isBlank(data.price)) missingFields.push("preço");

    if (missingFields.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Campos obrigatórios não preenchidos: ${missingFields.join(", ")}.`,
      });
    }

    if (!isBlank(data.price)) addPriceIssues(data.price, context);
    if (data.quantity !== undefined) {
      if (isBlank(data.quantity)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["quantity"],
          message: "Campos obrigatórios não preenchidos: quantidade.",
        });
      } else {
        addQuantityIssues(data.quantity, context);
      }
    }
  })
  .transform((data): ValidatedUpdateProductData => ({
    name: (data.name ?? "").trim(),
    category: (data.category ?? "").trim(),
    technique: (data.technique ?? "").trim(),
    price: priceSchema.parse(data.price ?? 0),
    ...(isBlank(data.location) ? {} : { location: data.location!.trim() }),
    ...(data.region === undefined ? {} : { region: normalizeOptionalText(data.region) }),
    ...(isBlank(data.description) ? {} : { description: data.description!.trim() }),
    ...(data.story === undefined ? {} : { story: normalizeOptionalText(data.story) }),
    ...(isBlank(data.image) ? {} : { image: data.image!.trim() }),
    ...(data.quantity === undefined
      ? {}
      : { quantity: quantitySchema.parse(data.quantity) }),
  }));

export function validateCreateProduct(data: CreateProductDto): ValidatedCreateProductData {
  return createProductSchema.parse(data);
}

export function parsePrice(value: number | string): number {
  return priceSchema.parse(value);
}

export function parseQuantity(value: CreateProductDto["quantity"]): number {
  return quantitySchema.parse(value);
}

export function validateUpdateProduct(
  data: UpdateProductDto
): ValidatedUpdateProductData {
  return updateProductSchema.parse(data);
}

const stockUpdateSchema = z.object({
  quantity: z.union([z.number(), z.string()]).nullable().optional(),
  stock: z.union([z.number(), z.string()]).nullable().optional(),
});

export function validateStockUpdate(data: StockUpdateDto): number {
  const parsed = stockUpdateSchema.parse(data);
  const value = parsed.quantity ?? parsed.stock;

  if (isBlank(value)) {
    throw new z.ZodError([{
      code: z.ZodIssueCode.custom,
      path: ["quantity"],
      message: "Campos obrigatórios não preenchidos: quantidade.",
    }]);
  }
  return quantitySchema.parse(value);
}

const statusUpdateSchema = z.object({
  active: z.boolean({
    required_error: "O campo ativo deve ser verdadeiro ou falso.",
    invalid_type_error: "O campo ativo deve ser verdadeiro ou falso.",
  }),
});

export function validateStatusUpdate(data: StatusUpdateDto): boolean {
  return statusUpdateSchema.parse(data).active;
}

const productFiltersSchema = z.object({
  category: z.string().trim().max(100, "Invalid category parameter.").optional(),
  technique: z.string().trim().max(100, "Invalid technique parameter.").optional(),
  techniqueName: z.string().trim().max(100, "Invalid technique parameter.").optional(),
  location: z.string().trim().max(150, "Invalid location parameter.").optional(),
  region: z.string().trim().max(100, "Invalid region parameter.").optional(),
  q: z.string().trim().max(150, "Invalid q parameter.").optional(),
}).transform((query): ProductFiltersDto => ({
  ...(query.category ? { category: query.category } : {}),
  ...((query.technique ?? query.techniqueName)
    ? { technique: query.technique ?? query.techniqueName }
    : {}),
  ...(query.location ? { location: query.location } : {}),
  ...(query.region ? { region: query.region } : {}),
  ...(query.q ? { q: query.q } : {}),
}));

export function validateProductFilters(query: unknown): ProductFiltersDto {
  if (typeof query !== "object" || query === null) {
    return {};
  }

  return productFiltersSchema.parse(query);
}
