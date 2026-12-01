export class BusinessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BusinessError";
  }
}

export class NotFoundError extends BusinessError {
  constructor(message = "Registro não encontrado.") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ForbiddenError extends BusinessError {
  constructor(message = "Usuário sem permissão.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class UnauthorizedError extends BusinessError {
  constructor(message = "Usuário não autenticado.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ConflictError extends BusinessError {
  constructor(
    message: string,
    public readonly code = "CONFLICT",
    public readonly items?: Array<{ productId: number; available: number }>
  ) {
    super(message);
    this.name = "ConflictError";
  }
}
