# Estado de Trufa

> Léelo al iniciar y actualízalo al terminar cada tarea. Lo marcado como hecho **existe y funciona**.

**Última actualización:** 2026-12-24
**Fase actual:** las 8 fases del plan (S0 a S7) están terminadas como prototipo, el 2026-12-25. Después, Anthony pidió cuatro mejoras (E1 a E4), terminadas el 2026-12-31. Lo que sigue depende de Anthony o del primer cliente (ver «Siguiente»).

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

### S1 · Acceso (cerrada el 2026-12-24, CI en verde con `3d58941`)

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

### S2 · Sitio y servicios (terminada el 2026-12-24, CI en verde con `4cef712`)

Criterio cumplido: gerencia cambió el precio del baño en el panel y la web mostró el nuevo de inmediato.

- Migración `20261224030000_s2_servicios_y_horario.sql`:
  - Tablas `servicios` (tipo baño, corte o consulta, con recargo por nudos), `servicio_tamanos`, `extras`, `horario_atencion` y `excepciones_horario`.
  - RLS: todo el equipo lee, solo gerencia crea y edita, nada se borra (se desactiva).
  - Disparador `auditar_configuracion()`: guarda cada cambio de precio y horario con su valor anterior y el nuevo.
  - Vistas públicas `web_negocios`, `web_servicios`, `web_extras`, `web_horario` y `web_excepciones` para `anon`, con solo lo activo y visible.
- Seed con servicios, precios y horario **de ejemplo** sacados del prototipo (D-20).
- Sitio público en `/` (`src/app/(sitio)/`):
  - Portada con Nala animada (`src/components/sitio/crear-nala.js`, la misma del prototipo) y botones con precio.
  - Comparador antes y después, mosaicos, tabla de precios por tamaño y calculadora de cortes con mensaje de WhatsApp.
  - Horario resumido y feriados próximos.
  - Fotos en `public/img/`.
- Panel:
  - `/panel/servicios`: servicios, recargos por tamaño, extras, foto y visibilidad.
  - `/panel/horario`: semana y días especiales.
  - Gerencia edita; los demás roles solo leen. Ambas pantallas están en el menú.
- Lógica compartida:
  - `src/lib/precios.ts` y `src/lib/horario.ts`.
  - `src/lib/web/datos.ts` lee las vistas con la clave pública. El negocio sale de `NEGOCIO_SLUG`; si falta, usa `trufa-demo`.
  - Validaciones en `src/lib/schemas/servicios.ts` y `horario.ts`.
- Pruebas: `supabase/tests/servicios.sql` cubre permisos por rol, aislamiento entre negocios, auditoría, vistas públicas y reglas de datos. `npm run test:bd`, lint, formato y build pasan.
- Probado en el navegador:
  - portada en escritorio y celular;
  - calculadora: Caniche grande con nudos y uñas da $58 y 2 h 45 min;
  - cambio de precio y de horario desde el panel, reflejado en la web y en la auditoría.

### S3 · Agenda y mascotas (terminada el 2026-12-25)

Criterio cumplido: dos reservas **simultáneas** del mismo turno (dos peticiones a la vez contra la base), una entra y la otra recibe `turno_ocupado`. También está en `supabase/tests/agenda.sql`.

- Migración `20261225000000_s3_agenda_y_mascotas.sql`:
  - Tablas `duenos`, `mascotas`, `profesionales`, `citas` y `cita_extras`, con llaves compuestas para no cruzar negocios.
  - `citas` tiene las restricciones de exclusión `profesional_sin_cruce` y `mascota_sin_cruce` (`btree_gist`). El precio se copia al reservar.
  - Funciones internas: `cotizar_cita`, `franja_del_dia`, `huecos_libres` y `crear_cita` (prueba cada profesional libre).
  - Web, con el secreto del servidor: `turnos_disponibles` y `reservar_turno_web` (límite por IP y por celular, constancia del aviso).
  - Panel: `turnos_disponibles_panel`, `reservar_turno_panel` y `cambiar_estado_cita`.
  - RLS: el peluquero ve solo sus citas y no ve dueños; nadie escribe citas directamente. Auditoría de citas sin datos personales y de dueños y mascotas solo con nombres de campos.
