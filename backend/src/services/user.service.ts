import { NotFoundError } from "../errors/business-error";
import { UserRepository } from "../repositories/user.repository";

export class UserService {
  constructor(private readonly userRepository = new UserRepository()) {}

  async list() {
    return this.userRepository.listForAdmin();
  }

  async updateActive(id: string, active: boolean) {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundError("Usuário não encontrado.");
    }

    return this.userRepository.updateActive(id, active);
  }
}
