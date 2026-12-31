# Despliegue, respaldo y restauración

Vuelve al [README](../README.md). Pasos para poner el sistema en la nube para **un** negocio (D-21) y para probar que el respaldo se restaura. Antes de cargar datos reales, completa la lista de [Cumplimiento](CUMPLIMIENTO.md) y las pruebas de [Seguridad](SEGURIDAD.md#8-pruebas-antes-de-cada-entrega).

## 1. Supabase

1. Crea el proyecto (Pro si hay cliente: incluye copias diarias) en una región cercana.
2. Enlaza y aplica las migraciones: `npx supabase link --project-ref <ref>` y `npx supabase db push`. **No** cargues `seed.sql`: tiene datos ficticios.
3. Crea el negocio y la primera cuenta de gerencia desde el SQL editor. En `negocios` completa `whatsapp`, `celular_guardia`, `perfil_guardia` y `sitio_url`.
4. Guarda en Vault, con el editor SQL:
   - `secreto_servidor`: el mismo valor que `SERVIDOR_SECRETO` de la web (D-17);
   - `url_funciones`: `https://<ref>.supabase.co/functions/v1`;
   - `clave_servicio`: la clave `service_role` del proyecto.
5. Publica las funciones: `npx supabase functions deploy invitar-usuario enviar-avisos whatsapp-webhook`.
6. Secretos de las funciones (`npx supabase secrets set ...`): `NEGOCIO_SLUG` y, cuando esté WhatsApp, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET` y `WHATSAPP_VERIFY_TOKEN`.
7. En Authentication: activa TOTP, activa el captcha Turnstile con su clave secreta, desactiva el registro libre, configura el correo (Resend) y pon la dirección del sitio en las URL permitidas.

## 2. Web (Vercel)

Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SERVIDOR_SECRETO`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `NEGOCIO_SLUG`. Vercel Pro si hay uso comercial.

Después de publicar, corre la prueba de humo contra la dirección real: `npm run test:humo -- https://<dominio>`.

## 3. WhatsApp (Meta)

1. Cuenta de WhatsApp Business Platform a nombre de la peluquería y un número propio.
2. Plantillas en español para aprobar: `mascota_lista` ({{1}} nombre, {{2}} mascota), `recordatorio_vacuna` (nombre, mascota, vacuna, fecha), `recordatorio_cita` (nombre, mascota, servicio, hora) y `emergencia_guardia` (negocio).
3. Webhook: `https://<ref>.supabase.co/functions/v1/whatsapp-webhook`, con el mismo `WHATSAPP_VERIFY_TOKEN`, suscrito a `messages`.
4. Prueba: un mensaje con firma falsa debe recibir 401, y «emergencia» debe llegar al celular de guardia.

Sin estos pasos el sistema funciona igual: los avisos quedan «simulados» y recepción avisa con el enlace de WhatsApp.

## 4. Respaldo

| Copia | Quién | Retención |
|---|---|---|
| Diaria del proyecto | Supabase Pro | 7 días |
| Diaria con `pg_dump`, cifrada y **fuera** de Supabase | Tarea programada del encargado | 30 días |

El respaldo propio guarda los datos de `public` y las cuentas (`auth.users`, `auth.identities`, `auth.mfa_factors`), igual que el script de prueba:

```bash
pg_dump "$URL_BASE" -Fc --data-only -t 'public.*' -t auth.users -t auth.identities -t auth.mfa_factors > trufa-AAAAMMDD.dump
```

Los secretos de Vault **no** viajan en el respaldo: se vuelven a guardar a mano (paso 1.4). Los archivos de Storage tampoco; hoy el sistema no guarda archivos.

## 5. Restaurar

1. Proyecto nuevo (o rama de prueba) con las migraciones: `npx supabase db push`.
2. Vacía los catálogos que cargan las migraciones y carga los datos sin disparadores, con un usuario administrador:

```bash
psql "$URL_NUEVA" -c "set session_replication_role = replica; delete from public.modulos;"
pg_restore -d "$URL_NUEVA" --data-only --disable-triggers --no-owner --exit-on-error trufa-AAAAMMDD.dump
```

3. Vuelve a guardar los secretos de Vault y corre la prueba de humo.

**Probado:** `npm run test:respaldo` hace todo esto en local. Respalda, recrea la base vacía solo con las migraciones y restaura. Después comprueba que cada una de las 29 tablas tenga las mismas filas, que esté la marca dejada en la auditoría y que pasen las pruebas de permisos. Repítelo una vez al mes con una copia real en un ambiente de prueba: un respaldo que no se ha restaurado no cuenta.

## 6. Pruebas de cierre

| Comando | Qué prueba | Resultado el 2026-12-25 |
|---|---|---|
| `npm run test:bd` | Permisos, RLS y reglas de cada fase (8 archivos) | Todas pasan |
| `npm run test:respaldo` | Restaurar un respaldo | Pasa |
| `npm run test:humo` | Páginas, cabeceras, panel cerrado, API cerrada para anon | 23 de 23 |
| `npm run test:e2e` | Seis recorridos en Chromium: reserva, tablero, carnet, nota de consulta, emergencia y auditoría (con segundo factor). También en la CI | 6 de 6 |
| `npm run test:zap` | OWASP ZAP base (pasivo) con la app en producción local | 0 fallos, 0 advertencias nuevas (2 anotadas en `scripts/zap-reglas.tsv`) |
| `npm audit` | Dependencias | 0 vulnerabilidades |
| axe-core (WCAG 2.2 AA) | Sitio, acceso, carnet y 10 pantallas del panel | 0 fallas |

ZAP y axe se corren con la app en producción (`npm run build && npm start`). Desde el navegador de Docker, `upgrade-insecure-requests` pide los recursos por HTTPS al entrar por `host.docker.internal`. En local se prueba con un contexto que omite la CSP; en la nube, con HTTPS, no hace falta.
