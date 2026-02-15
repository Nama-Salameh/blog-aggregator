import { defineConfig } from "drizzle-kit";
import { readConfig } from "./src/config"; // your config reader

const { dbUrl } = readConfig(); // get connection string dynamically

export default defineConfig({
  schema: "src/schema.ts",
  out: "src/db/migrations", // folder for generated migration files
  dialect: "postgresql",
  dbCredentials: {
    url: dbUrl.includes("?") ? dbUrl : `${dbUrl}?sslmode=disable`,
  },
});
