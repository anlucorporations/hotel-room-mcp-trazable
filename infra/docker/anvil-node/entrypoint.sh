#!/bin/sh
# Entrypoint para nodo Anvil en Cloud Run.
# Lee el puerto inyectado por Cloud Run (variable PORT) y lanza anvil escuchando en 0.0.0.0.

PORT="${PORT:-8080}"

# Anvil con configuración para desarrollo/testing:
# -chain-id 31337: cadena del proyecto Hotel Marina del Sol
# -host 0.0.0.0 -port ${PORT}: escucha en todas las interfaces
# -block-time 1: bloques rápidos (1 segundo)
# -accounts 10 --balance 10000: 10 cuentas con 10000 ETH cada una
exec anvil --host 0.0.0.0 --port "${PORT}" --chain-id 31337 --block-time 1 --accounts 10 --balance 10000
