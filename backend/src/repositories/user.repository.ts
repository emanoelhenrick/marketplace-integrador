import { Prisma } from "@prisma/client";
import { prisma } from "../prisma";
import { UserEntity, UserRole } from "../entities/user.entity";

const PUBLIC_ARTISAN_SELECT = {
  id: true,
  name: true,
  role: true,
  active: true,
  avatarUrl: true,
  craft: true,
  craftYears: true,
  quote: true,
  location: true,
  polo: true,
  region: true,
  totalWorks: true,
  culturalSeal: true,
  bio: true,
  culturalHistory: true,
  techniques: true,
  materials: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

const PUBLIC_ARTISAN_PROFILE_SELECT = {
  id: true,
  name: true,
  role: true,
  active: true,
  avatarUrl: true,
  quote: true,
  location: true,
  culturalSeal: true,
  craft: true,
  craftYears: true,
  region: true,
  polo: true,
  totalWorks: true,
  bio: true,
  culturalHistory: true,
  techniques: true,
  materials: true,
} satisfies Prisma.UserSelect;

export type CreateUserInput = Omit<
  UserEntity,
  "id" | "createdAt" | "updatedAt"
> & {
  id?: string;
  createdAt?: Date;
  updatedAt?: Date;
};

export type UpdateUserInput = Partial<CreateUserInput>;

export class UserRepository {
  async listForAdmin() {
    return prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        location: true,
        craft: true,
        culturalSeal: true,
        active: true,
      },
    });
  }

  async listActiveArtisans(filters: {
    craft?: string;
    location?: string;
    region?: string;
  }) {
    return prisma.user.findMany({
      where: {
        role: "artisan",
        active: true,
        ...(filters.craft
          ? { craft: { contains: filters.craft, mode: "insensitive" as const } }
          : {}),
        ...(filters.location
          ? { location: { contains: filters.location, mode: "insensitive" as const } }
          : {}),
        ...(filters.region
          ? { region: { contains: filters.region, mode: "insensitive" as const } }
          : {}),
      },
      select: PUBLIC_ARTISAN_SELECT,
      orderBy: { name: "asc" },
    });
  }

  async findActiveArtisanById(id: string) {
    return prisma.user.findFirst({
      where: { id, role: "artisan", active: true },
      select: PUBLIC_ARTISAN_SELECT,
    });
  }

  async findActiveArtisanProfileById(id: string) {
    return prisma.user.findFirst({
      where: { id, role: "artisan", active: true },
      select: PUBLIC_ARTISAN_PROFILE_SELECT,
    });
  }

  async updateActive(id: string, active: boolean) {
    return prisma.user.update({
      where: { id },
      data: { active },
      select: { id: true, name: true, email: true, role: true, active: true },
    });
  }

  async updateArtisanProfile(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({ where: { id }, data });
  }

  async findAll(): Promise<UserEntity[]> {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
    });

    return users.map(
      (user) =>
        new UserEntity({
          ...user,
          role: user.role as UserRole,
          active: user.active,
          avatarUrl: user.avatarUrl ?? null,
          phone: user.phone ?? null,
          cpf: user.cpf ?? null,
          address: user.address as Record<string, unknown> | null,
          craft: user.craft ?? null,
          craftYears: user.craftYears ?? null,
          quote: user.quote ?? null,
          location: user.location ?? null,
          polo: user.polo ?? null,
          region: user.region ?? null,
          totalWorks: user.totalWorks ?? null,
          culturalSeal: user.culturalSeal,
          bio: user.bio ?? null,
          culturalHistory: user.culturalHistory ?? null,
          techniques: user.techniques,
          materials: user.materials,
        })
    );
  }

  async findById(id: string): Promise<UserEntity | null> {
    const user = await prisma.user.findUnique({ where: { id } });

    if (!user) {
      return null;
    }

    return new UserEntity({
      ...user,
      role: user.role as UserRole,
      active: user.active,
      avatarUrl: user.avatarUrl ?? null,
      phone: user.phone ?? null,
      cpf: user.cpf ?? null,
      address: user.address as Record<string, unknown> | null,
      craft: user.craft ?? null,
      craftYears: user.craftYears ?? null,
      quote: user.quote ?? null,
      location: user.location ?? null,
      polo: user.polo ?? null,
      region: user.region ?? null,
      totalWorks: user.totalWorks ?? null,
      culturalSeal: user.culturalSeal,
      bio: user.bio ?? null,
      culturalHistory: user.culturalHistory ?? null,
      techniques: user.techniques,
      materials: user.materials,
    });
  }

  async findAccountProfileById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        avatarUrl: true,
        phone: true,
        cpf: true,
        address: true,
        createdAt: true,
      },
    });
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (!user) {
      return null;
    }

    return new UserEntity({
      ...user,
      role: user.role as UserRole,
      active: user.active,
      avatarUrl: user.avatarUrl ?? null,
      phone: user.phone ?? null,
      cpf: user.cpf ?? null,
      address: user.address as Record<string, unknown> | null,
      craft: user.craft ?? null,
      craftYears: user.craftYears ?? null,
      quote: user.quote ?? null,
      location: user.location ?? null,
      polo: user.polo ?? null,
      region: user.region ?? null,
      totalWorks: user.totalWorks ?? null,
      culturalSeal: user.culturalSeal,
      bio: user.bio ?? null,
      culturalHistory: user.culturalHistory ?? null,
      techniques: user.techniques,
      materials: user.materials,
    });
  }

  async create(data: CreateUserInput): Promise<UserEntity> {
    const user = await prisma.user.create({
      data: {
        id: data.id,
        name: data.name,
        email: data.email,
        role: (data.role ?? "client") as UserRole,
        active: data.active ?? true,
        avatarUrl: data.avatarUrl ?? null,
        phone: data.phone ?? null,
        cpf: data.cpf ?? null,
        address: data.address
          ? (data.address as import("@prisma/client").Prisma.InputJsonValue)
          : undefined,
        password: data.password,
        craft: data.craft ?? null,
        craftYears: data.craftYears ?? null,
        quote: data.quote ?? null,
        location: data.location ?? null,
        polo: data.polo ?? null,
        region: data.region ?? null,
        totalWorks: data.totalWorks ?? null,
        culturalSeal: data.culturalSeal ?? true,
        bio: data.bio ?? null,
        culturalHistory: data.culturalHistory ?? null,
        techniques: data.techniques ?? [],
        materials: data.materials ?? [],
      },
    });

    return new UserEntity({
      ...user,
      role: user.role as UserRole,
      active: user.active,
      avatarUrl: user.avatarUrl ?? null,
      phone: user.phone ?? null,
      cpf: user.cpf ?? null,
      address: user.address as Record<string, unknown> | null,
      craft: user.craft ?? null,
      craftYears: user.craftYears ?? null,
      quote: user.quote ?? null,
      location: user.location ?? null,
      polo: user.polo ?? null,
      region: user.region ?? null,
      totalWorks: user.totalWorks ?? null,
      culturalSeal: user.culturalSeal,
      bio: user.bio ?? null,
      culturalHistory: user.culturalHistory ?? null,
      techniques: user.techniques,
      materials: user.materials,
    });
  }

  async update(id: string, data: UpdateUserInput): Promise<UserEntity | null> {
    const user = await prisma.user.update({
      where: { id },
      data: {
        name: data.name,
        email: data.email,
        role: data.role as UserRole | undefined,
        active: data.active,
        avatarUrl: data.avatarUrl ?? undefined,
        phone: data.phone ?? undefined,
        password: data.password,
        craft: data.craft ?? undefined,
        craftYears: data.craftYears ?? undefined,
        quote: data.quote ?? undefined,
        location: data.location ?? undefined,
        polo: data.polo ?? undefined,
        region: data.region ?? undefined,
        totalWorks: data.totalWorks ?? undefined,
        culturalSeal: data.culturalSeal ?? undefined,
      },
    });

    return new UserEntity({
      ...user,
      role: user.role as UserRole,
      active: user.active,
      avatarUrl: user.avatarUrl ?? null,
      phone: user.phone ?? null,
      craft: user.craft ?? null,
      craftYears: user.craftYears ?? null,
      quote: user.quote ?? null,
      location: user.location ?? null,
      polo: user.polo ?? null,
      region: user.region ?? null,
      totalWorks: user.totalWorks ?? null,
      culturalSeal: user.culturalSeal,
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.user.delete({ where: { id } });
  }
}
