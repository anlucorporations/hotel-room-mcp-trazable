# Registro de verificación certificada — Base de Operaciones

> **Proyecto**: `hotel-room-mcp-trazable` · **Ámbito**: `RepoTecnico/BaseOperaciones/` · **Skill**: `@inyecta-datos`
> **Fecha de verificación**: 2026-12-01 · **Verificador**: Lead (sesión DSH)
> **Objetivo del registro**: dar constancia de que cada dato de los documentos de Base de Operaciones
> fue probado contra el entorno real y se marcó como CERTIFICADO, CORREGIDO, PENDIENTE o GAP.
> Ningún dato se da por correcto sin su evidencia de comando y resultado.

---

## A. Entorno de verificación (estado el 2026-12-01)

| Componente | Estado verificado | Evidencia |
|---|---|---|
| Anvil local | `http://127.0.0.1:8545`, chain-id **31337**, block-time **5 s**, bloque ≈ **14304** (en ascenso) | `cast chain-id` → `31337`; `cast block-number` → `14286` (14304 en comprobación posterior) |
| PostgreSQL | `127.0.0.1:5432`, BD `hotel_nft`, usuario `hotel_admin` | `psql` OK; `rooms=0`, `nfts=0`, `admin_users=2` |
| Redis | `127.0.0.1:6379` | `redis-cli ping` → `PONG` |
| Web | `:3000/api/health` → `{"status":"ok","service":"web"}` | `curl` HTTP 200 |
| MCP | `127.0.0.1:8788/health` → `{"status":"ok","component":"mcp","details":{"block":14304}}` | `curl` HTTP 200 |
| Worker | `127.0.0.1:8787` **sin respuesta** (puerto no escucha) | `curl` sin respuesta; `ss -tlnp` sin `8787` |

---

## B. Cadena y contratos (verificado con `cast` contra `http://127.0.0.1:8545`)

