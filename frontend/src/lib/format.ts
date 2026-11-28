export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value || 0);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** Id de pedido para exibição: 8891 -> "#PED-8891". */
export function formatOrderId(id: number | string): string {
  const raw = String(id).replace(/^#/, "");
  if (/^PED-/i.test(raw)) return `#${raw.toUpperCase()}`;
  if (/^\d+$/.test(raw)) return `#PED-${raw.padStart(4, "0")}`;
  return `#PED-${raw.slice(0, 8).toUpperCase()}`;
}
