import { Request, Response } from "express";
import { ArtisanService } from "../services/artisan.service";
import {
  artisanFiltersSchema,
  idParamsSchema,
  paginationQuerySchema,
} from "../validators/artisan.validator";

export class ArtisanController {
  constructor(private readonly artisanService = new ArtisanService()) {}

  list = async (req: Request, res: Response) => {
    const filters = artisanFiltersSchema.parse(req.query);
    const artisans = await this.artisanService.list(filters);

    return res.status(200).json(artisans);
  };

  getById = async (req: Request, res: Response) => {
    const { id } = idParamsSchema.parse(req.params);
    const artisan = await this.artisanService.getById(id);
    return res.status(200).json(artisan);
  };

  getProducts = async (req: Request, res: Response) => {
    const { id } = idParamsSchema.parse(req.params);
    const { page, limit } = paginationQuerySchema.parse(req.query);
    const result = await this.artisanService.getProducts(
      id,
      page,
      limit
    );

    return res.status(200).json(result);
  };
}
