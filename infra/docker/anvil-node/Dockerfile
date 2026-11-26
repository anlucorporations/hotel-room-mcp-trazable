# Nodo Anvil para Cloud Run.
# Sirve como endpoint JSON-RPC Ethereum (chainId 31337) accesible desde el worker
# y otros servicios de Cloud Run en la misma región/VPC.
FROM ghcr.io/foundry-rs/foundry:nightly

# Puerto que inyecta Cloud Run (variable de entorno PORT)
ENV PORT=8080
EXPOSE 8080

# Script de entrada: lee PORT y lanza anvil escuchando en 0.0.0.0
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

ENTRYPOINT ["sh", "/entrypoint.sh"]
