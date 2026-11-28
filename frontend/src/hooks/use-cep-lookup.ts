"use client";

import { useState } from "react";
import { onlyDigits } from "@/lib/text";
import { cepService } from "@/services/cepService";
import type { CepAddress } from "@/types/user";

/** Consulta o endereço de um CEP. Falha é silenciosa: o usuário preenche à mão. */
export function useCepLookup() {
  const [isFetching, setIsFetching] = useState(false);

  const lookup = async (zipCode: string): Promise<CepAddress | null> => {
    const digits = onlyDigits(zipCode);
    if (digits.length !== 8) return null;

    setIsFetching(true);
    try {
      return await cepService.lookup(digits);
    } catch {
      return null;
    } finally {
      setIsFetching(false);
    }
  };

  return { lookup, isFetching };
}
