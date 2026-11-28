/**
 * Tolera as duas formas comuns de resposta de lista: o array puro ou um objeto
 * que o embrulha (`{ orders: [...] }`, `{ items: [...] }`, `{ data: [...] }`).
 */
export function unwrapList<T = Record<string, unknown>>(data: unknown, keys: string[] = []): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of [...keys, "items", "data", "results"]) {
      if (Array.isArray(record[key])) return record[key] as T[];
    }
  }
  return [];
}

/** Aceita `{ order: {...} }` ou o objeto direto. */
export function unwrapOne<T = Record<string, unknown>>(data: unknown, key: string): T {
  if (data && typeof data === "object") {
    const inner = (data as Record<string, unknown>)[key];
    if (inner && typeof inner === "object" && !Array.isArray(inner)) return inner as T;
  }
  return data as T;
}
