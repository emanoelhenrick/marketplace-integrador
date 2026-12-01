import type { Order } from "@/types/order";
import type { Product } from "@/types/product";
import type { User, UserRole } from "@/types/user";

export const ROLE_LABEL: Record<UserRole, string> = {
  client: "Cliente",
  artisan: "Artesão(ã)",
  admin: "Administração",
};

export type Role = UserRole | null; 

const same = (a: unknown, b: unknown) => String(a) === String(b);

export const itemBelongsTo = (item: { artisanId?: number | string }, artisanId: number | string): boolean =>
  item.artisanId === undefined || item.artisanId === null || item.artisanId === "" || same(item.artisanId, artisanId);

export const ACCESS = {
  anyUser: ["client", "artisan", "admin"],
  client: ["client"],
  artisan: ["artisan"],
  admin: ["admin"],
} as const satisfies Record<string, readonly UserRole[]>;

export const allowRoles = (list: readonly UserRole[]): UserRole[] => [...list];

export const canPurchase = (role: Role) => role === null || role === "client";

export const canEditProduct = (user: User | null, product: Pick<Product, "artisanId">) =>
  !!user &&
  user.role === "artisan" &&
  product.artisanId != null &&
  same(user.id, product.artisanId);

export function canManageArtisan(user: User | null, artisanId: number | string) {
  if (!user) return false;
  return user.role === "admin" || (user.role === "artisan" && same(user.id, artisanId));
}

export function canViewOrder(user: User | null, order: Order) {
  if (!user) return false;
  if (user.role === "admin") return true;

  if (user.role === "client") {
    return order.userId == null || same(order.userId, user.id);
  }

  if (!order.items?.length) return true;
  return order.items.some((item) => itemBelongsTo(item, user.id));
}

export function visibleOrderItems(user: User | null, order: Order) {
  if (user?.role === "artisan") {
    return order.items.filter((item) => itemBelongsTo(item, user.id));
  }
  return order.items;
}

export const getHomeRoute = (role: Role) =>
  role === "client" || role === null ? "/products" : "/dashboard";

export const getDashboardLabel = (role: Role) =>
  role === "admin"
    ? "Painel administrativo"
    : role === "artisan"
      ? "Minhas vendas"
      : "Meus pedidos";

export interface NavItem {
  href: string;
  label: string;
}

export function getNavLinks(role: Role): NavItem[] {
  const common: NavItem[] = [
    { href: "/products", label: "Produtos" },
    { href: "/artisans", label: "Mestres e Histórias" },
    { href: "/poles", label: "Polos Criativos" },
  ];

  if (role === "client") return [...common, { href: "/orders", label: "Meus pedidos" }];
  if (role === "artisan")
    return [
      ...common,
      { href: "/orders", label: "Minhas vendas" },
      { href: "/products/new", label: "Adicionar produto" },
    ];
  if (role === "admin")
    return [
      ...common,
      { href: "/orders", label: "Painel" },
      { href: "/admin/users", label: "Usuários" },
    ];
  return common;
}

export function safeRedirect(path: string | null | undefined, fallback = "/") {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return fallback;
  return path;
}