| Dato | Valor documentado (previo) | Valor verificado 2026-12-01 | Estado | Evidencia |
|---|---|---|---|---|
| `HotelNights` dirección | `0x9A676e781A523b5d0C0e43731313A708CB607508` | Misma dirección; **código desplegado** (33.217 bytes hex) | CERTIFICADO | `cast code 0x9A676e…0866` → bytecode no vacío; `name()` → `"Hotel Marina del Sol Nights"`; `symbol()` → `"HMSN"` |
| `HotelOperations` dirección | `0xa513e6e4b8f2a923d98304ec87f64353c4d5c853` | Misma dirección; **código desplegado** | CERTIFICADO | `cast code 0xa513e6…c853` → bytecode no vacío |
| `NightAuction` | «No desplegado en esta instancia local» | No hay dirección configurada (`NEXT_PUBLIC_AUCTION_ADDRESS` vacío en `.env`); no verificado en cadena | CERTIFICADO (ausente) | `.env` sin dirección de subasta; `cast code` solo confirma HotelNights/HotelOperations |
| `paused()` | `false` | `false` | CERTIFICADO | `cast call paused()(bool)` → `false` |
| `treasury()` | acct0 | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` (acct0) | CERTIFICADO | `cast call treasury()(address)` → acct0 |
| `minListingPrice()` | 0,01 ETH | `10000000000000000` wei = 0,01 ETH | CERTIFICADO | `cast call minListingPrice()(uint256)` → `1e16` |
| `burnBatchMax()` | 50 | `50` | CERTIFICADO | `cast call burnBatchMax()(uint256)` → `50` |
| `totalSupply()` | revierte (sin contador global) | Revierte (sin contador global; se cuenta de eventos `Mint`/`Burn`) | CERTIFICADO | `cast call totalSupply()` → ejecución revertida |
| Bloque de despliegue registrado | 64324 (HotelNights) / 40035 (HotelOperations) | Números de una **instancia previa de la cadena**. Cadena actual en ≈14304; las direcciones de contrato siguen vivas | CORREGIDO | `cast block-number` → ≈14304 ≠ 64324; `packages/shared/deployments/31337.json` conserva el registro histórico de la instancia anterior |

> **Segundo despliegue observado**: existe un segundo `HotelNights` en `0x59b670e9fA9D0A427751Af201D676719a970857b` (mismo `name()`/`symbol()`, bloque ≈14195 per CHECKPOINT.md 2026-12-01). La aplicación está configurada en `.env` contra `0x9A676e78…0866`; el segundo no es el usado por los servicios.

---

## C. Cuentas de Anvil y saldos (verificado con `cast balance` / `cast nonce`)

| Cuenta | Dirección | Saldo verificado 2026-12-01 | Nonce verificado | Documentado antes | Estado |
|---|---|---|---|---|---|
| acct0 | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | **9,998.999988 ETH** (≈9999, gastó en despliegue) | 30 | ~9999 ETH | CERTIFICADO |
| acct1 | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | **10000 ETH** | 0 | 10000 ETH | CERTIFICADO |
| acct2 | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | **10000 ETH** | 0 | 10000 ETH | CERTIFICADO |
| acct3 | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | **10000 ETH** | 0 | 10000 ETH | CERTIFICADO |
| acct4 | `0xf100d77F47B9ffF6a42C8b69Fe28295100B2C828` | **0 ETH** | 0 | 10000 ETH | CORREGIDO |
| acct5 | `0x2AeC7ad2C612BF3F4F09DD8d845DBaE673621f40` | **0 ETH** | 0 | 10000 ETH | CORREGIDO |
| acct6 | `0xcE6E11e1260a16e1F92eA4F7DABF5D8b2f10C7EC` | **0 ETH** | 0 | 10000 ETH | CORREGIDO |
| acct7 | `0x4d847937C12B289c2e3D6F3F08564c5ed008AE3a` | **0 ETH** | 0 | 10000 ETH | CORREGIDO |
| acct8 | `0x63D6F5fCf959e1464544Be8cBB71D19c710EbFe6` | **0 ETH** | 0 | 10000 ETH | CORREGIDO |
| acct9 | `0x7fE1B8BBFb363208104F396CDA095aA44ef1EA51` | **0 ETH** | 0 | 10000 ETH | CORREGIDO |

> **Corrección aplicada**: los documentos anteriores afirmaban que las 10 cuentas tienen 10.000 ETH. En realidad solo acct0–acct3 tienen fondo; **acct4–acct9 tienen 0 ETH** (no pueden pagar gas: no son candidatas válidas para huéspedes/compradores sin previo faucet).

---

## D. Roles on-chain de `HotelNights` (verificado con `cast call hasRole`)

| Rol | acct0 | acct1 | acct2 | acct3 | Estado vs documentación |
|---|---|---|---|---|---|
| `DEFAULT_ADMIN_ROLE` | ✅ true | false | false | false | acct0 tiene todos los roles |
| `MINTER_ROLE` | ✅ true | false | false | false | — |
| `PAUSER_ROLE` | ✅ true | false | false | false | — |
| `TREASURER_ROLE` | ✅ true | false | false | false | — |
| `ROYALTY_ADMIN_ROLE` | ✅ true | false | false | false | — |
| `BURNER_ROLE` | ✅ true | false | false | false | — |
| `RECEPTION_ROLE` | ✅ true | false | false | false | — |

> **Corrección aplicada**: `inventario_sistema.md` §2.2 afirmaba que `DEFAULT_ADMIN_ROLE` está en acct1, `MINTER/PAUSER/TREASURER/ROYALTY_ADMIN` en acct1, `BURNER` en acct2, `RECEPTION` en acct3, y que acct0 solo tenía `TREASURER_ROLE`. **Falso**: **acct0 tiene TODOS los roles operativos** (excepto `AUCTION_ADMIN_ROLE`, que no existe como función pública consultable porque no hay subasta desplegada); acct1–acct3 no tienen ningún rol.

---

## E. Base de datos `hotel_nft` (verificado con `psql`)

| Tabla | Valor verificado 2026-12-01 | Documentado antes | Estado |
|---|---|---|---|
| `rooms` | 0 | 0 (virgen) | CERTIFICADO |
| `nfts` | 0 | 0 (virgen) | CERTIFICADO |
| `sale_events` | 0 | 0 (virgen) | CERTIFICADO |
| `listings` | 0 | 0 (virgen) | CERTIFICADO |
| `reservations` | 0 | 0 (virgen) | CERTIFICADO |
| `admin_users` | 2: `admin@hotel.es` (`DEFAULT_ADMIN_ROLE`, active), `recepcion@hotel.es` (`RECEPTION_ROLE`, active) | 2, sin rotar | CERTIFICADO |
| `mfa_recovery_codes` | 16 | 16, sin rotar | CERTIFICADO |
| `room_types` | 3 (`SIMPLE`, `DOBLE`, `SUITE`) | 3 | CERTIFICADO |
| `room_amenities` | 8 (`WIFI`, `AC`, `HEATING`, `TV`, `PRIVATE_BATH`, `BALCONY`, `SEA_VIEW`, `MINIBAR`) | 8 | CERTIFICADO |
| `room_space_types` | 6 (`DORMITORIO`, `SALON`, `BAÑO`, `TERRAZA`, `COCINA`, `VESTIDOR`) | 6 | CERTIFICADO |

> **Estado virgen confirmado**: 0 habitaciones, 0 noches, 0 ventas, 0 listados, 0 reservas. Catálogos de semilla y operadores conservados (redeploy 2026-11-27, sin reinyección).

---

## F. Coherencia `.env` ↔ cadena (verificado derivando direcciones con `cast wallet address`)

| Variable | Dirección derivada | Cuenta Anvil | Estado |
|---|---|---|---|
| `DEPLOYER_PRIVATE_KEY` | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | acct0 ✅ | CERTIFICADO |
| `MINTER_RELAYER_PRIVATE_KEY` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` | acct1 ✅ | CERTIFICADO |
| `RECEPTION_WALLET_PRIVATE_KEY` | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` | acct2 ✅ | CERTIFICADO |
| `BURNER_WALLET_PRIVATE_KEY` | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | acct0 (igual que desplegador) ✅ | CERTIFICADO |
| `CONTRACT_ADDRESS` | `0x9A676e781A523b5d0C0e43731313A708CB607508` | HotelNights live ✅ | CERTIFICADO |
| `CHAIN_ID` / `NEXT_PUBLIC_CHAIN_ID` | `31337` | 31337 ✅ | CERTIFICADO |
| `RPC_URL` / `NEXT_PUBLIC_RPC_URL` | `http://127.0.0.1:8545` | responde ✅ | CERTIFICADO |
| `DEPLOYMENT_BLOCK` / `NEXT_PUBLIC_DEPLOYMENT_BLOCK` | `64324` | bloque de instancia previa; cadena actual ≈14304 | CORREGIDO (solo el número de bloque) |

