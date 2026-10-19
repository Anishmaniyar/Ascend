import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { env } from "./config/env.js";

// Adapter selection:
//   DB_DRIVER=neon (default) -> Neon serverless driver, for Neon-hosted/prod DBs.
//   DB_DRIVER=pg             -> standard `pg` driver, for local Docker / self-hosted Postgres.
// NOTE: PrismaNeon is a factory taking a *config object*, not a Pool instance.
const createAdapter = () => {
  if (env.dbDriver === "pg") {
    return new PrismaPg({ connectionString: env.databaseUrl });
  }
  return new PrismaNeon({ connectionString: env.databaseUrl });
};

const adapter = createAdapter();

const prisma = new PrismaClient({
  adapter,
});

export default prisma;
