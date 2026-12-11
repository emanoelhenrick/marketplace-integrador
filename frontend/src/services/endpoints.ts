import type { Id } from "@/types/common";

/** Rotas alinhadas ao Swagger do backend (http://localhost:3000/docs). */
export const ENDPOINTS = {
  auth: { login: "/auth/login", register: "/auth/register", me: "/auth/me" },
   recommendations: "/recommendations",

  products: {
    list: "/products",
    mine: "/products/mine",
    byId: (id: Id) => `/products/${id}`,
    status: (id: Id) => `/products/${id}/status`,
    stock: (id: Id) => `/products/${id}/stock`,
    reviews: (id: Id) => `/products/${id}/reviews`,
  },

  reviews: {
    byProduct: (id: Id) => `/reviews/product/${id}`,
    create: "/reviews",
  },

  artisans: {
    list: "/artisans",
    byId: (id: Id) => `/artisans/${id}`,
    products: (id: Id) => `/artisans/${id}/products`,
  },

  users: {
    list: "/users",
    publicProfile: (id: Id) => `/users/${id}/profile`,
    myProfile: "/users/me/profile",
    status: (id: Id) => `/users/${id}/status`,
  },

  cart: {
    root: "/cart",
    items: "/cart/items",
    item: (productId: Id) => `/cart/items/${productId}`,
  },

  orders: {
    finalize: "/purchases/finalize",
    mine: "/orders",
    byId: (id: Id) => `/orders/${id}`,
    artisan: "/artisan/orders",
    artisanById: (id: Id) => `/artisan/orders/${id}`,
    artisanStatus: (id: Id) => `/artisan/orders/${id}/status`,
  },

  admin: {
    dashboard: "/admin/dashboard",
    jobs: "/admin/jobs",
  },

  notifications: {
    list: "/notifications",
    read: (id: Id) => `/notifications/${id}/read`,
    readAll: "/notifications/read-all",
  },
} as const;
