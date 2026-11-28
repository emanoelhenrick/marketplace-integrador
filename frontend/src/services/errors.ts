import axios from "axios";
import type { ApiErrorInfo } from "@/types/common";

interface BackendBody {
  error?: string;
  message?: string;
  code?: string;
  errors?: Record<string, string>;
  items?: { productId: number | string; available: number }[];
}

const DEFAULTS: Record<number, [code: string, message: string]> = {
  400: ["VALIDATION_ERROR", "Dados inválidos. Verifique os campos preenchidos."],
  401: ["UNAUTHORIZED", "Sua sessão expirou. Entre novamente."],
  403: ["FORBIDDEN", "Você não tem permissão para esta ação."],
  404: ["NOT_FOUND", "Não encontramos o que você procura."],
  409: ["CONFLICT", "A operação entrou em conflito com o estado atual."],
  422: ["VALIDATION_ERROR", "Dados inválidos. Verifique os campos preenchidos."],
};

/**
 * Normaliza qualquer erro de requisição. `messages` troca a mensagem padrão de
 * um status (ex.: 401 no login significa "senha inválida", não "sessão expirada").
 */
export function parseApiError(
  error: unknown,
  fallback = "Não foi possível concluir a operação.",
  messages: Partial<Record<number, string>> = {},
): ApiErrorInfo {
  if (!axios.isAxiosError<BackendBody>(error)) {
    return { status: null, code: "UNKNOWN", message: fallback };
  }
  if (!error.response) {
    return {
      status: null,
      code: "NETWORK_ERROR",
      message: "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.",
    };
  }

  const { status, data } = error.response;
  const [defaultCode, defaultMessage] =
    DEFAULTS[status] ??
    (status >= 500
      ? ["SERVER_ERROR", "Erro interno no servidor. Tente novamente em instantes."]
      : ["UNKNOWN", fallback]);

  return {
    status,
    code: data?.code ?? defaultCode,
    message: data?.error ?? data?.message ?? messages[status] ?? defaultMessage,
    fieldErrors: data?.errors,
    stockItems: data?.items,
  };
}

const STOCK_MESSAGE = /estoque|stock/i;

/** 409 (ou 422) de estoque: pelo código, pela lista de itens ou pela mensagem do servidor. */
export const isStockConflict = (e: ApiErrorInfo) =>
  (e.status === 409 || e.status === 422) &&
  (e.code === "INSUFFICIENT_STOCK" || e.code === "OUT_OF_STOCK" || !!e.stockItems || STOCK_MESSAGE.test(e.message));
