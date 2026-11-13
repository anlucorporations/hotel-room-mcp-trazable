import { ImageResponse } from "next/og";

/**
 * Imagen social (Open Graph / Twitter) de la suite pública (propuesta de imagen visual · Fase D).
 *
 * Se genera **en código** con los tokens de marca (`ocean`, `sand`, `champagne`, `terracotta`), no
 * como un PNG suelto: así no puede quedar desincronizada de la paleta —el guardián
 * `brand-pieces.test.ts` mide los mismos HEX— y se regenera sola al cambiar el sistema visual.
 *
 * Next la sirve en `/opengraph-image` y la anuncia en el `<head>` de todas las rutas.
 */

export const runtime = "edge";
export const alt = "Hotel Marina del Sol — 50 habitaciones en Alicante, noches en propiedad";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Tokens del sistema visual «Atelier» (mismos valores que `packages/config/tailwind/preset.cjs`). */
const NAVY = "#000C1E";
const NAVY_SOFT = "#1A2436";
const MIST = "#F7F9FB";
const PEARL = "#E9C176";
const GOLD = "#A78541";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: `linear-gradient(160deg, ${NAVY} 0%, ${NAVY_SOFT} 100%)`,
          padding: "72px 80px",
          color: MIST,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 56, height: 4, background: PEARL }} />
          <span
            style={{
              fontSize: 26,
              letterSpacing: 6,
              textTransform: "uppercase",
              color: PEARL,
            }}
          >
            Hotel Marina del Sol
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <span style={{ fontSize: 84, lineHeight: 1.05, color: MIST }}>
            Tus noches en el Mediterráneo,
          </span>
          <span style={{ fontSize: 84, lineHeight: 1.05, color: PEARL }}>
            en propiedad y trazables.
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 30, color: MIST, opacity: 0.9 }}>
            50 habitaciones · Alicante · reserva desde la web
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 96, height: 6, background: GOLD }} />
            <span style={{ fontSize: 28, color: MIST }}>marinadelsol.es</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
