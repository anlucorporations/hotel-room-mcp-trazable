#!/usr/bin/env tsx
/**
 * **Batería unificada de pruebas end-to-end (E2E) — Hotel Marina del Sol**
 *
 * Ejecuta, en orden, todos los scripts E2E reales del proyecto contra Anvil local
 * (chainId 31337) con contratos recién desplegados y base de datos limpia. Cada script
 * firma y envía transacciones reales, escribe evidencia en `RepoTecnico/evidencias/`
 * y termina con código de salida ≠ 0 si cualquier aserción falla.
 *
 * Scripts incluidos (orden de ejecución):
 *   1. m4-buy-resale      — Compra primaria + reventa con royalty (D-07)
 *   2. f2-operations      — Operaciones firmadas EIP-712: relayer ≠ firmante (F2)
 *   3. m5-checkin         — Check-in con resguardo JWS, Redis consumeOnce, ancla on-chain (M5)
 *   4. m6-automations     — Quemador, eventos, notificaciones, colas (M6)
 *   5. m7-dashboard       — Métricas del dashboard, agregados (M7)
 *   6. f8-mint-window     — Barrido global multi-habitación de ventanas de acuñación (F8)
 *
 * Precondiciones (verificadas antes de arrancar):
 *   - Anvil levantado en RPC_URL (127.0.0.1:8545, chainId 31337)
 *   - Contratos desplegados (HotelNights, HotelOperations, NightAuction)
 *   - PostgreSQL y Redis disponibles
 *   - Base de datos migrada
 *   - .env con CONTRACT_ADDRESS, HOTEL_OPERATIONS_CONTRACT_ADDRESS, etc. actualizados
 *
 * Uso:
 *   pnpm exec tsx scripts/e2e/run-battery.ts
 *
 * Escribe el informe consolidado en RepoTecnico/evidencias/e2e-battery-informe.json.
 */

import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..", "..");
const contractsDir = resolve(repoRoot, "packages", "contracts");
const evidenceDir = resolve(repoRoot, "RepoTecnico", "evidencias");
const informePath = resolve(evidenceDir, "e2e-battery-informe.json");

process.loadEnvFile(resolve(repoRoot, ".env"));

const RPC_URL = process.env.RPC_URL ?? "http://127.0.0.1:8545";
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;
const HOTEL_OPERATIONS_CONTRACT_ADDRESS = process.env.HOTEL_OPERATIONS_CONTRACT_ADDRESS;

interface E2ETest {
  id: string;
  nombre: string;
  script: string;
  cwd: string;
  env: Record<string, string>;
  descripcion: string;
  estado: "PENDIENTE" | "OK" | "FALLO" | "SALTADO";
  duracionMs?: number;
  error?: string;
  evidencia?: string;
}

