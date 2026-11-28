import type { PaymentMethod } from "@/types/order";

export const CATEGORIES = [
  "Cerâmica & Barro",
  "Rendas & Bordados",
  "Xilogravura & Cordel",
  "Escultura em Madeira",
  "Cestaria & Fibras Naturais",
  "Arte Sacra & Popular",
  "Tecelagem & Tapeçaria",
  "Joalheria & Biojoias",
] as const;

export const TECHNIQUES = [
  "Modelagem manual",
  "Torno de oleiro",
  "Queima a lenha",
  "Renda renascença",
  "Renda de bilro",
  "Bordado à mão",
  "Xilogravura",
  "Entalhe em madeira",
  "Trançado em palha e cipó",
  "Tecelagem manual",
  "Papel machê",
  "Pintura popular",
] as const;

export const REGIONS = [
  "Região Metropolitana do Recife",
  "Zona da Mata Norte",
  "Zona da Mata Sul",
  "Agreste Pernambucano",
  "Sertão Pernambucano",
  "Vale do São Francisco",
] as const;

export const BR_STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

/** Checkout simulado: uma única opção, sem cobrança real e sem coletar dados de cartão. */
export const PAYMENT_METHODS: { value: PaymentMethod; label: string; hint: string }[] = [
  { value: "pix", label: "Simulação de PIX / Cartão", hint: "Aprovação imediata (simulada). Nenhuma cobrança real é feita." },
];

/** Último pedido gerado neste navegador: alimenta a tela /purchases-finalize. */
export const LAST_ORDER_KEY = "manoa:last-order";

export const THEME_STORAGE_KEY = "manoa-theme";
export const THEME_CART_KEY = "manoa-cart";

export const ARTISAN_SHARE = 0.85;

export const MAX_QTY_PER_LINE = 99;

export const MAX_COMMENT_LENGTH = 500;
