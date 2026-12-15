/**
 * Runs before `next build`. On a production deploy it brings the live database
 * up to date; a failure stops the deploy, so the old version stays online.
 * Everywhere else it does nothing: use `npm run db:migrate` there.
 *
 * The old version keeps running until the build ends, so every migration must
 * also work with the code that's already live.
 */
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";

if (process.env.VERCEL_ENV === "production") {
  // The direct connection, as in drizzle.config.ts.
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("[migrate] DATABASE_URL isn't set for Production in Vercel.");
    process.exit(1);
  }
  const pool = new Pool({ connectionString });
  await migrate(drizzle({ client: pool }), { migrationsFolder: "drizzle" });
  await pool.end();
  console.log("[migrate] The database is up to date.");
}
