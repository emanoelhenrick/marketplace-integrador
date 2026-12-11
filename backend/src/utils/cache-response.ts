import { Response } from "express";
import { CacheStatus } from "../config/cache";

/**
 * Responde 200 com o corpo e expõe o resultado do cache no header `X-Cache`
 * (HIT, MISS ou BYPASS) — visível na aba Network do navegador.
 */
export function sendWithCacheStatus<T>(
  res: Response,
  result: { value: T; status: CacheStatus },
  statusCode = 200
) {
  res.setHeader("X-Cache", result.status);
  return res.status(statusCode).json(result.value);
}
