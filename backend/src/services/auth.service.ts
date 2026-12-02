import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { JWT_EXPIRES_IN, JWT_SECRET } from "../config/auth";
import { UserRepository } from "../repositories/user.repository";

export class AuthService {
  private userRepository = new UserRepository();

  async getCurrentUser(id: string) {
    return this.userRepository.findAccountProfileById(id);
  }

  async register(data: {
    name: string;
    email: string;
    password: string;
    role?: "client" | "artisan" | "admin";
    avatarUrl?: string | null;
    phone?: string | null;
    cpf?: string | null;
    address?: Record<string, unknown> | null;
    craft?: string | null;
    craftYears?: string | null;
    quote?: string | null;
    location?: string | null;
    polo?: string | null;
    region?: string | null;
    totalWorks?: number | null;
  }) {
    const email = data.email.trim().toLowerCase();
    const existingUser = await this.userRepository.findByEmail(email);

    if (existingUser) {
      throw new Error("Usuário já cadastrado.");
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await this.userRepository.create({
      name: data.name,
      email,
      password: passwordHash,
      role: data.role ?? "client",
      avatarUrl: data.avatarUrl ?? null,
      phone: data.phone ?? null,
      cpf: data.cpf ?? null,
      address: data.address ?? null,
      craft: data.craft ?? null,
      craftYears: data.craftYears ?? null,
      quote: data.quote ?? null,
      location: data.location ?? null,
      polo: data.polo ?? null,
      region: data.region ?? null,
      totalWorks: data.totalWorks ?? null,
      culturalSeal: true,
      bio: null,
      culturalHistory: null,
      techniques: [],
      materials: [],
      active: true,
    });

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      {
        expiresIn: JWT_EXPIRES_IN,
      }
    );

    return { token };
  }

  async login(data: { email: string; password: string }) {
    const email = data.email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new Error("Credenciais inválidas.");
    }

    if (!user.active) {
      throw new Error("Conta desativada. Entre em contato com a administração.");
    }

    const validPassword = await bcrypt.compare(data.password, user.password);

    if (!validPassword) {
      throw new Error("Credenciais inválidas.");
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      {
        expiresIn: JWT_EXPIRES_IN,
      }
    );

    return { token };
  }
}
