# Decisiones de Trufa

Son **propuestas** hasta que Anthony las confirme. Al aprobar una, cambia su estado a «Aprobada» y anota la fecha. Vuelve al [README](../README.md).

| # | Decisión | Motivo | Estado |
|---|---|---|---|
| D-01 | Next.js + TypeScript para el sitio y el panel | Es el stack de GymOS: SEO, vista previa al compartir y un solo lenguaje | Aprobada 2026-12-24 |
| D-02 | Supabase sin backend propio | Autenticación, permisos, archivos y funciones en un mismo servicio | Aprobada 2026-12-24 |
| D-03 | `negocio_id` en todas las tablas desde el inicio | Añadirlo después obliga a migrar todo | Aprobada 2026-12-24 |
| D-04 | Las reglas críticas viven en PostgreSQL | Una validación solo en pantalla se puede saltar | Aprobada 2026-12-24 |
| D-05 | Agente de WhatsApp con menú y palabras clave | Predecible y de bajo costo; la IA se evalúa después | Aprobada 2026-12-24 |
| D-06 | Desarrollo en local; nube solo al mostrar o vender | El plan gratuito de Supabase permite 2 proyectos activos | Aprobada 2026-12-24 |
| D-07 | Trufa y Lomito comparten un solo código | Son el mismo negocio con otro diseño; mantener dos sistemas duplicaría cada arreglo | Aprobada 2026-12-24 |
| D-08 | El sistema se construye en este repositorio | Lomito queda como tema visual | Aprobada 2026-12-24 |
| D-09 | La IA queda apagada; se activa por escrito y con evaluación de impacto | Lo exige la norma ecuatoriana de IA de 2026 | Aprobada 2026-12-24 |
| D-10 | El modelo propone y el servidor ejecuta | Un mensaje malicioso no puede cambiar permisos ni datos | Aprobada 2026-12-24 |
| D-11 | Respaldo cifrado de 30 días fuera de Supabase | Las copias de Supabase no incluyen los archivos | Aprobada 2026-12-24 |
| D-12 | La gran escala se calcula antes de aceptar datos reales | Puede obligar a tener delegado y auditoría | Aprobada 2026-12-24 |
| D-13 | Si hay panel, el negocio es responsable y la empresa de Anthony, encargada | Cada parte sabe qué debe cumplir | Aprobada 2026-12-24 |
| D-14 | Vender por niveles: web, web con agente o sistema con panel | No todos los clientes necesitan el panel; el contrato y las obligaciones cambian con cada nivel | Aprobada 2026-12-24 |
| D-15 | Se construye hacia el nivel 3, con las fases S1 a S7 en orden | Los niveles 1 y 2 salen del mismo código desactivando módulos | Aprobada 2026-12-24 |
| D-16 | La auditoría se protege con disparadores, no solo con permisos | Los permisos no frenan a `service_role` ni a una función con permisos elevados | Aprobada 2026-12-24 |
| D-17 | Los contadores de acceso exigen un secreto del servidor guardado en Vault | Sin él, cualquiera con la clave pública podría bloquear la cuenta de otra persona | Aprobada 2026-12-24 |
| D-18 | Solo gerencia está obligada a usar dos pasos | Es el rol con acceso a usuarios, precios y reportes; recepción y profesionales entran rápido en el local. Se puede extender a veterinaria si sus consultas lo justifican | Aprobada 2026-12-24 |
| D-19 | Invitar, cambiar rol y desactivar se hacen solo con funciones; al desactivar se cierran las sesiones | Cada cambio de permisos queda auditado y nadie se cambia su propio rol | Aprobada 2026-12-24 |
| D-20 | S2 usa datos de ejemplo: precios del prototipo, recargo de mediano +$6/+15 min y grande +$12/+30 min, lunes a viernes de 09:00 a 18:00, sábado de 09:00 a 14:00 y domingo cerrado. La web no anuncia «urgencias 24 horas»: invita a escribir por WhatsApp | Es un prototipo; gerencia cambia todo desde el panel cuando el cliente responda | Aprobada 2026-12-24 (Anthony: «usa datos de ejemplo razonables») |
| D-21 | Un despliegue sirve el sitio de un solo negocio, elegido con `NEGOCIO_SLUG` | El sitio público no tiene sesión; el negocio no puede salir de un dato del navegador | Propuesta 2026-12-24 |
| D-22 | La demo trae dueños, mascotas y citas ficticios para hoy y mañana, y una peluquera sin cuenta («Andrea») | Al presentar, la agenda nunca está vacía y se ve el reparto entre dos peluqueros | Propuesta 2026-12-25 |
| D-23 | La reserva web queda «por confirmar»; el dueño se busca por celular y la web nunca cambia su nombre | Recepción confirma por WhatsApp; nadie puede sobrescribir los datos de otra persona escribiendo su número | Propuesta 2026-12-25 |
| D-24 | Turnos cada 30 minutos, desde 30 minutos después de ahora y hasta 30 días adelante. Límite: 5 reservas por hora por IP y 3 por día por celular | Valores razonables para el prototipo; se ajustan con el cliente | Propuesta 2026-12-25 |
| D-25 | El peluquero ve solo sus citas y ningún dato del dueño; recepción y gerencia agendan y cancelan (con motivo) | README, Roles: el peluquero necesita sus turnos y las notas de manejo, no el celular | Propuesta 2026-12-25 |
| D-26 | El tablero se actualiza pidiendo la página al servidor cada 10 segundos, no con Realtime | La sesión vive en cookies httpOnly (como GymOS); con Realtime el navegador necesitaría el token | Propuesta 2026-12-25 |
| D-27 | La CSP de producción permite atributos `style` (`style-src-attr 'unsafe-inline'`), no bloques `<style>` | `next/image` con `fill`, el comparador y las burbujas los usan; sin esto se rompen en producción | Propuesta 2026-12-25 |
| D-28 | Sin credenciales de WhatsApp, el aviso queda «simulado» y recepción tiene un enlace para avisar a mano | El flujo se puede mostrar completo sin una cuenta de Meta; al conectarla no cambia nada más | Propuesta 2026-12-25 |
| D-29 | El carnet se abre con un token de 32 bytes en la ruta `/carnet/<token>`, vence al año y crear uno nuevo revoca el anterior | Un solo enlace activo es fácil de explicar al dueño; la base guarda solo el hash y limita 60 aperturas cada 10 minutos por IP | Propuesta 2026-12-25 |
| D-30 | Registra vacunas la veterinaria o gerencia; el peso lo registra cualquiera del equipo; no se editan (se agrega una nueva) | La vacuna es un acto clínico; el peso se toma también al bañar. Las correcciones quedan para después del prototipo | Propuesta 2026-12-25 |
| D-31 | El agente es de menú y palabras clave, y su lógica vive en la base (`atender_mensaje`) | Regla 7 e IA.md: sin modelo. En la base se prueba con SQL y el webhook no decide nada | Propuesta 2026-12-25 |
| D-32 | El webhook de WhatsApp no pide JWT; verifica la firma `X-Hub-Signature-256` con el secreto de la app | Meta no puede mandar un JWT de Supabase; la firma HMAC es el control que Meta ofrece | Propuesta 2026-12-25 |
| D-33 | Una emergencia se detecta por palabras clave: el asistente da el teléfono, deja de responder, asigna la conversación a la guardia (`perfil_guardia`) y le avisa a `celular_guardia`, una vez por hora | «Una emergencia llega a una persona»: nunca queda esperando al menú | Propuesta 2026-12-25 |
| D-34 | El simulador del panel solo acepta números ficticios 593990000xxx | Sirve para presentar el agente sin cuenta de Meta y sin escribirle a nadie real | Propuesta 2026-12-25 |
| D-35 | No se envía `Cross-Origin-Embedder-Policy: require-corp`; ZAP lo marca como bajo y queda anotado | Rompería el iframe de Turnstile y las imágenes de otro origen; el aislamiento ya lo dan COOP, CORP y la CSP | Propuesta 2026-12-25 |
| D-36 | La nota de consulta la escribe solo la veterinaria; la corrige quien la escribió durante 24 horas y después queda cerrada (se agrega otra nota). La leen la veterinaria y la gerencia; recepción y peluquería no | Es historia clínica: lo escrito no se reescribe en silencio. La auditoría guarda qué campos cambiaron, nunca el texto | Propuesta 2026-12-30 |
| D-37 | Una vacuna mal cargada no se borra: se anula con motivo (veterinaria o gerencia). La anulada sale del carnet y de los recordatorios, y su recordatorio pendiente se cancela | Reemplaza el «no se editan» de D-30: se corrige sin perder el historial | Propuesta 2026-12-30 |
| D-38 | La pantalla de auditoría es solo para gerencia (con segundo factor), sin IP y con 50 registros por página. Las acciones del servicio de acceso (segundo factor, contraseña, bloqueo) se muestran con el nombre de la persona afectada | La IP es dato personal y no hace falta para revisar; la lectura ya estaba limitada por RLS desde S0 | Propuesta 2026-12-31 |
| D-39 | El resumen de gerencia cuenta los «ingresos» como la suma del precio calculado de las citas atendidas, no como cobros | El prototipo no tiene caja; el texto de la tarjeta lo dice. Cuando exista venta o caja (módulo futuro), la cifra sale de ahí | Propuesta 2026-12-31 |

## Preguntas para el primer cliente

Las respuestas pueden cambiar tablas o fases, así que conviene tenerlas antes de la S2.

- [ ] ¿Cuántos peluqueros y veterinarios atienden a la vez?
- [ ] ¿Qué duración real tiene cada servicio según tamaño y pelaje?
- [ ] ¿Atienden urgencias 24 horas? El prototipo lo anuncia y hay que confirmarlo.
- [ ] ¿Atienden gatos u otras especies?
- [ ] ¿Quién aprueba los textos de emergencia del agente?

## Pendientes generales

- [ ] Confirmar o reemplazar las fotos del prototipo sin licencia comprobada.
- [ ] Definir el nombre comercial y revisar que no esté registrado.
- [ ] Contrato y anticipo antes de cargar datos reales.
