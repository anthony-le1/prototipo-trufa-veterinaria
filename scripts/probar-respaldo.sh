#!/usr/bin/env bash
# S7 · Criterio: restaurar un respaldo funciona. Prueba en la base LOCAL (borra y recrea su
# contenido):
#   1. deja una marca en la auditoría y cuenta las filas de cada tabla;
#   2. respalda los datos (public y las cuentas de auth) en respaldos/;
#   3. recrea la base vacía solo con las migraciones, como un proyecto nuevo;
#   4. restaura, vuelve a guardar los secretos de Vault y compara: mismas filas y la marca está;
#   5. corre todas las pruebas de permisos sobre los datos restaurados.
# En la nube, el respaldo diario lo hace Supabase; ver docs/RESPALDO.md.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v docker >/dev/null || export PATH="$PATH:$HOME/AppData/Local/Programs/DockerDesktop/resources/bin"

contenedor="supabase_db_$(sed -n 's/^ *"project_id": "\(.*\)",*$/\1/p' supabase/config.jsonc)"
sql() { docker exec -i "$contenedor" psql -U postgres -qAt -v ON_ERROR_STOP=1 "$@"; }

# Filas por tabla de public y de las cuentas (auth.users), en una sola línea comparable
conteo() {
  sql -c "select string_agg(t || '=' || n, ' ' order by t) from (
    select table_schema || '.' || table_name as t,
      (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1]::text::int as n
    from information_schema.tables
    where table_type = 'BASE TABLE' and (table_schema = 'public' or (table_schema, table_name) in (('auth', 'users'), ('auth', 'identities'), ('auth', 'mfa_factors')))
  ) x"
}

marca="respaldo-$(date +%s)"
sql -c "insert into auditoria (negocio_id, accion, tabla, detalle)
        select id, 'probar_respaldo', 'respaldo', jsonb_build_object('marca', '$marca') from negocios order by creado_en limit 1"
antes="$(conteo)"
echo "1. Filas antes: $(echo "$antes" | wc -w) tablas contadas, marca $marca"

mkdir -p respaldos
archivo="respaldos/trufa-$(date +%Y%m%d-%H%M%S).dump"
# -t 'public.*' incluye las secuencias; de auth solo las cuentas (lo demás lo crea Supabase)
docker exec "$contenedor" pg_dump -U postgres -Fc --data-only \
  -t 'public.*' -t auth.users -t auth.identities -t auth.mfa_factors >"$archivo" 2>respaldos/ultimo-dump.log
echo "2. Respaldo: $archivo ($(du -h "$archivo" | cut -f1))"

npx supabase db reset --no-seed >/dev/null 2>&1
vacio="$(sql -c "select count(*) from public.negocios")"
[ "$vacio" = "0" ] || { echo "La base no quedó vacía" >&2; exit 1; }
echo "3. Base recreada solo con las migraciones (0 negocios)"

# Los catálogos que cargan las migraciones (p. ej. modulos) se reemplazan por los del respaldo
docker exec -i "$contenedor" psql -U supabase_admin -d postgres -qAt -v ON_ERROR_STOP=1 >/dev/null <<'SQL'
set session_replication_role = replica;
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('delete from public.%I', t);
  end loop;
end $$;
SQL

# Sin disparadores durante la carga: la auditoría no se duplica y el orden de las llaves no importa
docker exec -i "$contenedor" pg_restore -U supabase_admin -d postgres --data-only --disable-triggers \
  --no-owner --exit-on-error <"$archivo"
npm run configurar:local >/dev/null
despues="$(conteo)"
if [ "$antes" != "$despues" ]; then
  echo "Las filas no coinciden" >&2
  diff <(tr ' ' '\n' <<<"$antes") <(tr ' ' '\n' <<<"$despues") >&2 || true
  exit 1
fi
[ "$(sql -c "select count(*) from auditoria where detalle ->> 'marca' = '$marca'")" = "1" ] ||
  { echo "Falta la marca en la auditoría restaurada" >&2; exit 1; }
echo "4. Restaurado: mismas filas en cada tabla y la marca está"

bash scripts/probar-bd.sh >/dev/null
echo "5. Todas las pruebas de permisos pasan sobre los datos restaurados"
echo "ok: respaldo"
