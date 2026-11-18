# 02 · Variables de entorno: qué ajustar y qué pasa si falta

> Versión literal del manual técnico
> [`RepoTecnico/Manuales/02-instalacion/01-variables-de-entorno.md`](../../../RepoTecnico/Manuales/02-instalacion/01-variables-de-entorno.md).
> **Idea central**: cada programa comprueba su configuración al arrancar. Si falta una variable
> **obligatoria**, **no arranca**. No hay valores por defecto para secretos, a propósito.

## Empezar en 5 minutos

1. Copia la plantilla: `Copy-Item .env.example .env`.
2. Rellena las variables marcadas **obligatorias** de la tabla del paso siguiente.
3. Genera los secretos con: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
4. Arranca el worker: si algo falta, te lo dirá con un mensaje claro en lugar de arrancar a medias.

## Generación de secretos

| Secreto | Formato exigido |
|---|---|
| `JWT_SECRET`, `SESSION_SECRET`, `TICKET_SIGNING_SECRET`, `MCP_SHARED_SECRET` | Texto aleatorio de 32 caracteres o más (el hex de 32 bytes da 64) |
| `AES_SECRET_KEY`, `CHECKIN_SECRET_KEY` | Hexadecimal de **32 bytes = 64 caracteres**. Si es más corto, el descifrado **rompe** (no es error de arranque) |

Las claves de Anvil que vienen en la plantilla son **públicas de prueba**: prohibidas en cualquier
red real.

## Cadena y contrato

| Variable | ¿Obligatoria? | Ejemplo | Si falta |
|---|---|---|---|
| `CHAIN_ID` | **Sí** | `31337` | El arranque se rechaza si no es la red canónica (Anvil local y global; la Besu `81234` quedó retirada) |
| `RPC_URL` | **Sí** | `http://127.0.0.1:8545` (dev) · `https://hotel-anvil-proxy-173076294289.europe-west1.run.app` (despliegue) | Worker, MCP y web no pueden leer la cadena |
| `CONTRACT_ADDRESS` | **Sí** | dirección del registro `31337.json` | Nadie sabe qué contrato consultar |
| `RPC_FALLBACK_URL` | Retirada | — | No hay segundo servidor de respaldo, por decisión de diseño |

## Despliegue y wallets (cuentas que firman)

> ⚠️ **Cuidado con las cuentas de ejemplo, según la cadena que uses.** Las cuentas "0, 1, 2, 3"
> citadas en los manuales y en la plantilla `.env.example` (mnemonic clásico de Anvil, `test…junk`)
> valen **solo para un Anvil LOCAL de desarrollo**. En la cadena **GLOBAL** del entorno real (mismo
> identificador 31337) esas cuentas están **a 0 ETH y sin papeles** (comprobado con `cast` el
> 2026-11-18). Los papeles y el dinero viven en las cuentas de **la plataforma**: acct0
> `0xb4eCE9a9…200DF` = tesorero/dueño y desplegador · acct1 `0x9423…5cEF` = admin + mintear +
> pausar · acct2 `0x89Dd…4eBe` = quemar · acct3 `0xc4d4…dFB41` = recepción. La lista completa y
> sus claves están **fuera del repositorio** (`~/.config/hotel-mcp/anvil-accounts.txt`); nunca se
> copian a los manuales. Las pruebas E2E M4–M7 sí usan las cuentas clásicas porque corren contra
> un **Anvil local**.

| Variable | Para qué | Si falta |
|---|---|---|
| `DEPLOYER_PRIVATE_KEY` | Publicar el contrato | El despliegue no arranca |
| `MINTER_RELAYER_PRIVATE_KEY` | Mintear noches desde el back-office | El minteo no se puede firmar |
| `BURNER_WALLET_PRIVATE_KEY` | Quema programada diaria | La quema queda desactivada (el `/health` lo publica) |
| `RELAYER_WALLET_PRIVATE_KEY` | Botón «Quemar» del panel | El botón responde 503 |
| `RECEPTION_WALLET_PRIVATE_KEY` | Check-in de recepción | El check-in responde 503 «anclaje no configurado» |
| `DEPLOY_FAUCET` | `true` **solo en local** para desplegar el grifo on-chain | El grifo no se despliega |
| `FAUCET_*` (importe, cooldown, umbral, relleno) | Ajustes del grifo | Se usan los valores del contrato |

> El grifo de pruebas es un **contrato de la cadena** (ADR-13). **No existe ninguna web de grifo
> externa**: la antigua de Codecrypto se eliminó. También se puede dar ETH con `cast send` desde
> una clave del pool o con `anvil_setBalance` (administración).

## Base de datos y Redis

| Variable | ¿Obligatoria? | Ejemplo | Si falta |
|---|---|---|---|
| `DATABASE_URL` | **Sí** | `postgresql://hotel_admin:<clave>@127.0.0.1:5432/hotel_nft_dev` | El arranque se aborta con mensaje claro |
| `DATABASE_POOL_MAX` | No | `20` | Con mucho tráfico simultáneo el grupo de conexiones se agota (deuda medida) |
| `REDIS_URL` | **Sí** | `redis://127.0.0.1:6379/0` | Cola de correo y sesiones anuladas no pueden funcionar |

## Seguridad y acceso de operadores

El acceso único es: **contraseña + código TOTP + token de sesión de 15 minutos**, con lista de
sesiones anuladas en Redis. Protege todas las rutas de back-office y recepción.

