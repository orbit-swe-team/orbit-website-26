import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { authSchema } from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const globalForDatabase = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>;
  drizzleDb?: PostgresJsDatabase<typeof authSchema>;
};

const postgresClient =
  globalForDatabase.postgresClient ?? postgres(databaseUrl);

export const db =
  globalForDatabase.drizzleDb ??
  drizzle(postgresClient, {
    schema: authSchema,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDatabase.postgresClient = postgresClient;
  globalForDatabase.drizzleDb = db;
}
