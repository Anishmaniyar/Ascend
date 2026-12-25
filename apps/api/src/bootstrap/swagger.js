import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import swaggerUi from "swagger-ui-express";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const specPath = path.resolve(__dirname, "../../swagger/openapi.yaml");

const openApiSpec = parseYaml(fs.readFileSync(specPath, "utf8"));

export function registerSwagger(app) {
  app.get("/api-docs.json", (req, res) => {
    res.status(200).json(openApiSpec);
  });

  app.use(
    "/api-docs",
    (req, res, next) => {
      res.removeHeader("Content-Security-Policy");
      next();
    },
    swaggerUi.serve,
    swaggerUi.setup(openApiSpec, {
      customSiteTitle: "Ascend API Docs",
      swaggerOptions: {
        persistAuthorization: true,
      },
    }),
  );
}
