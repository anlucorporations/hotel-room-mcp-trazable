# Manuales de la wallet — ingreso e incorporación

Estos manuales explican, en lenguaje sencillo, cómo entrar en la plataforma con tu **wallet** (cartera digital) y cómo se da de alta una wallet de rol para el personal.

> **Aviso importante.** Las direcciones que aparecen en estos manuales son de la **red de desarrollo** (pruebas). No son direcciones reales del hotel. Nunca envíes dinero a una dirección que no hayas verificado.

## Qué manual necesitas

| # | Manual | Para quién | Qué aprendes |
|---|---|---|---|
| 01 | [01-huesped-conexion-wallet.md](01-huesped-conexion-wallet.md) | Huésped | Instalar la cartera, añadir la red del hotel, conectar y pedir dinero de prueba |
| 02 | [02-operadores-alta-wallet.md](02-operadores-alta-wallet.md) | Jefes de mantenimiento y ama de llaves | Qué es una wallet de rol, cómo se da de alta y cómo hacer su respaldo |
| 03 | [03-direcciones-y-redes.md](03-direcciones-y-redes.md) | Todos | Qué dirección copiar y dónde, y cómo no confundir las de ejemplo |

## Antes de empezar

- Necesitas un navegador con una extensión de cartera (por ejemplo MetaMask).
- Nunca compartas tu **frase de recuperación** (las 12 palabras). Quien la tenga puede quedarse con tu cartera.
- La web del hotel nunca te pedirá tu frase de recuperación.

## Empezar en 5 minutos

1. Lee el manual **01** si eres huésped, o el **02** si eres personal del hotel.
2. Ten a mano tu cartera instalada.
3. Sigue los pasos numerados de ese manual, uno a uno.
4. Si algo no sale, mira el apartado «Si algo no funciona» del manual.

<!-- GENERAR_IMAGEN: 08-wallet-mapa.svg -->
```mermaid
flowchart LR
  A[¿Quién eres?] --> B{Huésped}
  A --> C{Personal}
  B --> D[Manual 01: conectar cartera]
  C --> E[Manual 02: alta de wallet de rol]
  D --> F[Manual 03: direcciones y redes]
  E --> F
```
