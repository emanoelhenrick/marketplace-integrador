import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { NotificationService } from "../services/notification.service";
import { notificationIdParamsSchema } from "../validators/notification.validator";

export class NotificationController {
  constructor(private readonly notificationService = new NotificationService()) {}

  listMine = async (req: AuthenticatedRequest, res: Response) =>
    res.status(200).json(await this.notificationService.listMine(req.user!.id));

  markRead = async (req: AuthenticatedRequest, res: Response) => {
    const { id } = notificationIdParamsSchema.parse(req.params);
    return res.status(200).json(await this.notificationService.markRead(req.user!.id, id));
  };

  markAllRead = async (req: AuthenticatedRequest, res: Response) =>
    res.status(200).json(await this.notificationService.markAllRead(req.user!.id));
}