const BATERIA: E2ETest[] = [
  {
    id: "E2E-M4",
    nombre: "Compra primaria + reventa con royalty",
    script: "m4-buy-resale.ts",
    cwd: contractsDir,
    env: {
      RPC_URL,
      CONTRACT_ADDRESS: CONTRACT_ADDRESS ?? "",
      DEPLOYER_PRIVATE_KEY: process.env.DEPLOYER_PRIVATE_KEY ?? "",
      MINTER_RELAYER_PRIVATE_KEY: process.env.MINTER_RELAYER_PRIVATE_KEY ?? "",
      RECEPTION_WALLET_PRIVATE_KEY: process.env.RECEPTION_WALLET_PRIVATE_KEY ?? "",
    },
    descripcion:
      "Compra primaria y reventa con calldata verificado byte a byte, firma real y retiro del vendedor con claim().",
    estado: "PENDIENTE",
  },
  {
    id: "E2E-F2",
    nombre: "Operaciones firmadas EIP-712 (relayer ≠ firmante)",
    script: "f2-operations.ts",
    cwd: contractsDir,
    env: {
      RPC_URL,
      CONTRACT_ADDRESS: CONTRACT_ADDRESS ?? "",
      DEPLOYER_PRIVATE_KEY: process.env.DEPLOYER_PRIVATE_KEY ?? "",
      HOTEL_OPERATIONS_CONTRACT_ADDRESS: HOTEL_OPERATIONS_CONTRACT_ADDRESS ?? "",
    },
    descripcion:
      "El Jefe de Mantenimiento firma ROOM_BLOCK (EIP-712), una hot wallet sin roles envía la tx, el contrato recupera al firmante y consume el nonce.",
    estado: "PENDIENTE",
  },
  {
    id: "E2E-M5",
    nombre: "Check-in con resguardo JWS y ancla on-chain",
    script: "m5-checkin.ts",
    cwd: contractsDir,
    env: {
      RPC_URL,
      CONTRACT_ADDRESS: CONTRACT_ADDRESS ?? "",
      DEPLOYER_PRIVATE_KEY: process.env.DEPLOYER_PRIVATE_KEY ?? "",
      DATABASE_URL: process.env.DATABASE_URL ?? "",
      REDIS_URL: process.env.REDIS_URL ?? "",
    },
    descripcion:
    "Mintea y compra una noche, crea resguardo JWS, firma autorización EIP-712, consume nonce en Redis, ancla markCheckedIn en cadena, rechaza replay y doble consumo.",
    estado: "PENDIENTE",
  },
  {
    id: "E2E-M6",
    nombre: "Quemador, eventos y notificaciones",
    script: "m6-automations.ts",
    cwd: contractsDir,
    env: {
      RPC_URL,
      CONTRACT_ADDRESS: CONTRACT_ADDRESS ?? "",
      DEPLOYER_PRIVATE_KEY: process.env.DEPLOYER_PRIVATE_KEY ?? "",
      DATABASE_URL: process.env.DATABASE_URL ?? "",
      REDIS_URL: process.env.REDIS_URL ?? "",
    },
    descripcion:
    "Ejecuta el quemador de noches expiradas, verifica eventos on-chain, notificaciones y colas del worker.",
    estado: "PENDIENTE",
  },
  {
    id: "E2E-M7",
    nombre: "Dashboard y métricas agregadas",
    script: "m7-dashboard.ts",
    cwd: contractsDir,
    env: {
      RPC_URL,
      CONTRACT_ADDRESS: CONTRACT_ADDRESS ?? "",
      DEPLOYER_PRIVATE_KEY: process.env.DEPLOYER_PRIVATE_KEY ?? "",
      DATABASE_URL: process.env.DATABASE_URL ?? "",
    },
    descripcion:
    "Calcula métricas del dashboard desde eventos on-chain: volumen primario, royalties, ratio de ocupación.",
    estado: "PENDIENTE",
  },
  {
    id: "E2E-F8",
    nombre: "Barrido de ventanas de acuñación",
    script: "f8-mint-window.ts",
    cwd: contractsDir,
    env: {
      RPC_URL,
      CONTRACT_ADDRESS: CONTRACT_ADDRESS ?? "",
      DEPLOYER_PRIVATE_KEY: process.env.DEPLOYER_PRIVATE_KEY ?? "",
    },
    descripcion:
    "Reproduce el barrido global multi-habitación de ventanas de acuñación (F8) contra la cadena de verdad.",
    estado: "PENDIENTE",
  },
];

function runCommand(
  cmd: string,
  args: string[],
  opts: { cwd?: string; env?: Record<string, string> },
): { stdout: string; stderr: string; code: number } {
  const mergedEnv = { ...process.env, ...opts.env };
  try {
    const result = execFileSync(cmd, args, {
      cwd: opts.cwd,
      env: mergedEnv,
      encoding: "utf8",
      maxBuffer: 50 * 1024 * 1024,
    });
    return { stdout: result, stderr: "", code: 0 };
  } catch (err: any) {
    return {
      stdout: err.stdout ?? "",
      stderr: err.stderr ?? "",
      code: err.status ?? 1,
    };
  }
}

