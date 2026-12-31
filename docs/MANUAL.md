# Manual de uso del sistema

Vuelve al [README](../README.md). Explica qué hace cada persona del equipo en el panel y trae un guion para presentar el sistema. Para instalarlo en la nube, ver [Despliegue](DESPLIEGUE.md).

Todo lo que se ve en local son **datos ficticios**: los dueños se llaman «Demo» y sus celulares empiezan con 099 000 0.

## Entrar

1. Abre `/panel/acceso`, escribe tu correo y tu contraseña y espera a que pase la casilla de seguridad.
2. Gerencia pide además el código de seis dígitos de su aplicación de autenticación.
3. Tras 3 intentos fallidos, la cuenta se bloquea 15 minutos. Tras 30 minutos sin uso, la sesión se cierra sola.
4. ¿Olvidaste la contraseña? Usa «¿Olvidaste tu contraseña?»: el enlace llega al correo.

## Qué hace cada rol

| Pantalla | Recepción | Peluquería | Veterinaria | Gerencia |
|---|---|---|---|---|
| Tablero del día | Recibe, mueve y entrega | Mueve sus visitas, no entrega | Mueve sus visitas, no entrega | Todo |
| Agenda | Agenda, confirma y cancela | Ve solo sus citas | Ve la agenda; marca atendida o no asistió en las suyas | Todo |
| Mascotas (ficha) | Crea y edita; ve al dueño | Edita la ficha; no ve al dueño | Edita; registra y anula vacunas | Todo; anula vacunas |
| Notas de consulta | No las ve | No las ve | Escribe y corrige las suyas (24 horas) | Las lee |
| Peso | Registra | Registra | Registra | Registra |
| Carnet para el dueño | Crea y revoca enlaces | No | Crea y revoca | Crea y revoca |
| Mensajes (WhatsApp) | Atiende y responde | No | Atiende y responde | Todo |
| Servicios, precios y horario | Ve | Ve | Ve | Edita |
| Usuarios | No | No | No | Invita, cambia roles y desactiva |
| Auditoría | No | No | No | La lee y filtra |

## Un día normal

**Al llegar la mascota.** En el **Tablero**, la franja «Por llegar» muestra las citas del día. Pulsa **Recibir**: la visita pasa a «Recibida» y la cita queda confirmada. También se puede recibir desde la **Agenda**.

**Durante el servicio.** Cada tarjeta tiene un botón con el paso siguiente: *Al baño → A secado → A corte → ¡Lista! → Entregar*. El baño no pasa por corte. Las alergias y las notas de manejo se ven en crema dentro de la tarjeta. El tablero se actualiza solo cada 10 segundos.

**Cuando está lista.** Al pulsar **¡Lista!**, el sistema avisa al dueño por WhatsApp **una sola vez**, aunque alguien lo pulse dos veces. Recepción ve el estado del aviso en la tarjeta. Si WhatsApp no está conectado, aparece «Aviso registrado» y el enlace **Avisar por WhatsApp** abre el chat con el mensaje escrito.

**Al entregar.** Recepción pulsa **Entregar** y la cita queda como atendida. Esa visita aparece en el carnet.

## Agenda y reservas

- **Nueva cita:** elige la mascota (o créala), el servicio, los extras y un horario libre. El precio y la duración salen de la tabla de precios según el tamaño. El sistema asigna a quien esté libre y nunca cruza dos turnos.
- **Reserva en línea:** el dueño reserva en `/reservar` sin crear cuenta. Su cita llega como «Por confirmar».
- **Cancelar** pide un motivo. Una cita cancelada o atendida ya no cambia.

## Ficha, vacunas y carnet

En **Mascotas**, abre la ficha:

