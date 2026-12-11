import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { JobAdminService } from "../services/job-admin.service";

export class JobController {
  constructor(private readonly jobAdminService = new JobAdminService()) {}

  overview = async (_req: AuthenticatedRequest, res: Response) =>
    res.status(200).json(await this.jobAdminService.overview());

  processNow = async (_req: AuthenticatedRequest, res: Response) =>
    res.status(200).json(await this.jobAdminService.processNow());
}
