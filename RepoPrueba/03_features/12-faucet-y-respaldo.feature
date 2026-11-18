# FASE 2/4 (QA Web3, Lead) · Módulo 12: FAUCET ON-CHAIN Y RESPALDO/RECUPERACIÓN
# Requisitos cubiertos: REQ-WALLET-37 (dispensación del faucet on-chain), REQ-WALLET-38
# (faucet condicionado + alerta de saldo bajo) y REQ-WALLET-39 (respaldo/recuperación:
# la dApp no custodia claves, @modo:simulada).
# Cierra el hueco declarado en 00_PLAN_MAESTRO.md §3.4 (los tres REQ quedaron sin escenario
# dedicado tras la FASE 2; el plan exige añadirlos antes de ejecutar).
# Fuente de requisitos: RepoPrueba/02_requisitos_ears.md (Bloques G y H). Análisis: UC-22 (CU-PR-01).
#
# Evidencia verificada en código (ruta:línea):
#   - packages/contracts/src/Faucet.sol:45-70 (dispense(): 30 ETH, cooldown 86 400 s,
#     revert FaucetCooldownActive(wallet, disponibleEn), umbral lowThreshold 150 ETH)
#   - packages/shared/src/constants.ts:59-68 (dirección y constantes del faucet)
#   - apps/web/src/components/wallet/FaucetButton.tsx:27-32 (botón condicionado a
#     NEXT_PUBLIC_FAUCET_ADDRESS; testids faucet/faucet-dispense/faucet-status)
#   - Sin faucet HTTP: el cliente faucet.codecrypto.academy se borró en v4-txblv-6
#     (RepoTecnico/estado_proyecto.md § 2026-11-16-8); el ETH de prueba SOLO sale del contrato.
#   - Preparación de estado: anvil_setBalance permite fijar el saldo del CONTRATO Faucet
#     (p. ej. a 100 ETH para provocar la alerta lowBalance) y devolverlo a 150+ después;
#     NUNCA anvil_reset (nodo compartido con producción).
#   - Respaldo: no existe UI de importación/exportación de seed en apps/web/src
#     ([SUPUESTO] verificado por búsqueda en FASE 0 §9.5); la custodia es de la cartera externa.
#
# Variantes por cartera: la dispensación exige una tx firmada por la cuenta conectada,
# igual que la compra ⇒ variantes reales (metamask/rabby con build, proyecto-dapp headless)
# y simuladas (trust/phantom por inyección EIP-1193 con su rdns [SUPUESTO]). Trust/Phantom
# en desktop: N/A (sin build aplicable, matriz del plan §2).
# FASE 5 requiere aprobación en RepoPrueba/00_PLAN_MAESTRO.md; este fichero NO ejecuta nada.

Característica: Dinero de prueba y custodia de claves en la dApp Marina del Sol
  Como huésped u operador con cartera EVM
  quiero reponer mi saldo de ETH de prueba desde el faucet on-chain y saber que la dApp nunca toca mi frase de recuperación
  para poder completar mis compras sin depender de terceros ni exponer mis claves.

Antecedentes: Entorno común Anvil 31337 con faucet on-chain configurado
  Dado que la dApp del proyecto está desplegada contra la cadena Anvil 31337 (0x7a69)
  Y que el build tiene NEXT_PUBLIC_FAUCET_ADDRESS apuntando al contrato Faucet on-chain 0x25C1bdB4aeCfe75Dd5e80A62dd46d7146457b476
  Y que la cartera <wallet> está conectada en la red correcta 31337 con la cuenta <cuenta>
  Y que el saldo del contrato Faucet es al menos 150 ETH y la cuenta <cuenta> no tiene cooldown activo