- Seed: tres profesionales, tres dueños y cuatro mascotas ficticios, y citas para hoy y mañana (D-22).
- Web: `/reservar` (servicio, tamaño, extras, día, hora libre y datos) y `/privacidad` (borrador). La portada, la calculadora y el menú llevan a reservar.
- Panel:
  - `/panel/agenda`: día por profesional, avisos de alergias y notas, confirmar, cancelar con motivo, atendida y no vino, y enlace de WhatsApp para confirmar.
  - `/panel/agenda/nueva`: horarios libres con precio y duración calculados por la base.
  - `/panel/mascotas`: búsqueda, alta con dueño por celular y ficha editable con historial.
  - `/panel`: resumen del día.
- Probado en el navegador: reserva web, confirmación y cancelación, cita desde el panel ($40 y 1 h 55 min para un caniche mediano), ficha y alta de mascota.
- Nota local: si `npm run dev` falla con el código `0xc0000142` (Turbopack no logra abrir un proceso), arráncalo desde PowerShell en lugar de Git Bash.

### S4 · Tablero del día (terminada el 2026-12-25)

Criterio cumplido: el aviso «ya está lista» se envía una sola vez. Tres llamadas simultáneas a `enviar-avisos` dejaron un solo envío con un intento; marcar «lista» dos veces o insertar la misma clave también deja un solo aviso (`supabase/tests/tablero.sql`).

- Migración `20261225010000_s4_tablero_y_avisos.sql`:
  - `visitas` (una por cita), `visita_eventos` (solo se agrega: disparadores bloquean editar, borrar y vaciar) y `avisos` (cola con `clave_unica`).
  - `recibir_mascota`, `avanzar_visita` (solo hacia adelante; el baño no pasa por corte; el peluquero mueve las suyas y no entrega; al entregar, la cita queda atendida).
  - `tomar_avisos` (con `skip locked`) y `marcar_aviso`, solo para `service_role`.
  - pg_cron: `enviar-avisos` cada minuto con `pg_net` (lee la dirección y la clave de Vault) y `limpieza-avisos` a los 90 días.
- Edge Function `supabase/functions/enviar-avisos`: plantilla de WhatsApp Cloud API si existen `WHATSAPP_TOKEN` y `WHATSAPP_PHONE_NUMBER_ID`; si no, «simulado» (D-28). Registra solo ids y códigos.
- `npm run configurar:local` también guarda en Vault `url_funciones` y `clave_servicio`.
- Panel:
  - `/panel/tablero`: por llegar, seis columnas por etapa, alertas de manejo, estado del aviso y enlace para avisar a mano. Se actualiza cada 10 segundos (D-26).
  - La agenda tiene el botón «Recibir» y muestra la etapa.
  - El panel llama a `enviar-avisos` al marcar «lista»; pg_cron reintenta si falla.
- CSP: `style-src-attr 'unsafe-inline'` para que las imágenes y el comparador funcionen en producción (D-27).
- Probado en el navegador: recibir, baño, secado, lista con aviso inmediato y entrega. Probado también el envío por pg_cron de punta a punta.
- Nota local: si agregas una Edge Function nueva, reinicia Supabase (`npx supabase stop` y `start`) para que la cargue.

### S5 · Carnet y vacunas (terminada el 2026-12-25)

Criterio cumplido: un enlace revocado deja de abrir. También dejan de abrir el enlace vencido y el reemplazado por uno nuevo (`supabase/tests/carnet.sql` y prueba en el navegador).

- Migración `20261225020000_s5_carnet_y_vacunas.sql`:
  - `vacunas` (con `proxima_en` para los recordatorios de S6), `pesos` y `enlaces_carnet` (solo el hash del token, vencimiento, revocación y conteo de aperturas).
  - Funciones del panel: `registrar_vacuna` (veterinaria y gerencia), `registrar_peso` (todo el equipo), `crear_enlace_carnet` y `revocar_enlaces_carnet` (recepción, gerencia y veterinaria).
  - `ver_carnet(secreto, ip, token)`: la única lectura pública. Devuelve mascota, vacunas, pesos y visitas, nunca datos del dueño.
- Panel: la ficha de la mascota tiene vacunas con su estado, gráfico de peso, formularios y la sección «Carnet para el dueño». El token se muestra una sola vez.
- Sitio: `/carnet/<token>` con el diseño del prototipo, sin indexar y sin enviar el enlace en `Referer`.
- Datos de ejemplo: vacunas, pesos y tres visitas pasadas de Nala.
- Pendiente para después: notas clínicas de consulta (`consultas`) y corregir una vacuna mal cargada.

