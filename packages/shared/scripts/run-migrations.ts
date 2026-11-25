import { runMigrations, getDbPool, closeDbPool } from "../src/index";

async function main() {
  await runMigrations();
  console.log("Migraciones ejecutadas correctamente");
  await closeDbPool();
  process.exit(0);
}

main().catch((err) => {
  console.error("Error en migraciones:", err);
  process.exit(1);
});