@REQ-WALLET-37 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,rabby,proyecto-dapp,trust,phantom @prioridad:media @modo:real|simulada
Esquema del Escenario: Dispensación del faucet on-chain acredita 30 ETH y activa el cooldown
  Cuando el usuario abre el menú de cartera y pulsa el botón del faucet ("faucet-dispense")
  Y aprueba la transacción de dispensación en la cartera <wallet>
  Entonces el contrato Faucet transfiere 30 ETH a la cuenta <cuenta> (delta de balance observable por RPC)
  Y el estado "faucet-status" muestra la dispensación realizada y el próximo momento disponible
  Y el evento FaucetDispensed queda emitido con la cuenta y el importe

  Ejemplos: cartera firma la dispensación
    | wallet        | cuenta    | modo      |
    | proyecto-dapp | acct-huesped-1 | real |
    | metamask      | acct-huesped-1 | real |
    | rabby         | acct-huesped-1 | real |
    | trust         | acct-huesped-1 | simulada |
    | phantom       | acct-huesped-1 | simulada |

@REQ-WALLET-37 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,proyecto-dapp @prioridad:media @modo:real
Escenario: Segunda dispensación antes de 24 horas revierte con FaucetCooldownActive sin transferencia
  Dado que la cuenta acct-huesped-1 dispensó del faucet hace menos de 86 400 segundos
  Cuando el usuario pulsa de nuevo "faucet-dispense" y aprueba la transacción
  Entonces el contrato revierte con FaucetCooldownActive(wallet, disponibleEn)
  Y "faucet-status" muestra el mensaje de cooldown con la hora de disponibilidad
  Y el balance de la cuenta no cambia

@REQ-WALLET-38 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,proyecto-dapp @prioridad:baja @modo:simulada
Escenario: Saldo del faucet por debajo del umbral dispara la alerta lowBalance
  Dado que el saldo del contrato Faucet se fija a 100 ETH con "anvil_setBalance" (preparación, restaurable)
  Cuando el usuario recarga la vista del menú de cartera con el panel del faucet visible
  Entonces la UI muestra la alerta de saldo bajo del faucet (lowBalance) junto a "faucet-status"
  Y el hallazgo operativo queda registrado en el informe de anomalías
  Y al restaurar el saldo del contrato a 150 ETH o más la alerta desaparece al recargar

@REQ-WALLET-38 @plataforma:extension-chrome,desktop @navegador:chrome @wallet:metamask,proyecto-dapp @prioridad:baja @modo:real
Escenario: Build sin dirección de faucet no muestra botón (N/A declarado, no FAIL)
  Dado que la dApp se sirve desde un build sin NEXT_PUBLIC_FAUCET_ADDRESS
  Cuando el usuario abre el menú de cartera
  Entonces el botón del faucet ("faucet-dispense") no existe en la UI
  Y el escenario se marca N/A por configuración del entorno (no cuenta como fallo)

# NOTA de ejecución: este escenario solo corre contra un build verificado sin la variable;
# en los builds de producción (GCP) la variable sí está definida ⇒ N/A declarado en el plan.

@REQ-WALLET-39 @plataforma:desktop @navegador:chromium @wallet:proyecto-dapp,metamask @prioridad:baja @modo:simulada
Esquema del Escenario: La dApp no custodia claves y el respaldo vive en la cartera (indagación simulada)
  Dado que la cartera de prueba <wallet> se instaló con el mnemonic determinista del Anvil del proyecto (E2E_TEST_SEED_PHRASE)
  Cuando el usuario recorre todas las vistas de la dApp (menú de cartera, compra, reventa, subastas, check-in, admin)
  Entonces ninguna vista solicita, muestra, importa ni exporta seed phrases o claves privadas del usuario
  Y la recuperación de la cuenta se ejercita SOLO contra la cartera de prueba (re-importar el mismo mnemonic en el proveedor simulado y volver a conectar restablece la misma dirección)
  Y ningún dato sensible del usuario queda persistido por la dApp fuera de la cartera

  Ejemplos: indagación de custodia
    | wallet        | modo      |
    | proyecto-dapp | simulada  |
    | metamask      | simulada  |

# NOTA: REQ-WALLET-39 es de indagación (no hay UI de respaldo en la dApp por diseño);
# el modo es SIEMPRE simulada y contra cartera de prueba — nunca con fondos reales
# ni frases de carteras de producción.
