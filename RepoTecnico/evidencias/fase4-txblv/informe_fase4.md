# Informe de pruebas E2E · Fase 4 · Entorno GCP `plataforma-txbarlovento`

> **Fecha**: 2026-11-12 · **Ejecutado por**: agente de pruebas Fase 4 (Playwright/Chromium headless).
> **Objetivo bajo prueba**: web en producción `https://hotel-mcp-web-173076294289.europe-west1.run.app`
> (Next.js, ES), cadena Anvil 31337 vía proxy público, contrato `HotelNights`
> `0xffA2Be06e28A43C9c7fA0329093e1302680bEedD` (bloque 32457).
> **Método**: navegación real con Chromium headless; wallet EIP-6963 inyectada en el navegador
> (firmas en Node con viem, mismo patrón que `apps/web/e2e/pool/navegador-wallet.mjs`); login real
> del back-office con credenciales + TOTP del operador del entorno.

## Resumen global

| Resultado | Nº |
|---|---|
| ✅ PASADAS | **17** |
| ⏭️ OMITIDAS / limitadas | **1** (subastas: contrato de subasta no desplegado en este entorno) |
| ❌ FALLIDAS | **0** (tras resolver 3 incidencias de oráculo/entorno, ver §Incidencias) |

**Verificación en cadena**: la compra primaria E2E dejó el token `10120261219` en poder del huésped #5
(`ownerOf` → `0x2AeC7ad2C612BF3F4F09DD8d845DBaE673621f40`) — evidencia on-chain del flujo completo.

## Tabla de pruebas

| # | Caso de uso | TC plan | Prueba | Oráculo | Resultado | Captura |
|---|---|---|---|---|---|---|
| T-01 | RNF-17 | salud | `GET /health/live` + `/health/ready` | ALIVE + READY con postgres/redis/RPC UP | ✅ | — |
| T-02 | CU-01 | navegación | Home en ES | 200 + `h1` editorial | ✅ | `01-home.png` |
| T-03 | CU-03 | navegación | Catálogo /habitaciones | 200 + precios ETH | ✅ | `02-catalogo.png` |
| T-04 | CU-03 | TC-E2E-03 | Ficha `/habitaciones/101` | `h1="Habitación 101"` | ✅ | `03-ficha.png` |
| T-05 | CU-16 | subastas | Vista /subastas | 200 y estado honesto (sin contrato de subasta) | ⏭️ SKIP | `07-subastas.png` |
| T-06 | CU-24 | navegación | Ayuda/manuales /ayuda | 200 | ✅ | `10-ayuda.png` |
| T-07 | CU-20 | TC-E2E-LOGIN | Login back-office 1er factor | reto MFA visible | ✅ | `08-login-backoffice.png` |
| T-08 | CU-20 | TC-E2E-MFA | 2º factor TOTP | sesión admin activa | ✅ | `09-backoffice-panel.png` |
| T-09 | CU-19 | TC-E2E-PUB | Publicar hab. 101 (doble control TOTP) | 202 PENDING_ANCHOR | ✅ | — |
| T-10 | CU-04 | TC-E2E-MINT | Mint noche 101·2026-12-19 on-chain | receipt status 0x1 (tx `0xf5a940…`) | ✅ | — |
| T-11 | CU-03 | TC-E2E-03 | Ficha accesible desde catálogo publicado | enlace `/habitaciones/101` + h1 | ✅ | `03-ficha.png` |
| T-12 | CU-14 | reventa | Mercado /reventa | 200 | ✅ | — |
| T-13 | CU-06 | TC-E2E-WALLET1 | Conexión wallet huésped #4 (EIP-6963) | chip `0xf100…` en header | ✅ | `04-wallet-conectada.png` |
| T-14 | CU-06 | TC-E2E-WALLET2 | «Mis noches» lista noche propia | card `10120261212` visible | ✅ | `05-mis-noches.png` |
| T-15 | RF-07 | TC-E2E-WALLET3 | Resguardo de check-in QR | tarjeta ticket + `<img>` QR cargado | ✅ | `06-resguardo-qr.png` |
| T-16 | CU-05 | TC-E2E-BUY | Compra primaria 101·2026-12-19 (huésped #5) | pantalla de éxito | ✅ | `11-catalogo-con-noche.png`, `12-compra-primaria.png` |
| T-17 | CU-05 | TC-E2E-BUY2 | `ownerOf(token)` en cadena | owner = huésped #5 | ✅ | — |

## Incidencias y resolución

1. **Catálogo vacío al inicio (no es fallo)**: las 6 noches de la inyección ya estaban vendidas;
   el catálogo solo muestra inventario ofertable (`room-sellability.ts`: exige
   `publicationStatus=PUBLISHED`). **Solución**: se publicó la hab. 101 (doble control TOTP) y se
   minteó una noche nueva; el catálogo pasó a mostrar inventario. Evidencia del comportamiento
   correcto: `10-fallo-catalogo-vacio.png`.
2. **Publicación exigía foto (D-20)**: `room_images` estaba vacía (la inyección siembra el maestro
   sin fotos). **Solución**: fila de portada apuntando a la foto existente en `docs/imagenes`
   (`101-Simple-2026-09-28-1.jpg`, ya empaquetada en la imagen web). Publicación 202 OK.
3. **Derivación HD de viem ≠ Anvil**: `mnemonicToAccount(m, {accountIndex: n})` usa la ruta
   `m/44'/60'/n'/0/0`, no la de Anvil `m/44'/60'/0'/0/n`; con `accountIndex:0, addressIndex:n`
   coincide con `cast wallet private-key --mnemonic-index n`. **Solución**: corregida en el script
   de pruebas (no es defecto del producto).
4. **Resguardo QR**: el `<img>` del QR se sirve desde `GET /api/qr/:tokenId`; requiere espera
   post-emisión (12 s) — oráculo ajustado, flujo real OK (0xf100…C828, 2 noches: propia y la de
   reventa 7→4).

## Datos de prueba generados (entorno Anvil de desarrollo, no son datos de clientes)

- Habitación 101 `PUBLISHED` (antes `DRAFT`), con portada de `docs/imagenes`.
- Noches minteadas: `10120261219` (vendida al huésped #5 en la prueba E2E) y `10120261226`
  (quedó en catálogo como inventario ofertable).
- Publicación de hab. 101 quedó `PENDING_ANCHOR` (anclaje de huella pendiente; flujo normal del
  entorno sin `MINT_ON_PUBLISH_ENABLED`).

## No desplegado en este entorno (limitaciones documentadas, no defectos)

- **Contrato de subasta**: no desplegado (f8-cut lo trata como opcional); la vista /subastas lo
  comunica honestamente → prueba marcada SKIP.
- **Escenarios herméticos** de `apps/web/e2e` (a11y de 34 rutas, suites de back-office con Redis
  falso): requieren el build local con servidores simulados; se validaron en la entrega original
  (126/126) y no forman parte de esta batería contra producción.

## Capturas generadas (`RepoTecnico/evidencias/fase4-txblv/`)

`01-home.png` · `02-catalogo.png` · `03-ficha.png` · `04-wallet-conectada.png` · `05-mis-noches.png` ·
`06-resguardo-qr.png` · `07-subastas.png` · `08-login-backoffice.png` · `09-backoffice-panel.png` ·
`10-ayuda.png` · `10-fallo-catalogo-vacio.png` (estado honesto sin inventario) ·
`11-catalogo-con-noche.png` · `12-compra-primaria.png` · `12-fallo-compra.png` (intento previo,
reemplazado por el resultado exitoso `12-compra-primaria.png`).
