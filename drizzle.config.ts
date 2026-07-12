import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

const fileEnvironment: Record<string, string | undefined> = {};

config({ path: ".env", processEnv: fileEnvironment, quiet: true });
config({
  override: true,
  path: ".env.local",
  processEnv: fileEnvironment,
  quiet: true,
});

const databaseUrl = process.env.DATABASE_URL ?? fileEnvironment.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: databaseUrl,
  },
  strict: true,
  verbose: true,
});