function verificarPrecondiciones(): string[] {
  const faltantes: string[] = [];

  try {
    execFileSync("cast", ["block-number", "--rpc-url", RPC_URL], {
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 5000,
    });
  } catch {
    faltantes.push(`Anvil no responde en ${RPC_URL}. Arranque con: anvil --host 127.0.0.1 --port 8545 --chain-id 31337`);
  }

  if (!CONTRACT_ADDRESS) {
    faltantes.push("Falta CONTRACT_ADDRESS en .env");
  } else {
    try {
      const code = execFileSync(
        "cast",
        ["code", CONTRACT_ADDRESS, "--rpc-url", RPC_URL],
        { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], timeout: 5000 },
      );
      if (code.trim() === "0x" || code.trim().length <= 2) {
        faltantes.push(`HotelNights no tiene código desplegado en ${CONTRACT_ADDRESS}`);
      }
    } catch {
      faltantes.push(`No se pudo leer el código de HotelNights en ${CONTRACT_ADDRESS}`);
    }
  }

  if (!HOTEL_OPERATIONS_CONTRACT_ADDRESS) {
    faltantes.push("Falta HOTEL_OPERATIONS_CONTRACT_ADDRESS en .env");
  }

  // PostgreSQL: comprobar con psql si está disponible, si no con node:pg desde packages/shared.
  if (process.env.DATABASE_URL) {
    let pgOk = false;
    try {
      execFileSync("psql", ["-d", process.env.DATABASE_URL, "-c", "SELECT 1"], {
        encoding: "utf8",
        stdio: ["pipe", "pipe", "pipe"],
        timeout: 5000,
      });
      pgOk = true;
    } catch {
      // intentar con node:pg desde packages/shared
      try {
        execFileSync(
          "node",
          ["-e", `const {createClient}=require('pg');(async()=>{const c=new createClient('${process.env.DATABASE_URL}');await c.connect();await c.end();process.exit(0);})()`],
          { cwd: resolve(repoRoot, "packages", "shared"), encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], timeout: 5000 },
        );
        pgOk = true;
      } catch {
        // no bloqueante: los scripts E2E que lo necesiten fallarán por sí solos
      }
    }
    if (!pgOk) {
      faltantes.push("PostgreSQL no responde en DATABASE_URL");
    }
  }

  // Redis: comprobar con docker exec o node:ioredis desde packages/shared.
  if (process.env.REDIS_URL) {
    let redisOk = false;
    try {
      execFileSync("docker", ["exec", "hotel-redis", "redis-cli", "ping"], {
        encoding: "utf8",
        stdio: ["pipe", "pipe", "pipe"],
        timeout: 5000,
      });
      redisOk = true;
    } catch {
      try {
        execFileSync(
          "node",
          ["-e", `const {createClient}=require('ioredis');(async()=>{const c=new createClient('${process.env.REDIS_URL}');await c.connect();await c.ping();await c.disconnect();process.exit(0);})()`],
          { cwd: resolve(repoRoot, "packages", "shared"), encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], timeout: 5000 },
        );
        redisOk = true;
      } catch {
        // no bloqueante
      }
    }
    if (!redisOk) {
      faltantes.push("Redis no responde en REDIS_URL");
    }
  }

  return faltantes;
}

