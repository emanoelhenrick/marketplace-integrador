export type UserRole = "client" | "artisan" | "admin";

export class UserEntity {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  avatarUrl: string | null;
  phone: string | null;
  cpf: string | null;
  address: unknown;
  password: string;
  createdAt: Date;
  updatedAt: Date;
  craft: string | null;
  craftYears: string | null;
  quote: string | null;
  location: string | null;
  polo: string | null;
  region: string | null;
  totalWorks: number | null;
  culturalSeal: boolean;
  bio: string | null;
  culturalHistory: string | null;
  techniques: string[];
  materials: string[];

  constructor(data: Partial<UserEntity> = {}) {
    this.id = data.id ?? "";
    this.name = data.name ?? "";
    this.email = (data.email ?? "").trim().toLowerCase();
    this.role = data.role ?? "client";
    this.active = data.active ?? true;
    this.avatarUrl = data.avatarUrl ?? null;
    this.phone = data.phone ?? null;
    this.cpf = data.cpf ?? null;
    this.address = data.address ?? null;
    this.password = data.password ?? "";
    this.createdAt = data.createdAt ?? new Date();
    this.updatedAt = data.updatedAt ?? new Date();
    this.craft = data.craft ?? null;
    this.craftYears = data.craftYears ?? null;
    this.quote = data.quote ?? null;
    this.location = data.location ?? null;
    this.polo = data.polo ?? null;
    this.region = data.region ?? null;
    this.totalWorks = data.totalWorks ?? null;
    this.culturalSeal = data.culturalSeal ?? true;
    this.bio = data.bio ?? null;
    this.culturalHistory = data.culturalHistory ?? null;
    this.techniques = data.techniques ?? [];
    this.materials = data.materials ?? [];
  }
}
