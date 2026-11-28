import { decodeJwtPayload } from "@/lib/jwt";
import type { User } from "@/types/user";


export function buildUser(token: string, me: Partial<User> = {}, fallbackEmail = ""): User {
  let claims: Partial<User> = {};
  try {
    claims = decodeJwtPayload<Partial<User>>(token);
  } catch {
  }

  const merged = { ...claims, ...me };
  const email = merged.email ?? fallbackEmail;

  return {
    ...merged,
    id: String(merged.id ?? ""),
    name: merged.name ?? (email.split("@")[0] || ""),
    email,
    role: merged.role ?? "client",
    active: merged.active ?? true,
  } as User;
}