| Variable | ¿Obligatoria? | Si falta |
|---|---|---|
| `JWT_SECRET` | **Sí** | No se pueden firmar los tokens |
| `AES_SECRET_KEY` | **Sí** | No se puede cifrar la semilla TOTP: **nadie entra** |
| `CHECKIN_SECRET_KEY` | **Sí** | Falla el cifrado del secreto de check-in |
| `TICKET_SIGNING_SECRET` | **Sí** | No se pueden emitir resguardos |
| `SESSION_SECRET` | **Sí** | No se firma la cookie de sesión |

## Web (variables que el navegador necesita)

| Variable | Ejemplo | Si falta |
|---|---|---|
| `NEXT_PUBLIC_CHAIN_ID` | `31337` | La cartera puede apuntar a otra red |
| `NEXT_PUBLIC_RPC_URL` | el proxy público del Anvil | El navegador no lee la cadena |
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | la misma que `CONTRACT_ADDRESS` | Se firmaría contra una dirección equivocada |
| `NEXT_PUBLIC_DEPLOYMENT_BLOCK` | `112677` (registro vigente `31337.json`) | La lectura de eventos empezaría en un bloque equivocado |
| `NEXT_PUBLIC_FAUCET_ADDRESS` | `0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476` | El botón del grifo **se oculta** (comportamiento honesto) |
| `NEXT_PUBLIC_NETWORK` | vacío | Etiqueta de red en la interfaz (la opción antigua `besu` ya no existe en el código) |

## Servicios propios y correo

| Variable | ¿Obligatoria? | Nota |
|---|---|---|
| `WORKER_BASE_URL` | Sí para la web | Sin ella, la web no ve las cifras del worker |
| `MCP_ALLOWED_HOSTS` / `MCP_ALLOWED_ORIGINS` | Sí fuera de desarrollo | Controlan quién puede hablar con el MCP |
| `MONITOR_TARGETS` | Sí para el monitor | Lista `nombre=url` separada por comas |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` | **Sí** | Worker y monitor no arrancan sin ellas |
| `SMTP_PASS` | No | Si está vacía, el sistema arranca con el correo **degradado** y los avisos quedan en cola |
| `SMTP_FROM`, `ADMIN_EMAIL`, `ALERT_EMAIL` | Sí | Sin destinatarios, los avisos no salen |

## Asistente de IA (proveedor vigente: `opencode`)

El asistente conversacional de la web se conecta a un **gateway de IA** propio de la plataforma.

| Variable | Valor vigente | Si falta |
|---|---|---|
| `ASSISTANT_PROVIDER` | **`opencode`** (proveedor vigente del despliegue; fijado así desde la release `v4-txblv-8`) | La web responde 503 y ofrece navegación manual |
| `LLM_GATEWAY_URL` | `http://10.140.0.3:4090` (red interna; en local/dev, la IP de Tailscale `http://100.125.94.21:4090`) | El asistente responde 503 |
| `LLM_GATEWAY_API_KEY` | secreto `opcode-gateway-api-key` (solo en el gestor de secretos) | El asistente responde 503 |
| `LLM_MODEL_PROVIDER` / `LLM_MODEL_ID` | `opencode-go` / `claude-haiku-5-5` | Valores por defecto |
| `OPENCODE_TIMEOUT_MS` | `60000` | Tiempo máximo de cada llamada |
| `ASSISTANT_MAX_INPUT_TOKENS` / `ASSISTANT_MAX_TURNS` | `6000` / `12` | Valores por defecto |
| `ASSISTANT_MONTHLY_BUDGET_USD` / `ASSISTANT_BUDGET_MODE` | `5` / `hard` | Al agotar el presupuesto, el asistente responde 503 |

> `vertex` (Gemini) sigue existiendo en el código como **alternativa conmutable**, pero **no es el
> proveedor vigente** del despliegue. Con él se usarían las variables `VERTEX_*`.

## Automatismos (quema y avisos)

| Variable | Qué controla |
|---|---|
| `BURN_HOUR_LOCAL` / `BURN_TIMEZONE` | Hora y zona de la quema diaria (por defecto 12:00, Europe/Madrid) |
| `BURN_INTERVAL_MS` | Solo para demos: fuerza el ciclo cada N milisegundos |
| `BURNER_MIN_BALANCE_NATIVE` | Umbral de aviso si la wallet de quema se queda sin gas |
| `ENABLE_BURN_SCHEDULER` / `ENABLE_RELAYER_BURN` | Solo en despliegue: activan quema programada y manual (exigen sus secretos) |
| `REORG_CONFIRMATIONS` | Confirmaciones antes de consolidar (`1` en Anvil) |
| `SILENCE_THRESHOLD_MS` | Umbral de la alerta «cadena muda» (10 min) |
| `CHAIN_RPC_URL`, `GAS_WALLETS`, `MIN_GAS_NATIVE`, `STALL_CYCLES` | Vigilancia de la cadena y de los saldos de gas |

## Trucos que ahorran una tarde

- Una variable **dejada vacía** (`VAR=`) equivale a **no definirla**. Un valor **mal escrito** sí
  se rechaza en el arranque.
- `SMTP_FROM` acepta el formato `Nombre <correo@dominio>`.
- El **mismo** valor debe ir en `CONTRACT_ADDRESS` y en `NEXT_PUBLIC_CONTRACT_ADDRESS`.
- Si cambias las `NEXT_PUBLIC_*`, **reinicia** el servidor de desarrollo: se inyectan al compilar.

---

*Volver: [Instalación](README.md) · [Base de datos](02-base-de-datos.md) · Manual técnico:
[`RepoTecnico/Manuales/02-instalacion/01-variables-de-entorno.md`](../../../RepoTecnico/Manuales/02-instalacion/01-variables-de-entorno.md)*