- **Vacunas y desparasitación:** la veterinaria registra la dosis, la fecha y la próxima dosis. El estado se calcula solo: *Al día*, *Por vencer* (menos de 30 días) o *Vencida*.
- **Vacuna mal cargada:** pulsa **Anular** junto a la vacuna y escribe el motivo. No se borra: queda tachada en la ficha y deja de salir en el carnet y en los recordatorios. Si hacía falta, registra la correcta.
- **Notas de consulta** (solo veterinaria y gerencia las ven): la veterinaria abre **Nueva nota de consulta**, elige la cita si la hay y escribe el motivo, los hallazgos, el diagnóstico y el tratamiento. Al guardarla, la cita queda atendida. Puede **corregir** su nota durante 24 horas; después queda cerrada y, si hace falta, se agrega otra nota.
- **Peso:** cualquiera del equipo lo registra; el gráfico muestra los últimos 12.
- **Carnet para el dueño:** pulsa **Crear enlace**, copia el enlace y envíalo al dueño. **Solo se muestra una vez.** El carnet enseña vacunas, peso y visitas, nunca el celular ni el nombre del dueño. Si el enlace se comparte por error, pulsa **Revocar enlace**: deja de abrir en ese momento. Crear uno nuevo también anula el anterior.

## Mensajes de WhatsApp

El asistente es **automático y de menú; no usa inteligencia artificial**. Responde precios, horario y el enlace para reservar, y siempre ofrece hablar con una persona.

- **Bandeja:** en **Mensajes**, las emergencias van primero, luego las conversaciones «Con una persona».
- **Responder:** escribe en el cuadro y pulsa **Enviar**. WhatsApp solo permite responder libremente durante las 24 horas siguientes al último mensaje del cliente.
- **Atender yo** te asigna la conversación. **Devolver al asistente** la cierra y el menú vuelve a responder.
- El dueño que escribe **BAJA** deja de recibir recordatorios; con **ALTA** vuelve a recibirlos.

### Emergencias

Si el cliente escribe «emergencia», «veneno», «no respira», «convulsiona» o palabras parecidas:

1. El asistente responde al instante con el teléfono de la clínica y **deja de responder**.
2. La conversación queda asignada a la persona de guardia y el celular de guardia recibe un aviso.
3. **Todo el panel muestra una franja roja** hasta que alguien la atienda.

Quien esté de turno abre la franja, responde o llama, y al terminar pulsa **Devolver al asistente**.

### Probar el asistente

**Mensajes → Probar el asistente** (recepción y gerencia) deja escribir como si fueras un cliente con números ficticios. El mensaje sigue el mismo camino que uno real.

## Recordatorios automáticos

Cada día a las 08:00 se envía un recordatorio por cada vacuna que vence en los próximos 7 días y por cada cita del día siguiente. Cada uno sale una sola vez.

## Gerencia

- **Servicios:** precio base, duración, recargo por tamaño y por nudos, extras y qué se ve en la web. El cambio se ve en el sitio al instante y queda en la auditoría.
- **Horario:** días, horas y feriados. La reserva en línea solo ofrece horarios dentro del horario.
- **Usuarios:** invita por correo, cambia el rol o desactiva a quien deja el equipo, el mismo día.
- **Resumen del inicio:** gerencia ve los últimos 7 días: citas atendidas (con canceladas y reservas por la web), ingresos según el precio de esas citas, avisos al dueño y vacunas por vencer en 30 días, más un gráfico de citas atendidas por día. **Ver como tabla** muestra los mismos números.
- **Auditoría:** quién hizo qué y cuándo, filtrado por fechas, por tipo (precios, citas, accesos…) y por persona. En los precios y el horario muestra el valor anterior y el nuevo; en mascotas, dueños y notas solo qué campos cambiaron, nunca el contenido. Nada se puede editar ni borrar.

## Guion de demostración (10 minutos)

1. **Sitio** (`/`): portada, el comparador de antes y después, la calculadora de cortes.
2. **Reserva** (`/reservar`): elige «Baño», tamaño mediano, un horario, y reserva con un nombre de prueba.
3. **Panel como recepción**: la reserva aparece en la Agenda como «Por confirmar»; confírmala.
4. **Tablero**: recibe a Nala, avanza hasta «¡Lista!» y muestra el aviso. Entrégala.
5. **Ficha de Nala**: vacunas con su estado y peso. Crea el enlace del carnet y ábrelo en otra pestaña. Revócalo y recarga: «Enlace no disponible».
6. **Probar el asistente**: escribe «hola», luego «1», y después «emergencia, mi perro comió veneno». Muestra la franja roja y responde desde Mensajes.
7. **Gerencia** (con su código de dos pasos): sube el precio del baño y muestra el cambio en el sitio y en la auditoría.
