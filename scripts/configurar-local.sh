#!/usr/bin/env bash
# Deja el entorno local listo después de `npx supabase db reset`: guarda en Vault el secreto del
# servidor (D-17) y, si no existe, lo genera en .env.local. También guarda la dirección de las
# Edge Functions y la clave de servicio, para que pg_cron llame a enviar-avisos (S4).
# No muestra ningún valor.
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

# Dentro de la red de Docker, la base llega a las funciones por el contenedor de Kong
proyecto="${contenedor#supabase_db_}"
url_funciones="http://supabase_kong_${proyecto}:8000/functions/v1"
clave_servicio="$(npx supabase status -o env 2>/dev/null | sed -n 's/^SERVICE_ROLE_KEY="\(.*\)"$/\1/p' | tr -d '\r')"
[[ "$clave_servicio" =~ ^[A-Za-z0-9._-]{20,}$ ]] ||
  { echo "No pude leer la clave de servicio de Supabase local" >&2; exit 1; }

docker exec -i "$contenedor" psql -U postgres -qAt -v ON_ERROR_STOP=1 >/dev/null <<SQL
select case
  when exists (select 1 from vault.secrets where name = 'url_funciones')
  then vault.update_secret((select id from vault.secrets where name = 'url_funciones'), '$url_funciones')::text
  else vault.create_secret('$url_funciones', 'url_funciones')::text
end;
select case
  when exists (select 1 from vault.secrets where name = 'clave_servicio')
  then vault.update_secret((select id from vault.secrets where name = 'clave_servicio'), '$clave_servicio')::text
  else vault.create_secret('$clave_servicio', 'clave_servicio')::text
end;
SQL
echo "Avisos: pg_cron ya puede llamar a enviar-avisos"

# Secretos locales de las Edge Functions (S6): firma del webhook de WhatsApp. Valores al azar,
# solo para probar en local; en la nube se cargan con `supabase secrets set`.
env_funciones="supabase/functions/.env"
if [[ ! -f "$env_funciones" ]]; then
  {
    echo "NEGOCIO_SLUG=trufa-demo"
    echo "WHATSAPP_APP_SECRET=$(openssl rand -hex 32)"
    echo "WHATSAPP_VERIFY_TOKEN=$(openssl rand -hex 16)"
  } > "$env_funciones"
  echo "Creado $env_funciones (reinicia Supabase para que las funciones lo lean)"
fi
