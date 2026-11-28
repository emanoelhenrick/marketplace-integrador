import axios from "axios";
import type { CepAddress } from "@/types/user";

// Cliente próprio (sem o interceptor do `api`) para nunca enviar o token da sessão a um terceiro.
const viaCep = axios.create({ baseURL: "https://viacep.com.br/ws" });

interface ViaCepResponse {
  erro?: boolean;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
}

export const cepService = {
  /** Endereço de um CEP (8 dígitos), ou null quando não existe. */
  async lookup(digits: string): Promise<CepAddress | null> {
    const { data } = await viaCep.get<ViaCepResponse>(`/${digits}/json/`);
    if (data.erro) return null;
    return {
      street: data.logradouro ?? "",
      neighborhood: data.bairro ?? "",
      city: data.localidade ?? "",
      state: data.uf ?? "",
    };
  },
};
