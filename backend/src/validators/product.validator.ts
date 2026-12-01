import {
  CreateProductDto,
  StatusUpdateDto,
  StockUpdateDto,
  ProductFiltersDto,
  UpdateProductDto,
} from "../dto/product.dto";
import { BusinessError } from "../errors/business-error";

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

export function validateCreateProduct(
  data: CreateProductDto
): ValidatedCreateProductData {
  const missingFields: string[] = [];
  const name = data.name;
  const technique = data.technique ?? data.category;
  const location = data.location;
  const category = data.category ?? data.technique;

  if (isBlank(name)) {
    missingFields.push("nome");
  }

  if (isBlank(category)) {
    missingFields.push("categoria");
  }

  if (isBlank(technique)) {
    missingFields.push("técnica");
  }

  if (isBlank(location)) {
    missingFields.push("município");
  }

  if (data.price === undefined || data.price === null || isBlank(data.price)) {
    missingFields.push("preço");
  }

  if (isBlank(data.quantity)) {
    missingFields.push("estoque inicial");
  }

  if (missingFields.length > 0) {
    throw new BusinessError(
      `Campos obrigatórios não preenchidos: ${missingFields.join(", ")}.`
    );
  }

  const price = parsePrice(data.price as number | string);
  const quantity = parseQuantity(data.quantity);

  return {
    name: name!.trim(),
    category: category!.trim(),
    technique: technique!.trim(),
    price,
    location: location?.trim() ?? "",
    region: normalizeOptionalText(data.region),
    description: data.description?.trim() || null,
    story: normalizeOptionalText(data.story),
    image: data.image?.trim() || null,
    quantity,
  };
}

function isBlank(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === "string" && value.trim() === "");
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  return value?.trim() || null;
}

export function parsePrice(value: number | string): number {
  const normalizedValue = typeof value === "string" ? value.trim().replace(",", ".") : String(value);

  if (!isNumericPrice(normalizedValue)) {
    throw new BusinessError("Preço inválido.");
  }

  const price = Number(normalizedValue);

  if (!Number.isFinite(price)) {
    throw new BusinessError("Preço inválido.");
  }

  if (price <= 0) {
    throw new BusinessError("O preço deve ser maior que zero.");
  }

  if (getDecimalPlaces(normalizedValue) > 2) {
    throw new BusinessError("O preço deve ter no máximo 2 casas decimais.");
  }

  if (price > MAX_PRICE) {
    throw new BusinessError("O preço informado excede o valor máximo permitido.");
  }

  return price;
}

function isNumericPrice(value: string): boolean {
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value);
}

function getDecimalPlaces(value: string): number {
  const [coefficient, exponentText] = value.toLowerCase().split("e");
  const decimalPlaces = coefficient.split(".")[1]?.length ?? 0;
  const exponent = exponentText ? Number(exponentText) : 0;

  return Math.max(0, decimalPlaces - exponent);
}

export function parseQuantity(value: CreateProductDto["quantity"]): number {
  if (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "")
  ) {
    return 0;
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
      throw new BusinessError(
        "A quantidade deve ser um número inteiro maior ou igual a zero."
      );
    }

    if (value > MAX_QUANTITY) {
      throw new BusinessError("A quantidade informada excede o valor máximo permitido.");
    }

    return value;
  }

  if (typeof value !== "string" || !/^\d+$/.test(value.trim())) {
    throw new BusinessError(
      "A quantidade deve ser um número inteiro maior ou igual a zero."
    );
  }

  const quantity = Number(value.trim());

  if (quantity > MAX_QUANTITY) {
    throw new BusinessError("A quantidade informada excede o valor máximo permitido.");
  }

  if (!Number.isFinite(quantity) || !Number.isInteger(quantity) || quantity < 0) {
    throw new BusinessError(
      "A quantidade deve ser um número inteiro maior ou igual a zero."
    );
  }

  return quantity;
}

export function validateUpdateProduct(
  data: UpdateProductDto
): ValidatedUpdateProductData {
  const missingFields: string[] = [];

  if (isBlank(data.name)) {
    missingFields.push("nome");
  }

  if (isBlank(data.category)) {
    missingFields.push("categoria");
  }

  if (isBlank(data.technique)) {
    missingFields.push("técnica");
  }

  if (data.price === undefined || data.price === null || isBlank(data.price)) {
    missingFields.push("preço");
  }

  if (missingFields.length > 0) {
    throw new BusinessError(
      `Campos obrigatórios não preenchidos: ${missingFields.join(", ")}.`
    );
  }

  return {
    name: data.name!.trim(),
    category: data.category!.trim(),
    technique: data.technique!.trim(),
    price: parsePrice(data.price as number | string),
    ...(isBlank(data.location) ? {} : { location: data.location!.trim() }),
    ...(data.region === undefined ? {} : { region: normalizeOptionalText(data.region) }),
    ...(isBlank(data.description) ? {} : { description: data.description!.trim() }),
    ...(data.story === undefined ? {} : { story: normalizeOptionalText(data.story) }),
    ...(isBlank(data.image) ? {} : { image: data.image!.trim() }),
    ...(data.quantity === undefined
      ? {}
      : { quantity: validateStockUpdate({ quantity: data.quantity }) }),
  };
}

export function validateStockUpdate(data: StockUpdateDto): number {
  const value = data.quantity ?? data.stock;

  if (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "")
  ) {
    throw new BusinessError("Campos obrigatórios não preenchidos: quantidade.");
  }

  return parseQuantity(value);
}

export function validateStatusUpdate(data: StatusUpdateDto): boolean {
  if (typeof data.active !== "boolean") {
    throw new BusinessError("O campo ativo deve ser verdadeiro ou falso.");
  }

  return data.active;
}

export function validateProductFilters(query: unknown): ProductFiltersDto {
  if (typeof query !== "object" || query === null) {
    return {};
  }

  const record = query as Record<string, unknown>;
  const category = record.category;
  const technique = record.technique ?? record.techniqueName;
  const location = record.location;
  const region = record.region;
  const q = record.q;
  const filters: ProductFiltersDto = {};

  if (category !== undefined) {
    if (typeof category !== "string") {
      throw new BusinessError("Invalid category parameter.");
    }

    const normalizedCategory = category.trim();
    if (normalizedCategory.length > 100) {
      throw new BusinessError("Invalid category parameter.");
    }
    if (normalizedCategory) {
      filters.category = normalizedCategory;
    }
  }

  if (technique !== undefined) {
    if (typeof technique !== "string") {
      throw new BusinessError("Invalid technique parameter.");
    }

    const normalizedTechnique = technique.trim();
    if (normalizedTechnique.length > 100) {
      throw new BusinessError("Invalid technique parameter.");
    }
    if (normalizedTechnique) {
      filters.technique = normalizedTechnique;
    }
  }

  if (location !== undefined) {
    if (typeof location !== "string") {
      throw new BusinessError("Invalid location parameter.");
    }

    const normalizedLocation = location.trim();
    if (normalizedLocation.length > 150) {
      throw new BusinessError("Invalid location parameter.");
    }
    if (normalizedLocation) {
      filters.location = normalizedLocation;
    }
  }

  for (const [field, value, maxLength] of [
    ["region", region, 100],
    ["q", q, 150],
  ] as const) {
    if (value !== undefined) {
      if (typeof value !== "string" || value.trim().length > maxLength) {
        throw new BusinessError(`Invalid ${field} parameter.`);
      }

      if (value.trim()) {
        filters[field] = value.trim();
      }
    }
  }

  return filters;
}