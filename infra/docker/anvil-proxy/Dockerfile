# Proxy RPC público → Anvil interno (vm-blockchain:8546, vía peering VPC).
# El navegador del cliente necesita una URL HTTPS pública para JSON-RPC; la cadena
# vive en red privada. Basado en nginx oficial con soporte de templates/envsubst.
FROM nginx:1.27-alpine
COPY infra/docker/anvil-proxy/default.conf.template /etc/nginx/templates/default.conf.template
