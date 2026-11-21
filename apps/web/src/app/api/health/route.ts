import { NextResponse } from "next/server";
import { APP_VERSION, BUILD_DATE } from "@/config/version";

/** Liveness de la web/api-route (RNF-17). No expone datos sensibles. */
export const dynamic = "force-dynamic";

/**
 * Liveness + **identidad del artefacto desplegado** (2026-11-20).
 *
 * `version` es la etiqueta de release que fijó el despliegue (`APP_VERSION` en runtime, que el
 * script de despliegue toma del tag de la imagen) y `builtAt` es la fecha embebida en el build
 * (`NEXT_PUBLIC_BUILD_DATE`). Con ambos se puede verificar por HTTP qué build está sirviendo la
 * web sin entrar en Artifact Registry — es el mismo dato que muestra la navbar.
 */
export function GET(): NextResponse {
  return NextResponse.json({
    status: "ok",
    service: "web",
    version: process.env.APP_VERSION ?? APP_VERSION,
    builtAt: BUILD_DATE,
  });
}
