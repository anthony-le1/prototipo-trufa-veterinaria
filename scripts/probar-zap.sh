#!/usr/bin/env bash
# S7 · Escaneo base de OWASP ZAP (pasivo, sin ataques) contra la app en producción local.
# Antes: npm run build && npm start. El informe queda en respaldos/zap/ (fuera del repositorio).
# Falla si aparece una alerta que no esté anotada en scripts/zap-reglas.tsv.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v docker >/dev/null || export PATH="$PATH:$HOME/AppData/Local/Programs/DockerDesktop/resources/bin"
objetivo="${1:-http://host.docker.internal:3006}"
mkdir -p respaldos/zap
cp scripts/zap-reglas.tsv respaldos/zap/reglas.tsv
carpeta="$(cd respaldos/zap && pwd -W 2>/dev/null || pwd)"
MSYS_NO_PATHCONV=1 docker run --rm -v "$carpeta:/zap/wrk:rw" zaproxy/zap-stable \
  zap-baseline.py -t "$objetivo" -m 3 -c reglas.tsv -r informe.html
echo "Informe: respaldos/zap/informe.html"
