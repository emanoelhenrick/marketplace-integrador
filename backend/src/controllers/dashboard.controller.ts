import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { DashboardService } from "../services/dashboard.service";
import { dashboardPeriodSchema } from "../validators/dashboard.validator";

export class DashboardController {
  constructor(private readonly dashboardService = new DashboardService()) {}

  getIndicators = async (req: AuthenticatedRequest, res: Response) => {
    const { startDate, endDate } = dashboardPeriodSchema.parse(req.query);
    const result = await this.dashboardService.getIndicators({
      startDate,
      endDate,
    });

    return res.status(200).json(result);
  };
}
