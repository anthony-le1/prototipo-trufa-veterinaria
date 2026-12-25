#!/usr/bin/env bash
# Deja el entorno local listo después de `npx supabase db reset`: guarda en Vault el secreto del
# servidor (D-17) y, si no existe, lo genera en .env.local. No muestra el valor.
set -euo pipefail
cd "$(dirname "$0")/.."

# En Windows, docker puede no estar en el PATH de Git Bash
command -v docker >/dev/null || export PATH="$PATH:$HOME/AppData/Local/Programs/DockerDesktop/resources/bin"
[ -f .env.local ] || { echo "Falta .env.local (copia .env.example)" >&2; exit 1; }

valor="$(sed -n 's/^SERVIDOR_SECRETO=//p' .env.local | tr -d '\r' | tail -1)"
if [ -z "$valor" ]; then
  valor="$(node -e 'process.stdout.write(require("crypto").randomBytes(32).toString("hex"))')"
  sed -i '/^SERVIDOR_SECRETO=/d' .env.local
  printf '\nSERVIDOR_SECRETO=%s\n' "$valor" >>.env.local
  echo "Secreto nuevo guardado en .env.local"
fi
# Solo letras, números, guion y guion bajo: así puede ir dentro de la consulta sin riesgo
[[ "$valor" =~ ^[A-Za-z0-9_-]{32,}$ ]] ||
  { echo "SERVIDOR_SECRETO debe tener 32 o más letras o números" >&2; exit 1; }

contenedor="supabase_db_$(sed -n 's/^ *"project_id": "\(.*\)",*$/\1/p' supabase/config.jsonc)"
docker exec -i "$contenedor" psql -U postgres -qAt -v ON_ERROR_STOP=1 >/dev/null <<SQL
select case
  when exists (select 1 from vault.secrets where name = 'secreto_servidor')
  then vault.update_secret(
    (select id from vault.secrets where name = 'secreto_servidor'), '$valor')::text
  else vault.create_secret('$valor', 'secreto_servidor')::text
end;
SQL
echo "Secreto del servidor configurado en la base local"