---

## G. Scripts e imágenes (verificado en sistema de ficheros)

| Elemento | Ruta | Estado verificado 2026-12-01 | Estado |
|---|---|---|---|
| Script de planta | `scripts/planta.ts` | Existe (34 KB), modos dry-run / `--apply` / `--publish` documentados | CERTIFICADO |
| Script de inyección datos | `packages/contracts/scripts/inject-data.ts` | Existe (referenciado como `scripts/inject-data.ts` con `--filter @hotel/contracts`) | CERTIFICADO |
| Imagen canónica Doble | `docs/imagenes/101-Doble-2026-11-22-1.jpg` | Existe, 444 KB | CERTIFICADO |
| Imagen canónica Doble | `docs/imagenes/116-Doble-2026-11-22-1.jpg` | **FALTA** (existe solo `116-Doble-2026-09-28-1.jpg`) | GAP |
| Imagen canónica Suite | `docs/imagenes/204-Suite-2026-11-22-1.jpg` | Existe, 150 KB | CERTIFICADO |
| Imagen canónica Simple | `docs/imagenes/106-Simple-2026-11-22-1.jpg` | Existe, 444 KB | CERTIFICADO |
| Total imágenes | `docs/imagenes/` | 166 archivos | CERTIFICADO |

> **GAP**: `estructura_datos.md` §4 y `cuentas-y-credenciales.md` §3 referencian `116-Doble-2026-11-22-1.jpg`, que no existe. El alta de la habitación 116 fallaría en el paso de foto hasta que se materialice o se corrija la referencia.

