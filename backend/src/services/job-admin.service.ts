import { cache } from "../config/cache";
import { JobRepository } from "../repositories/job.repository";
import { jobProcessor } from "./job-processor.service";

export class JobAdminService {
  constructor(private readonly jobRepository = new JobRepository()) {}

  async overview() {
    const [counts, recent] = await Promise.all([
      this.jobRepository.countByStatus(),
      this.jobRepository.listRecent(),
    ]);

    return { cacheProvider: cache.providerName, counts, recent };
  }

  /** Processa a fila agora (útil na Vercel para reprocessar tarefas reagendadas). */
  async processNow() {
    return jobProcessor.drain();
  }
}