### S6 · WhatsApp y recordatorios (terminada el 2026-12-25)

Criterio cumplido: una emergencia llega a una persona. Al escribir «emergencia», «veneno», «no respira» y otras palabras:

- el asistente responde con el teléfono y deja de responder;
- la conversación queda asignada a la guardia;
- el celular de guardia recibe un aviso, uno solo aunque el cliente insista;
- el panel muestra una franja roja en todas las pantallas.

Lo prueban `supabase/tests/whatsapp.sql`, el webhook firmado y el navegador.

- Migración `20261225030000_s6_whatsapp_y_recordatorios.sql`:
  - `conversaciones` y `mensajes_whatsapp` (con `wa_id` único: los reintentos de Meta no duplican). La recepción, la gerencia y la veterinaria las ven; el peluquero no.
  - `atender_mensaje`: menú (precios y horario desde la base, enlace para reservar, hablar con una persona), BAJA y ALTA para los recordatorios, y la emergencia. Se presenta como asistente automático y nunca da indicaciones médicas.
  - `recibir_whatsapp` (solo `service_role`), `probar_agente` (simulador con números ficticios), `responder_conversacion` (respeta la ventana de 24 horas), `tomar_conversacion` y `cerrar_conversacion`.
  - `programar_recordatorios` cada día a las 08:00: vacunas que vencen en 7 días y citas de mañana, una vez cada una.
  - `negocios.celular_guardia`, `perfil_guardia` y `sitio_url`; `duenos.recordatorios`; nuevos tipos de aviso.
- Edge Functions:
  - `whatsapp-webhook`: verificación de Meta (GET) y firma HMAC (POST); entrega cada mensaje a la base y dispara el envío.
  - `enviar-avisos`: plantillas por tipo (`mascota_lista`, `recordatorio_vacuna`, `recordatorio_cita`, `emergencia_guardia`) y texto libre para las respuestas.
- `npm run configurar:local` crea `supabase/functions/.env` con secretos locales al azar.
- Panel: «Mensajes» (bandeja con las emergencias primero, hilo, responder, atender, devolver al asistente) y «Probar el asistente».
- Para activar WhatsApp de verdad: cuenta de Meta, plantillas aprobadas y los secretos `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` y `NEGOCIO_SLUG` en las funciones.

### S7 · Cierre (terminada el 2026-12-25)

Criterio cumplido: restaurar un respaldo funciona. `npm run test:respaldo`:

1. respalda los datos;
2. recrea la base vacía solo con las migraciones;
3. restaura;
4. comprueba que las 29 tablas tengan las mismas filas y que esté la marca de la auditoría;
5. corre todas las pruebas de permisos sobre los datos restaurados.

También se entró al panel con las cuentas restauradas.

- `npm run test:humo`: páginas, cabeceras de seguridad, panel cerrado sin sesión y API cerrada para anon (23 comprobaciones).
- `npm run test:zap`: OWASP ZAP base contra producción local. 0 fallos; dos alertas anotadas en `scripts/zap-reglas.tsv` (D-35).
- Accesibilidad con axe-core (WCAG 2.2 AA): 0 fallas en el sitio, el acceso, el carnet y 10 pantallas del panel.
- `npm audit`: 0 vulnerabilidades.
- Cabeceras nuevas: `X-Frame-Options`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, y `worker-src` y `manifest-src` en la CSP.
- Manuales:
  - [Manual de uso](MANUAL.md): roles, un día normal, emergencias y un guion de demostración de 10 minutos.
  - [Despliegue](DESPLIEGUE.md): nube, WhatsApp, respaldo y restauración.

### E1 · Notas de consulta y vacunas anuladas (2026-12-30)

Mejora pedida por Anthony después de S7. Criterio cumplido: una nota no cambia después de 24 horas y una vacuna anulada deja de contar. Lo prueban `supabase/tests/consultas.sql` y el navegador.

