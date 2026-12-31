#!/usr/bin/env bash
# S7 · Prueba de humo contra la app en marcha (npm run build && npm start).
# Revisa que las páginas respondan, que las cabeceras de seguridad estén y que el panel
# exija sesión. Uso: npm run test:humo [-- http://localhost:3006]
set -uo pipefail
base="${1:-http://localhost:3006}"
fallos=0
ok() { echo "ok: $1"; }
mal() { echo "FALLÓ: $1" >&2; fallos=$((fallos + 1)); }

estado() { curl -s -o /dev/null -w "%{http_code}" "$base$1"; }
for ruta in / /reservar /privacidad /panel/acceso; do
  [ "$(estado "$ruta")" = "200" ] && ok "$ruta responde 200" || mal "$ruta no responde 200"
done

# Un token de carnet inventado no abre nada y la página no se indexa
carnet="$(curl -s "$base/carnet/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")"
grep -q "Enlace no disponible" <<<"$carnet" && ok "carnet inventado no abre" || mal "carnet inventado abrió"
grep -q 'name="robots" content="noindex, nofollow"' <<<"$carnet" && ok "carnet sin indexar" || mal "carnet indexable"

# El panel sin sesión manda al acceso
for ruta in /panel/agenda /panel/auditoria; do
  destino="$(curl -s -o /dev/null -w "%{redirect_url}" "$base$ruta")"
  [[ "$destino" == */panel/acceso* ]] && ok "$ruta sin sesión redirige al acceso" || mal "$ruta abierto sin sesión"
done

cabeceras="$(curl -sI "$base/")"
for c in "content-security-policy" "strict-transport-security" "x-content-type-options: nosniff" \
  "referrer-policy" "permissions-policy" "x-frame-options"; do
  grep -qi "^$c" <<<"$cabeceras" && ok "cabecera $c" || mal "falta la cabecera $c"
done
grep -qi "^x-powered-by" <<<"$cabeceras" && mal "expone x-powered-by" || ok "no expone x-powered-by"
csp="$(grep -i '^content-security-policy' <<<"$cabeceras")"
grep -q "nonce-" <<<"$csp" && ok "CSP con nonce" || echo "aviso: CSP sin nonce (¿modo desarrollo?)"
grep -q "unsafe-eval" <<<"$csp" && mal "CSP permite unsafe-eval" || ok "CSP sin unsafe-eval"

# La API de datos no entrega tablas a quien no tiene sesión
url="$(sed -n 's/^NEXT_PUBLIC_SUPABASE_URL=//p' .env.local | tr -d '\r')"
anon="$(sed -n 's/^NEXT_PUBLIC_SUPABASE_ANON_KEY=//p' .env.local | tr -d '\r')"
if [ -n "$url" ] && [ -n "$anon" ]; then
  for t in duenos mascotas citas avisos conversaciones vacunas enlaces_carnet; do
    filas="$(curl -s "$url/rest/v1/$t?select=*" -H "apikey: $anon" -H "Authorization: Bearer $anon")"
    [[ "$filas" == "[]" || "$filas" == *"permission denied"* || "$filas" == *"42501"* ]] &&
      ok "anon no lee $t" || mal "anon lee $t"
  done
fi

[ "$fallos" -eq 0 ] && echo "ok: humo" || { echo "$fallos fallos" >&2; exit 1; }
