# Estado de Trufa

> Léelo al iniciar y actualízalo al terminar cada tarea. Lo marcado como hecho **existe y funciona**.

**Última actualización:** 2026-12-24
**Fase actual:** S1 · Acceso, hecha en local; falta la CI en verde en GitHub (ver el plan en el [README](../README.md#plan-de-construcción))

## Hecho ✅

### S0 · Cimientos (cerrada el 2026-12-24)

- Decisiones D-01 a D-19 aprobadas por Anthony el 2026-12-24 (`docs/DECISIONES.md`). D-15: se construye hacia el nivel 3.
- Prototipo visual en `docs/prototipo/` (referencia de diseño; se abre con `python -m http.server`).
- Next.js 16 (App Router, TypeScript, Tailwind 4) con las mismas versiones mayores que GymOS. Colores del README en `src/app/globals.css`; tipografías con `next/font`.
- Cabeceras de seguridad en `next.config.ts` y CSP con nonce en `src/proxy.ts`.
- Supabase local con puertos propios (API :55521, Studio :55523, Mailpit :55524).
- Migración base `20261224000000_s0_base.sql`: negocios, modulos, negocio_modulos, perfiles, intentos_login, auditoria, limites_peticiones y consentimientos, con RLS en todas.
- Migración `20261224010000_s0_auditoria_intocable.sql`: disparadores que impiden editar, borrar o vaciar la auditoría (también a `service_role`), columna `ip` y tarea `limpieza-diaria` con `pg_cron` a las 04:00 de Ecuador (`borrar_datos_vencidos()`: IP de auditoría a 90 días, límites a 7 días, intentos de acceso a 1 día).
- CI en `.github/workflows/ci.yml`: lint, Prettier, build, `npm audit` y pruebas de la base. Verde con el commit `9bff7ca`.

### S1 · Acceso (en local, 2026-12-24)

- Migración `20261224020000_s1_acceso.sql`:
  - `exigir_secreto_servidor()` con el secreto `secreto_servidor` de Vault (D-17).
  - Bloqueo de 15 minutos tras 3 intentos (`login_bloqueado`, `registrar_intento_login_fallido`, `limpiar_intentos_login`), 3 enlaces de recuperación por hora y 10 ingresos fallidos por IP cada 15 minutos. Correo e IP se guardan como hash en `limites_peticiones`.
  - `mi_negocio()` y `mi_rol()` devuelven `null` a gerencia sin `aal2` (D-18).
  - `perfiles.correo` y gestión de usuarios solo con funciones: `crear_perfil_invitado`, `cambiar_estado_usuario` y `cambiar_rol_usuario`. Nadie se cambia a sí mismo, queda al menos una gerencia y al desactivar o cambiar de rol se cierran las sesiones (D-19).
  - Auditoría de contraseña cambiada, segundo factor activado o eliminado, cuenta bloqueada y cambios del negocio (solo los nombres de los campos).
- Edge Function `supabase/functions/invitar-usuario` (único uso de `service_role`) y plantillas de correo en `supabase/templates/`.
- `supabase/config.jsonc`: sin registro público, contraseña mínima de 10 caracteres, Turnstile con la clave de prueba, TOTP activo y plantillas propias.
- Pantallas: `/panel/acceso`, `/panel/recuperar` (+ `confirmar`), `/panel/nueva-contrasena`, `/panel/verificacion`, `/panel/sin-acceso`, `/panel/salir`, `/panel` (inicio provisional) y `/panel/usuarios` (solo gerencia).
- Cierre de sesión tras 30 minutos sin actividad (`src/proxy.ts`).
- Seed con un usuario por rol. `npm run configurar:local` guarda el secreto en Vault y en `.env.local`.
- Pruebas: `supabase/tests/acceso.sql` y `auditoria.sql`, más `seguridad.sql` actualizado. `npm run test:bd`, lint, formato y build pasan.
- Probado en el navegador: login de recepción y gerencia, activación de TOTP, invitación con correo, activación de la cuenta invitada, desactivación, bloqueo tras 3 intentos y cierre de sesión.

## En curso 🔄

- Commit y push de S0 y S1, y CI en verde en GitHub. La CI necesita poder arrancar Supabase con el CAPTCHA activo (usa la clave de prueba de `config.jsonc`).

## Siguiente ⏭️

- **S2 · Sitio y servicios** (cuando Anthony lo pida): servicios, precios por tamaño, horario y vistas `web_*`. Antes, responder las preguntas para el primer cliente de `docs/DECISIONES.md`.
- Pendiente para la nube: configurar Turnstile real, SMTP (Resend) y el secreto del servidor en Vault y Vercel.
- Una pantalla de auditoría para gerencia (la política de lectura ya existe).
