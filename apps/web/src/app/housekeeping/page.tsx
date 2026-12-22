import { HousekeepingBoard } from "@/components/housekeeping/HousekeepingBoard";

export const dynamic = "force-dynamic";

/**
 * Tablero del servicio de habitaciones (F3 · D-30, D-48, D-50, D-62).
 *
 * Ruta independiente `/housekeeping` con rol `HOUSEKEEPING` sin wallet. El componente cliente exige
 * la sesion antes de leer ningun dato y se actualiza en tiempo real por SSE.
 *
 * Usa la plantilla pública unificada (`PublicShell`): la etiqueta de versión (versión + fecha) va
 * ahora en el pie fijo, junto con el resto de suites.
 */
export default async function HousekeepingPage() {
  return (
    <>
      <HousekeepingBoard />
    </>
  );
}