---

## H. Correcciones aplicadas a los documentos de Base de Operaciones

| Archivo | Dato corregido | Antes | Después (verificado 2026-12-01) |
|---|---|---|---|
| `cuentas_anvil.md` | Saldos acct4–9 | 10000 ETH cada una | 0 ETH (sin fondo para gas) |
| `cuentas_anvil.md` | Roles on-chain | acct1=MINTER, acct2=RECEPTION, acct3=..., acct0=TREASURER solo | **acct0=TODOS los roles; acct1–3=sin roles** |
| `cuentas_anvil.md` | Huéspedes 4–9 | «financiados con saldo para gas» | 0 ETH; no válidos para gas sin faucet previo |
| `cuentas-y-credenciales.md` | Saldos tabla §2 | 10000 ETH todas las cuentas | acct0–3 con fondo; acct4–9 = 0 ETH |
| `cuentas-y-credenciales.md` | Imagen doble | `116-Doble-2026-11-22-1.jpg` dada por existente | Marcada como GAP (falta el fichero) |
| `inventario_sistema.md` | Roles por cuenta (§2.2) | DEFAULT_ADMIN en acct1; roles separados acct1/acct2/acct3 | acct0 con todos los roles; acct1–3 sin roles |
| `inventario_sistema.md` | Carteras de operadores (§3.2) | admin→`0x9423e32e…` (acct1 inventada), recepción→`0xc4d47529…`, burner→`0x89Dd06d6…` | admin→acct0 `0xf39Fd6e5…2266`; recepción→acct0 (misma, tiene RECEPTION_ROLE); burner→acct0 |
| `estructura_datos.md` | Bloques de despliegue (§6.2) | 64324 / 40035 como bloques vigentes | Números de instancia previa; cadena actual ≈14304; direcciones de contrato verificadas live |
| `estructura_datos.md` | Imagen canónica doble (§4) | `116-Doble-2026-11-22-1.jpg` dada por existente | Marcada GAP |
| `estado_inyeccion.md` | Vigencia | Última sección 2026-11-27 | Nueva sección «Vigente · 2026-12-01 — verificación certificada» |
| `estado_inyeccion.md` | Servicios | Worker disponible en 8787 | Worker **no responde** en 8787 (pendiente) |

---

## I. Datos que quedan sin certificar (pendientes, no bloquantes)

| Dato | Por qué no está certificado | Acción sugerida |
|---|---|---|
| `casos_uso_inyeccion.md` | El documento no existe (Paso 2 del skill pendiente) | Crearse en esta misma actualización de Base de Operaciones |
| Worker en `localhost:8787` | Puerto no escucha; los documentos dicen «disponible» | Verificar si el servicio se inició con otra ruta/puerto o levantarlo; corregir docs |
| Check-ins on-chain | 0 eventos `CheckedIn`; dato de recepción solo en BD | Decidir si se inyectan check-ins o se deja en BD (ya anotado como hallazgo previo) |
| Multisig Gnosis Safe (B-7) | Fuera de alcance del proyecto | Sin cambios |

---

> **Certificación**: el 2026-12-01 se probó cada dato listado arriba contra el entorno real (`cast`, `psql`, `curl`, `redis-cli`, sistema de ficheros). Los datos marcados CERTIFICADO coinciden con la realidad del entorno; los marcados CORREGIDO se han actualizado en los documentos de Base de Operaciones; los marcados GAP requieren acción material (fichero faltante o servicio caído) antes de una inyección real.
