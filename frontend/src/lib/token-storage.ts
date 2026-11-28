export const AUTH_STORAGE_KEY = "manoa:auth-token";

const getStorage = (): Storage | null => {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export function readStoredToken(): string | null {
  try {
    return getStorage()?.getItem(AUTH_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function storeToken(token: string): void {
  try {
    getStorage()?.setItem(AUTH_STORAGE_KEY, token);
  } catch {
  }
}

export function clearStoredToken(): void {
  try {
    getStorage()?.removeItem(AUTH_STORAGE_KEY);
  } catch {
  }
}
