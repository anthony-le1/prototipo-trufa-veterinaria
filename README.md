# Trufa

Sistema web para veterinarias con peluquería: **sitio público con reservas**, **tablero del día**, **carnet digital de la mascota** y **agente de WhatsApp**.

**Versión:** sencilla del rubro veterinario, con su propio dinamismo · la premium es [Olmo](https://github.com/anthony-le1/prototipo-olmo-veterinaria)

**Estado:** S0 cerrada · S1 · Acceso cerrada (login, dos pasos, invitación y auditoría) · S2 · Sitio y servicios · S3 · Agenda y mascotas · S4 · Tablero del día · S5 · Carnet y vacunas · S6 · WhatsApp y recordatorios · S7 · Cierre · E1 a E4 · Consultas, auditoría, pruebas del navegador y resumen · **Actualizado:** 2026-12-31

![Portada de Trufa](docs/portada.jpg)

**Stack:** Next.js (App Router) · TypeScript · Tailwind · shadcn/ui · Supabase (PostgreSQL, RLS, Auth, Storage, Realtime, Edge Functions) · Vercel

## Contenido

[Qué resuelve](#qué-resuelve) · [Pilares](#pilares) · [Diseño](#diseño) · [Arquitectura](#arquitectura) · [Tecnologías](#tecnologías) · [Módulos](#módulos) · [Roles](#roles) · [Modelo de datos](#modelo-de-datos) · [Seguridad](#seguridad-y-datos-personales) · [Costos](#ambientes-y-costos) · [Plan](#plan-de-construcción)

**En archivos aparte**

- [Base de datos](docs/BASE-DE-DATOS.md): tablas, reglas, permisos y funciones
- [Decisiones](docs/DECISIONES.md): qué se propone, por qué y qué falta preguntar
- [Seguridad](docs/SEGURIDAD.md): aislamiento, auditoría, respaldos e incidentes
- [Cumplimiento](docs/CUMPLIMIENTO.md): datos personales, obligaciones y lista previa a la primera venta
- [IA](docs/IA.md): qué puede hacer un modelo, qué no y qué exige activarlo
- [Contrato, borrador](docs/legal/CONTRATO-BORRADOR.md): para revisar con un abogado
- [CLAUDE.md](CLAUDE.md): reglas para trabajar en este repositorio
- [Prototipo](docs/PROTOTIPO.md): cómo abrirlo, manual de uso y créditos
- [Manual de uso](docs/MANUAL.md): qué hace cada rol y guion de demostración
- [Despliegue](docs/DESPLIEGUE.md): nube, WhatsApp, respaldo y restauración

**Alcance sin definir.** Puede venderse como página web, como web con agente de WhatsApp o como sistema con panel. Este README describe el alcance completo; los [niveles](docs/CUMPLIMIENTO.md) indican qué cambia.

## Qué resuelve

Las citas se anotan en papel, el dueño llama para saber si su mascota está lista y nadie recuerda qué vacuna toca.

**La regla que no se puede romper:** un peluquero o veterinario no atiende dos mascotas a la vez, y la duración depende del tamaño y del servicio.

## Pilares

1. **La duración es real.** Un baño de perro grande no ocupa lo mismo que uno pequeño.
2. **El dueño no tiene que llamar.** El tablero le avisa cuando su mascota está lista.
3. **Un solo sistema, dos diseños.** Trufa y [Lomito](https://github.com/anthony-le1/prototipo-lomito-peluqueria-canina) comparten datos y funciones; cambian los colores, las fotos y los textos.
4. **Listo para más de un cliente.** Toda tabla de negocio lleva `negocio_id`. Aunque se empiece con una sola peluquería, queda listo para vender el mismo sistema a otra.
5. **Nada se borra.** Los registros se desactivan o se anulan con motivo. La excepción es el derecho de eliminación de datos personales, que se anonimizan.

## Diseño

> El prototipo es la referencia visual. Esta sección describe cómo es hoy y se actualiza cuando algo cambie. Si no coinciden, manda lo que diga el [registro de cambios](#registro-de-cambios-de-diseño); si el cambio no está anotado, manda el prototipo.

![Animación de la portada de Trufa](docs/pantallas/animacion.gif)

El GIF va a 5 cuadros por segundo para que pese poco; en el prototipo el movimiento es fluido.

**Estilo:** Bento cálido. Bloques redondeados, rosa y vino. La protagonista es Nala: mira, parpadea y saca la lengua.

**Frase de portada:** Baño, corte y mucho mimo.

### Color

![Paleta de Trufa](docs/pantallas/paleta.svg)

| Nombre | Valor | Dónde se usa |
|---|---|---|
| `fondo` | `#F7F1EC` | Fondo general, leche |
| `crema` | `#F4E7D8` | Fondo de la portada |
| `tinta` | `#3D1220` | Vino: texto, botones y bloque oscuro |
| `tinta-2` | `#5A2134` | Vino claro para capas sobre el oscuro |
| `tinta-suave` | `#6E4F58` | Texto secundario |
| `rosa` | `#EA93B2` | Forma grande de la portada |
| `rubor` | `#F5DAE2` | Bloques claros y pestaña bajo el cursor |
| `arena` | `#EADFD3` | Bloques neutros y columnas del tablero |
| `frambuesa` | `#B5184C` | Título y huellas |
| `canela` | `#A9592A` | Detalles |
| `blanco` | `#FFFDFB` | Tarjetas y texto sobre vino |
| `borde-control` | `#957680` | Bordes de fichas y campos |

Contraste calculado con la fórmula de WCAG 2.2:

| Uso | Colores | Contraste | Resultado |
|---|---|---|---|
| Texto | `#3D1220` sobre `#F7F1EC` | 14,3:1 | Cumple para texto |
| Texto secundario | `#6E4F58` sobre `#F7F1EC` | 6,4:1 | Cumple para texto |
| Botón principal | `#FFFDFB` sobre `#3D1220` | 15,8:1 | Cumple para texto |
| Título sobre la crema | `#B5184C` sobre `#F4E7D8` | 5,3:1 | Cumple para texto |
| Borde de control | `#957680` sobre `#F7F1EC` | 3,6:1 | Cumple para controles |

### Tipografía

| Uso | Familia | Peso | Medida |
|---|---|---|---|
| Título de portada y logotipo | Caprasimo | 400 | `clamp(3rem, 6.5vw, 6.4rem)`, interlineado 0.98 |
| Títulos de bloque | Familjen Grotesk | 500 | Espaciado −0.03em, interlineado 1.02 |
| Texto | Figtree | 400 a 600 | `1rem`, interlineado 1.5 |

En el sistema se cargan con `next/font`, sin pedirlas a Google desde el navegador.

### Formas y espacios

| Elemento | Valor |
|---|---|
| Radio de bloques | 26 px; 22 px en celular |
| Botones | Píldora de 52 a 56 px de alto |
| Separación entre bloques | 12 px |
| Ancho máximo | 1440 px |
| Cabecera | 72 px, sobre la portada |
| Bordes | Casi no se usan: los bloques se separan por color |
| Cortes de pantalla | 1080, 860, 640 y 520 px |

### Portada

Texto a la izquierda y Nala a la derecha, sobre una mancha rosa. Tres botones con servicio y precio. Abajo, borde de espuma; alrededor, burbujas y huellas.

### Pantallas

| | |
|---|---|
| ![Inicio de Trufa](docs/pantallas/02-inicio.jpg)<br/>**Inicio.** Comparador, reserva, estado en vivo y accesos | ![Peluquería de Trufa](docs/pantallas/03-pelu.jpg)<br/>**Peluquería.** Elige corte, tamaño, pelaje y extras; el precio se calcula |
| ![Carnet de Trufa](docs/pantallas/04-carnet.jpg)<br/>**Carnet.** Vacunas, peso y visitas | ![Equipo de Trufa](docs/pantallas/05-equipo.jpg)<br/>**Equipo.** Tablero del día y avisos por WhatsApp |

### Componentes

| Componente | Cómo es |
|---|---|
| **Pestañas** | Píldoras; la activa va rellena con la tinta de la marca |
| **Bloque** | Rectángulo redondeado con un solo tema; foto completa o color plano |
| **Opciones** | Fichas de servicio, tamaño y hora: borde fino, relleno al elegir |
| **Tarjeta de corte** | Foto alta con nombre y descripción sobre degradado; marca de selección arriba |
| **Comparador** | Antes y después con tirador central; se arrastra o se usa con el teclado |
| **Barra de avance** | Cinco tramos que muestran en qué etapa está la mascota |
| **Tablero** | Cinco columnas; cada tarjeta tiene un solo botón con el siguiente paso |

### Movimiento

| Qué se mueve | Cuándo | Cómo | Técnica |
|---|---|---|---|
| **Entrada** | Al abrir | 4,35 s: Nala antes y después del baño, entre burbujas; «Así llega. Así sale.»; se puede saltar | CSS · `js/app.js` |
| **Nala** | Siempre | Respira, parpadea cada 2 a 5 s, ladea la cabeza y sigue el cursor | WebGL sobre una sola foto · `js/mascota-animada.js` |
| **Expresiones** | Al pasar por los botones o tocarla | Baño: ojos cerrados y espuma; corte: feliz; consulta: curiosa | WebGL |
| **Burbujas** | Siempre | Suben en 11 a 20 s y revientan al tocarlas; Nala se sacude | CSS + JS |
| **Formas de fondo** | Siempre | Cambian de contorno en ciclos de 15 y 19 s | CSS |
| **Huellas y espuma** | Siempre | Huellas en ciclo de 7 s; la espuma se mueve en 9 s | CSS |
| **Cambio de sección** | Al navegar | Sube 12 px y aparece en 0,55 s | CSS |

- **Curva:** `cubic-bezier(.22, 1, .36, 1)`: arranca rápido y frena suave.
- **Movimiento reducido:** sin entrada; Nala queda en su foto y las formas no se mueven.
- **Rendimiento:** la animación de la portada se detiene cuando sale de la pantalla.

### Agente de WhatsApp

| | |
|---|---|
| ![Trufa en celular](docs/pantallas/celular-portada.jpg) | ![Agente de WhatsApp de Trufa en celular](docs/pantallas/celular-whatsapp.jpg) |

- **Posición:** abajo a la derecha. No oscurece ni tapa la página; el mismo botón abre y cierra.
- **Botón:** círculo de 54 px, verde `#25D366`.
- **Ventana:** 304 × 448 px como máximo, radio de 18 px; en celular, 276 px de ancho.
- **Verde de WhatsApp** `#008069` en la cabecera y en los mensajes de la persona, con texto blanco.
- **Colores de la marca** en el resto: fondo `#FFFDFB`, texto `#3D1220`, mensajes del agente `#F7E6EB` y avisos urgentes `#9C2B3F`.
- **Contenido:** menú con opciones y chat con respuestas por palabras clave.

### Celular y accesibilidad

- Se usa completo en celular: las columnas se apilan y los botones conservan su tamaño.
- Todo se maneja con teclado, con foco visible.
- Ningún estado depende solo del color: lleva texto o glifo.
- Las animaciones decorativas no se anuncian a los lectores de pantalla.

### Cómo pasa el diseño al sistema

Estos son los valores del prototipo con los nombres que usa shadcn/ui. Van en `src/app/globals.css`:

```css
:root {
  --background: #F7F1EC;
  --foreground: #3D1220;
  --card: #FFFDFB;
  --card-foreground: #3D1220;
  --popover: #FFFDFB;
  --popover-foreground: #3D1220;
  --primary: #3D1220;
  --primary-foreground: #FFFDFB;
  --secondary: #F5DAE2;
  --secondary-foreground: #3D1220;
  --muted: #EADFD3;
  --muted-foreground: #6E4F58;
  --accent: #F5DAE2;
  --accent-foreground: #3D1220;
  --border: rgba(61, 18, 32, 0.16);
  --input: #957680;
  --ring: #3D1220;
  --radius: 26px;

  /* propios de la marca */
  --marca-crema: #F4E7D8;
  --marca-tinta-2: #5A2134;
  --marca-rosa: #EA93B2;
  --marca-frambuesa: #B5184C;
  --marca-canela: #A9592A;
}
```

- Cada componente usa estas variables; ningún color se escribe suelto. Así, cambiar un tono es cambiar una línea.
- Las animaciones en Canvas o WebGL se reutilizan como componentes de cliente que cargan después del texto. No hace falta otra librería.
- El panel no lleva animaciones de portada: ahí importa trabajar rápido.

### Qué se mantiene y qué puede cambiar

**Se mantiene**
- Nala animada con su propia foto: mismos rasgos, sin convertirla en caricatura.
- **El antes y el después siempre son del mismo perro.**
- Rosa, vino y frambuesa; en Lomito no se usa rosa.
- Un solo tema por bloque y esquinas de 26 px.

**Puede cambiar**
- Fotos, textos, precios y datos de ejemplo: hoy son ficticios.
- Nombre, logotipo y color de acento, cuando exista una marca real.
- Orden de las secciones y cantidad de módulos visibles, según lo que contrate el cliente.
- La posición de los bloques en Inicio, si las pruebas con usuarios lo piden.

### Registro de cambios de diseño

Cada cambio se anota aquí, con su captura actualizada en `docs/pantallas/`.

| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-12-24 | Se documenta el diseño del prototipo | Punto de partida |
| 2026-12-24 | Portada en tableta: [dos columnas en horizontal](docs/pantallas/tableta.jpg) y Nala más abajo en vertical | En tableta, los botones de la portada quedaban sobre el perro |
| 2026-12-24 | Panel: [acceso](docs/pantallas/06-panel-acceso.png) sobre crema con tarjeta blanca y [usuarios](docs/pantallas/07-panel-usuarios.png) con cabecera vino. Botones y campos en píldora de 44 px; sin animaciones | Primeras pantallas del sistema (S1) |
| 2026-12-24 | Sitio real en Next.js: [portada](docs/pantallas/08-sitio-portada.jpg) igual al prototipo y [calculadora de cortes](docs/pantallas/09-sitio-cortes.jpg) con precios del panel. Panel de [servicios](docs/pantallas/10-panel-servicios.jpg) y [horario](docs/pantallas/11-panel-horario.jpg). El mosaico de urgencias ya no dice «24 horas» | S2; la urgencia 24 h no está confirmada |
| 2026-12-25 | [Reserva en línea](docs/pantallas/12-reservar.jpg) con resumen fijo en vino y [confirmación](docs/pantallas/13-reserva-lista.jpg). Panel: [agenda por profesional](docs/pantallas/14-panel-agenda.jpg), [cita nueva](docs/pantallas/15-panel-nueva-cita.jpg) y [ficha de la mascota](docs/pantallas/16-panel-ficha.jpg). Las alergias y notas se marcan en crema | S3 |
| 2026-12-25 | [Tablero del día](docs/pantallas/17-panel-tablero.jpg): franja crema «por llegar», seis columnas en arena y la de «lista» en rubor | S4 |
| 2026-12-25 | [Carnet público](docs/pantallas/19-carnet-publico.jpg) igual al prototipo (rosa, blanco, arena y rubor) y [ficha con vacunas y peso](docs/pantallas/18-panel-ficha-salud.jpg) | S5 |
| 2026-12-25 | [Mensajes con emergencia](docs/pantallas/20-panel-mensajes-emergencia.jpg): franja roja en todo el panel; burbujas blancas del cliente, rubor del asistente y tinta del equipo. [Simulador](docs/pantallas/21-panel-probar-asistente.jpg) | S6 |
| 2026-12-30 | [Notas de consulta](docs/pantallas/22-panel-notas-consulta.jpg) en tarjetas rubor dentro de la ficha; la vacuna anulada se ve tachada y en gris | E1 |
| 2026-12-31 | [Auditoría](docs/pantallas/23-panel-auditoria.jpg): filtros en una tarjeta blanca y tabla blanca sobre arena; «Sistema o web» en gris | E2 |
| 2026-12-31 | [Resumen de gerencia](docs/pantallas/24-panel-resumen-gerencia.jpg): cuatro cifras blancas y barras frambuesa finas, con el valor al pasar o enfocar y una tabla | E4 |

## Arquitectura

```mermaid
flowchart LR
  subgraph Personas
    P0["Dueño de la mascota"]
    U0["Recepción"]
    U1["Peluquero"]
    U2["Veterinario"]
    U3["Gerencia"]
    W["Usuario de WhatsApp"]
  end
  subgraph Vercel["Vercel · Next.js"]
    SITIO["Sitio público<br/>Server Components"]
    PROXY["proxy.ts<br/>sesión y CSP"]
    PANEL["Panel privado<br/>TanStack Query"]
  end
  subgraph Supabase
    AUTH["Auth<br/>sesión y dos pasos"]
    DB[("PostgreSQL<br/>RLS, vistas web_*, funciones")]
    ST["Storage"]
    RTM["Realtime"]
    EFC["Edge Function<br/>solicitudes-web"]
    EFW["Edge Function<br/>whatsapp-webhook"]
    EFN["Edge Function<br/>enviar-avisos"]
    CRON["pg_cron"]
  end
  subgraph Terceros
    META["WhatsApp Cloud API"]
    RES["Resend"]
    TS["Turnstile"]
  end
  P0 --> SITIO
  U0 --> PROXY
  U1 --> PROXY
  U2 --> PROXY
  U3 --> PROXY
  W --> META --> EFW --> DB
  EFW --> META
  SITIO -->|solo vistas web_*| DB
  SITIO --> EFC --> DB
  EFC -->|verifica| TS
  PROXY --> PANEL
  PANEL --> AUTH
  PANEL -->|RLS y funciones| DB
  PANEL --> ST
  DB --> RTM --> PANEL
  CRON --> EFN
  DB --> EFN
  EFN --> META
  EFN --> RES
```

### Cómo se conecta cada pieza

| De | A | Por dónde | Protección |
|---|---|---|---|
| Sitio público | PostgreSQL | Vistas `web_*`, solo lectura | Sin costos ni datos personales |
| Sitio público | Edge Function `solicitudes-web` | Server Action: reservas, contactos y enlaces seguros | Turnstile, límite por IP y tokens que vencen |
| Panel | PostgreSQL | `supabase-js` con la sesión del usuario | RLS por negocio y por rol |
| Panel | Funciones SQL | `rpc()` | Validan rol, reglas y dejan auditoría |
| PostgreSQL | Panel | Realtime | Respeta las mismas políticas RLS |
| WhatsApp | Edge Function `whatsapp-webhook` | Webhook de Meta | Firma HMAC verificada |
| PostgreSQL | Edge Function `enviar-avisos` | Cola en tabla y `pg_cron` | Secreto en Vault; un aviso no se envía dos veces |
| GitHub | Vercel y Supabase | Integración continua | Migraciones versionadas; nada a mano en producción |

El tablero del día usa **Supabase Realtime** para que recepción vea avanzar cada mascota.

### Flujo principal

```mermaid
sequenceDiagram
  actor A as Recepción
  participant N as Next.js
  participant B as PostgreSQL
  participant E as enviar-avisos
  participant C as WhatsApp o correo
  A->>N: mueve la mascota a «lista»
  N->>N: valida los datos con Zod
  N->>B: avanzar_visita()
  B->>B: revisa permisos y reglas
  alt No cumple la regla
    B-->>N: error controlado
    N-->>A: explica qué pasó y ofrece otra opción
  else Todo correcto
    B-->>N: resultado
    Note over B: guarda y audita
    B->>E: aviso pendiente en la cola
    E->>C: envía una sola vez
  end
  Note over A,C: se encola un solo aviso · el dueño recibe «ya puedes recogerla»
```

## Tecnologías

| Necesidad | Herramienta | Por qué |
|---|---|---|
| Sitio y panel | Next.js + TypeScript | Un solo lenguaje, buen SEO y vista previa al compartir por WhatsApp |
| Estilos | Tailwind CSS + shadcn/ui | Los valores del [diseño](#cómo-pasa-el-diseño-al-sistema) pasan a variables del tema |
| Datos en el panel | supabase-js + TanStack Query | Caché, reintentos y estados de carga |
| Formularios | React Hook Form + Zod | La misma validación en el navegador y en el servidor |
| Base de datos | PostgreSQL en Supabase | Permisos por fila y restricciones que impiden cruces |
| Archivos | Supabase Storage | Buckets públicos y privados con enlaces temporales |
| Tareas | pg_cron + Edge Functions | Avisos y limpieza sin un servidor propio |
| Correo | Resend | Avisos y recuperación de contraseña |
| WhatsApp | WhatsApp Business Cloud API | Canal oficial; menú y palabras clave, sin IA al inicio |
| Pruebas | Node test, pgTAP y Playwright | Cálculos, permisos y flujos completos |

Se usan las mismas versiones mayores que GymOS para compartir código y no mantener dos formas de hacer lo mismo.

### Qué se reutiliza de GymOS

- Migración base: perfiles, permisos por rol, auditoría, consentimientos y límites de peticiones.
- `src/proxy.ts`: sesión, cabeceras y CSP con nonce.
- Acceso: bloqueo tras 3 intentos, dos pasos (TOTP) y recuperación de contraseña.
- Formulario de contacto con Turnstile y consentimiento.
- Agente de WhatsApp: `supabase/functions/_shared/agente.ts` y el webhook con firma verificada.
- Integración continua: lint, formato, tipos, build y auditoría de dependencias.

## Módulos

| Módulo | Qué hace | Fase |
|---|---|---|
| Reserva de baño, corte y consulta | Duración según tamaño, pelaje y extras | MVP |
| Mascotas y dueños | Ficha, alergias y notas de manejo | MVP |
| Tablero del día | Recibida, en baño, secado, corte y lista | MVP |
| Aviso «ya está lista» | WhatsApp o correo al terminar | MVP |
| Carnet digital | Vacunas, peso y visitas, con enlace | MVP |
| Consulta veterinaria | Motivo, tratamiento y receta | Fase 2 |
| Recordatorio de vacunas y baño | Aviso antes de la fecha | Fase 2 |
| Antes y después | Fotos de la visita, con permiso | Fase 2 |
| Venta de productos | Inventario y caja, reutilizados de GymOS | Futuro |

## Roles

| Rol | Alcance |
|---|---|
| **Dueño de la mascota** | Reserva sin cuenta y ve el carnet con un enlace seguro. |
| **Recepción** | Agenda, mascotas, avisos y cobro. |
| **Peluquero** | Sus turnos del día y las notas de manejo. |
| **Veterinario** | Consultas, vacunas, peso y recetas. |
| **Gerencia** | Servicios, precios, usuarios y reportes. |

## Modelo de datos

```mermaid
erDiagram
  negocios ||--o{ duenos : atiende
  duenos ||--|{ mascotas : tiene
  mascotas ||--o{ citas : agenda
  profesionales ||--o{ citas : atiende
  servicios ||--o{ citas : define
  servicios ||--|{ servicio_tamanos : ajusta
  citas ||--o{ cita_extras : suma
  extras ||--o{ cita_extras : incluye
  citas ||--o| visitas : inicia
  visitas ||--o{ visita_eventos : registra
  visitas ||--o{ visita_fotos : muestra
  mascotas ||--o{ vacunas : recibe
  mascotas ||--o{ pesos : controla
  citas ||--o| consultas : documenta
  mascotas ||--o{ enlaces_carnet : comparte
```

Las tablas comunes (perfiles, auditoría, consentimientos y conversaciones) y el detalle de campos están en [Base de datos](docs/BASE-DE-DATOS.md).

### Estados de `visitas`

```mermaid
stateDiagram-v2
  [*] --> recibida
  recibida --> bano
  bano --> secado
  secado --> corte
  secado --> lista : solo baño
  corte --> lista
  lista --> entregada : se avisa al dueño
  entregada --> [*]
```

## Seguridad y datos personales

**Acceso**
- Tres capas: `proxy.ts`, verificación en el servidor y RLS.
- Sin registro público: los usuarios entran por invitación. Bloqueo de 15 minutos tras 3 intentos y dos pasos para gerencia.
- Los secretos viven en Vercel y en Supabase, nunca en el repositorio ni en el navegador.

**Datos personales**
- Los datos de la mascota no son datos personales, pero los del dueño sí: el carnet compartido no muestra su celular ni su dirección.
- El enlace del carnet usa un token al azar, se puede revocar y en la base solo se guarda su hash.
- Las fotos del antes y después se publican solo con permiso del dueño.
- En emergencias, el agente deriva a una persona y **no da indicaciones médicas propias**: sus textos los debe aprobar un veterinario.
- Consentimiento separado por finalidad y sin marcar por defecto, según la Ley Orgánica de Protección de Datos Personales.

**Inteligencia artificial:** apagada por defecto. Se activa por escrito, después de evaluar riesgos.

El detalle está en [Seguridad](docs/SEGURIDAD.md), [Cumplimiento](docs/CUMPLIMIENTO.md) e [IA](docs/IA.md). Es una guía técnica, no asesoría legal.

## Ambientes y costos

| Servicio | Al inicio | Con cliente |
|---|---|---|
| Vercel | Hobby, solo para demostraciones | Pro, porque Hobby no admite uso comercial |
| Supabase | Local con Docker; nube gratis para la demo | Pro, desde $25 al mes |
| Resend | Plan gratuito | Según volumen |
| WhatsApp | Número de prueba de Meta | Meta cobra por mensaje; lo paga la peluquería |
| Dominio | Subdominio de Vercel | A nombre de la peluquería |

- **Supabase gratis permite 2 proyectos activos por cuenta y pausa los que pasan una semana sin uso.** Por eso se desarrolla en local y solo se sube a la nube el que se va a mostrar o vender. [Precios](https://supabase.com/pricing)
- **Desde el 1 de octubre de 2026, Meta también cobra las respuestas dentro de la ventana de 24 horas.** El agente debe responder en pocos mensajes y hay que incluir ese costo en la propuesta. [Precios de WhatsApp](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)

Precios revisados el 2026-12-24; confírmalos antes de cotizar.

## Estructura prevista

```text
src/
  app/(sitio)/            Sitio público
  app/panel/(privado)/    Panel, una carpeta por módulo
  components/             Interfaz compartida
  lib/                    Validaciones, fechas, dinero y clientes de Supabase
  proxy.ts                Sesión y cabeceras
supabase/
  migrations/             Cambios de la base, versionados
  functions/              solicitudes-web · whatsapp-webhook · enviar-avisos
  tests/                  Pruebas de permisos y reglas
docs/                     Esta documentación
```

El prototipo está en `docs/prototipo/` y queda como guía visual, igual que en GymOS.

## Plan de construcción

| Fase | Entrega | Se da por terminada cuando |
|---|---|---|
| S0 · Cimientos | Next.js, Supabase local, migración base, CI y cabeceras de seguridad | El proyecto compila y las políticas RLS pasan sus pruebas |
| S1 · Acceso | Login, dos pasos, roles, invitación de usuarios y auditoría | Un rol sin permiso no entra ni por la API |
| S2 · Sitio y servicios | Servicios, precios por tamaño y horario | El precio de la web sale del panel |
| S3 · Agenda y mascotas | Duración calculada, reserva en línea | Dos reservas del mismo turno: solo entra una |
| S4 · Tablero del día | Etapas en vivo y aviso de lista | El aviso se envía una sola vez |
| S5 · Carnet y vacunas | Enlace seguro, peso y visitas | Un enlace revocado deja de abrir |
| S6 · WhatsApp y recordatorios | Agente, vacunas y emergencias | Una emergencia llega a una persona |
| S7 · Cierre | Pruebas completas, OWASP ZAP, accesibilidad, respaldo y manuales | Restaurar un respaldo funciona |
| **Antes de producción** 🔒 | [Lista obligatoria de seguridad](docs/ANTES-DE-PRODUCCION.md) | Todas las casillas están marcadas, con fecha |

**S0 empezó el 2026-12-24** por pedido de Anthony; el avance está en [Estado](docs/ESTADO.md). Anthony pidió seguir con las demás fases, y **S0 a S7 quedaron terminadas como prototipo el 2026-12-25**. Antes de vender se revisan las decisiones propuestas en [Decisiones](docs/DECISIONES.md). Hasta entonces solo se usan datos ficticios.

**Fuera de la versión 1:** facturación electrónica, pagos en línea y aplicación móvil nativa.

## Ver el prototipo

```bash
cd docs/prototipo
python -m http.server 8000
```

Abre `http://localhost:8000`.

## Levantar el sistema en local

Necesita Node 24 y Docker Desktop abierto.

```bash
npm install
cp .env.example .env.local      # pega la anon key que muestra el paso siguiente
npx supabase start              # base local: API en :55521, Studio en :55523
npx supabase db reset           # migraciones y datos ficticios
npm run configurar:local        # secreto del servidor en Vault y en .env.local
npm run tipos:bd                # regenera src/types/database.ts
npm run dev                     # http://localhost:3006
npm run test:bd                 # pruebas de permisos y RLS
npm run test:respaldo           # respalda, recrea la base y restaura (borra los datos locales)
npm run test:humo               # con la app en marcha: páginas, cabeceras y API cerrada
npm run test:zap                # con npm run build && npm start: OWASP ZAP base
npm run test:e2e                # tras db reset, configurar:local y build: pruebas del navegador
```

Usuarios de prueba: `gerencia@`, `recepcion@`, `peluquero@` y `veterinario@trufa-demo.test`, todos con `Demo12345!`. Gerencia activa los dos pasos la primera vez. Los correos de invitación y recuperación llegan a Mailpit, en `http://127.0.0.1:55524`.

Cada prototipo usa puertos propios, así que pueden correr a la vez sin chocar con GymOS. El manual de uso está en [Prototipo](docs/PROTOTIPO.md).

---

Proyecto privado de Anthony L.