- Migración `20261230000000_e1_consultas_y_vacunas_anuladas.sql`:
  - Tabla `consultas` con RLS: la leen veterinaria y gerencia. `registrar_consulta` (solo veterinaria; si viene de su cita de consulta, la deja atendida; una nota por cita) y `editar_consulta` (quien la escribió, 24 horas).
  - `vacunas.anulada_en`, `anulada_por` y `motivo_anulacion`; `anular_vacuna` (veterinaria y gerencia) cancela su recordatorio pendiente.
  - `ver_carnet` y `programar_recordatorios` ignoran las vacunas anuladas.
- Ficha de la mascota: sección «Notas de consulta», «Corregir nota» y «Anular» junto a cada vacuna (`mascotas/[id]/consultas.tsx`).
- Seed: nota de ejemplo de la consulta pasada de Nala.
- Las pruebas `carnet.sql` y `consultas.sql` usan la fecha de Ecuador: con `current_date` (UTC) fallaban de noche.
- Decisiones D-36 y D-37.

### E2 · Pantalla de auditoría (2026-12-31)

- `/panel/auditoria`, solo gerencia, en el menú. Filtros por fechas (últimos 7 días por defecto), tipo y persona; 50 por página.
- `src/lib/auditoria.ts`: nombres legibles de acciones, tablas, campos y valores. Precios y horario con valor anterior y nuevo; el resto, solo los campos.
- Sin migración: la política `auditoria_gerencia` existe desde S0. `auditoria.sql` ahora prueba que solo gerencia con segundo factor la lee.
- `test:humo` comprueba también que `/panel/auditoria` sin sesión manda al acceso.
- Decisión D-38.

### E3 · Pruebas automáticas del navegador (2026-12-31)

- `@playwright/test` con `playwright.config.ts` y la carpeta `e2e/`: seis recorridos que corren en orden contra `next start`:
  1. reserva en línea → aparece «Por confirmar» en la ficha;
  2. tablero: recibir, avanzar hasta «Lista» (con su aviso) y entregar;
  3. carnet: el enlace abre sin datos del dueño y, revocado, deja de abrir;
  4. nota de consulta: la veterinaria la escribe y corrige; recepción no la ve;
  5. emergencia en el simulador → franja roja en el panel;
  6. gerencia activa el segundo factor (código TOTP calculado en la prueba) y revisa la auditoría.
- `npm run test:e2e`. Necesita la base recién creada (`db reset` + `configurar:local`) y el build; la prueba 6 se salta si la gerencia ya tiene segundo factor.
- CI: trabajo nuevo `navegador`; si falla, sube el informe y las trazas por 7 días.
- `npm audit fix` cerró una alerta moderada de `minimatch` (dependencia de herramientas).

### E4 · Resumen de gerencia (2026-12-31)

- Inicio del panel (`/panel`), solo gerencia: cifras de los últimos 7 días y gráfico de citas atendidas por día (`src/components/panel/resumen-gerencia.tsx`). El gráfico tiene valores al pasar o enfocar, nombre accesible y tabla.
- Seed: 9 citas atendidas ficticias en los últimos 6 días para que la demo tenga datos. `tablero.sql` ahora toma una cita de Copete sin atender.
- La prueba 6 del navegador revisa también el resumen; con `CAPTURA=1` guarda la captura 24.
- Decisión D-39.
- `test:respaldo` vuelve a pasar con las 30 tablas (2026-12-31). Las pruebas de la base y del navegador suponen datos recién sembrados: después de `test:e2e`, corre `db reset` y `configurar:local` antes de `test:bd`.

## En curso 🔄

- Nada. Es un prototipo para presentar o vender: se prioriza avance funcional sobre perfección.

## Antes de producción 🔒

- [ ] Completar la [lista obligatoria de seguridad](ANTES-DE-PRODUCCION.md), incluido activar Dependabot. Sin ella no se cargan datos reales.

## Siguiente ⏭️

- Decidir el alcance comercial (web, web con agente o sistema con panel) y revisar las decisiones propuestas D-17 a D-39.
- Revisión de un abogado antes de usar datos reales (CUMPLIMIENTO.md y el aviso de privacidad, que sigue en borrador).
- Activar WhatsApp: cuenta de Meta, plantillas aprobadas y secretos ([Despliegue](DESPLIEGUE.md#3-whatsapp-meta)).
- Reemplazar los datos de ejemplo de S2 por los reales del primer cliente (D-20).
- Pendiente para la nube: configurar Turnstile real, SMTP (Resend) y el secreto del servidor en Vault y Vercel.
