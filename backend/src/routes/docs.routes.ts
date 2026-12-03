import { Router, Response } from "express";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "../config/swagger";

const router = Router();


const SWAGGER_UI_CDN = "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.17.14";

router.use("/", swaggerUi.serve);
router.get("/", swaggerUi.setup(swaggerSpec, {
  customSiteTitle: "Manoa Marketplace API",
  customCssUrl: `${SWAGGER_UI_CDN}/swagger-ui.min.css`,
  customJs: [
    `${SWAGGER_UI_CDN}/swagger-ui-bundle.min.js`,
    `${SWAGGER_UI_CDN}/swagger-ui-standalone-preset.min.js`,
  ],
  swaggerOptions: {
    persistAuthorization: true,
  },
}));

router.get("/swagger.json", (_req, res: Response) => {
  res.setHeader("Content-Type", "application/json");
  return res.json(swaggerSpec);
});

export default router;
