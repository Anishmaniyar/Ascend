import helmet from "helmet";

export function registerHelmet(app) {
  app.use(helmet());
}
