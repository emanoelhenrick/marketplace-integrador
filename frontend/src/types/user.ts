import type { Id } from "./common";

export type UserRole = "client" | "artisan" | "admin";

export interface User {
  id: Id;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  phone?: string;
  cpf?: string;
  address?: Partial<RegisterAddress> | null;
  createdAt?: string;
  /** Conta desativada não consegue entrar, mas o histórico (pedidos, avaliações) é mantido. */
  active?: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

/** Resposta de /auth/login e /auth/register: o backend devolve apenas o JWT. */
export interface AuthResponse {
  token: string;
}

export interface RegisterAddress {
  zipCode: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  cpf: string;
  phone: string;
  password: string;
  role: Extract<UserRole, "client" | "artisan">;
  address: RegisterAddress;
}

/** Endereço devolvido pela consulta de CEP. */
export type CepAddress = Pick<RegisterAddress, "street" | "neighborhood" | "city" | "state">;
