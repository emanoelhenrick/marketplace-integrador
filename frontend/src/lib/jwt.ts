/** Margem de segurança: considera o token expirado um pouco antes do `exp` real. */
const EXPIRY_SKEW_MS = 30_000;

interface JwtTimeClaims {
  exp?: number;
}

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  const binary = atob(padded);
  return decodeURIComponent(
    Array.from(binary, (char) => "%" + char.charCodeAt(0).toString(16).padStart(2, "0")).join(""),
  );
}

export function decodeJwtPayload<T>(token: string): T {
  const payload = token.split(".")[1];
  if (!payload) throw new Error("Token JWT malformado.");
  return JSON.parse(decodeBase64Url(payload)) as T;
}

export function getJwtExpiration(token: string): number | null {
  const { exp } = decodeJwtPayload<JwtTimeClaims>(token);
  return typeof exp === "number" ? exp * 1000 : null;
}

export function isJwtExpired(token: string, skewMs = EXPIRY_SKEW_MS): boolean {
  try {
    const expiresAt = getJwtExpiration(token);
    return expiresAt !== null && Date.now() >= expiresAt - skewMs;
  } catch {
    return true;
  }
}