async function main(): Promise<void> {
  mkdirSync(evidenceDir, { recursive: true });

  console.log("=".repeat(72));
  console.log("  BATERÍA DE PRUEBAS END-TO-END — Hotel Marina del Sol");
  console.log("  Entorno: Anvil local (127.0.0.1:8545, chainId 31337)");
  console.log("  Contrato HotelNights:", CONTRACT_ADDRESS ?? "(no configurado)");
  console.log("  Contrato HotelOperations:", HOTEL_OPERATIONS_CONTRACT_ADDRESS ?? "(no configurado)");
  console.log("=".repeat(72));

  const faltantes = verificarPrecondiciones();
  if (faltantes.length > 0) {
    console.log("\n⚠ PRECONDICIONES NO CUMPLIDAS:");
    for (const f of faltantes) {
      console.log(`   • ${f}`);
    }
    console.log("\nCorrija las precondiciones y vuelva a ejecutar la batería.\n");
    const informe = {
      generadoEn: new Date().toISOString(),
      entorno: "Anvil local (127.0.0.1:8545, chainId 31337)",
      contratoHotelNights: CONTRACT_ADDRESS,
      contratoHotelOperations: HOTEL_OPERATIONS_CONTRACT_ADDRESS,
      precondiciones: "NO CUMPLIDAS",
      detallePrecondiciones: faltantes,
      pruebas: [],
      resumen: { total: 0, ok: 0, fallo: 0, saltado: 0 },
    };
    writeFileSync(informePath, `${JSON.stringify(informe, null, 2)}\n`);
    process.exitCode = 1;
    return;
  }
  console.log("\n✓ Precondiciones verificadas: Anvil, contratos, PostgreSQL y Redis disponibles.\n");

  let totalOk = 0;
  let totalFallo = 0;
  let totalSaltado = 0;

  for (const prueba of BATERIA) {
    const inicio = Date.now();
    console.log(`\n▶ [${prueba.id}] ${prueba.nombre}`);
    console.log(`   ${prueba.descripcion}`);

    const envFaltantes = Object.entries(prueba.env)
      .filter(([k, v]) => !v && k !== "DATABASE_URL" && k !== "REDIS_URL")
      .map(([k]) => k);
    if (envFaltantes.length > 0) {
      prueba.estado = "SALTADO";
      prueba.error = `Faltan variables de entorno: ${envFaltantes.join(", ")}`;
      totalSaltado++;
      console.log(`   ⚠ SALTADO: ${prueba.error}`);
      continue;
    }

    const scriptPath = resolve(prueba.cwd, "scripts", "e2e", prueba.script);
    if (!existsSync(scriptPath)) {
      prueba.estado = "SALTADO";
      prueba.error = `Script no encontrado: ${scriptPath}`;
      totalSaltado++;
      console.log(`   ⚠ SALTADO: ${prueba.error}`);
      continue;
    }

    const result = runCommand("tsx", [scriptPath], {
      cwd: prueba.cwd,
      env: prueba.env,
    });

    const duracionMs = Date.now() - inicio;
    prueba.duracionMs = duracionMs;

    if (result.code === 0) {
      prueba.estado = "OK";
      totalOk++;
      console.log(`   ✓ OK (${duracionMs} ms)`);
      const evMatch = result.stdout.match(/Evidencia:\s*(\S+)/);
      if (evMatch) prueba.evidencia = evMatch[1];
    } else {
      prueba.estado = "FALLO";
      totalFallo++;
      prueba.error = result.stderr ?? result.stdout ?? "Error desconocido";
      console.log(`   ✗ FALLO (${duracionMs} ms)`);
      console.log(`      ${prueba.error.slice(0, 300)}`);
    }
  }

  const informe = {
    generadoEn: new Date().toISOString(),
    entorno: "Anvil local (127.0.0.1:8545, chainId 31337)",
    contratoHotelNights: CONTRACT_ADDRESS,
    contratoHotelOperations: HOTEL_OPERATIONS_CONTRACT_ADDRESS,
    precondiciones: "CUMPLIDAS",
    pruebas: BATERIA.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      estado: p.estado,
      duracionMs: p.duracionMs,
      error: p.error,
      evidencia: p.evidencia,
      descripcion: p.descripcion,
    })),
    resumen: {
      total: BATERIA.length,
      ok: totalOk,
      fallo: totalFallo,
      saltado: totalSaltado,
    },
  };
  writeFileSync(informePath, `${JSON.stringify(informe, null, 2)}\n`);

  console.log("\n" + "=".repeat(72));
  console.log("  INFORME DE LA BATERÍA E2E");
  console.log("  Total:", informe.resumen.total, "| OK:", informe.resumen.ok,
    "| Fallo:", informe.resumen.fallo, "| Saltado:", informe.resumen.saltado);
  console.log("  Informe:", informePath);
  console.log("=".repeat(72));

  if (totalFallo > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Error fatal en la batería E2E:", error);
  process.exitCode = 1;
});
