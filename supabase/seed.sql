-- Seed de DESARROLLO con datos ficticios. Nunca cargar datos reales aquí.
-- Se ejecuta con `npx supabase db reset`. Contraseña de todos los usuarios: Demo12345!

insert into negocios (id, nombre, slug, razon_social, ruc, color_primario, direccion, whatsapp, correo)
values (
  '11111111-1111-1111-1111-111111111111', 'Trufa Demo', 'trufa-demo', 'Trufa Demo S.A. (ficticio)', '1790000000001',
  '#3D1220',
  'Av. Ejemplo N10-20, Quito (ficticia)', '593990000000', 'contacto@trufa-demo.test'
);

insert into negocio_modulos (negocio_id, modulo_codigo)
select '11111111-1111-1111-1111-111111111111', codigo from modulos;

-- Un usuario por rol: <rol>@trufa-demo.test. Gerencia debe activar los dos pasos al entrar.
do $$
declare
  u record;
begin
  for u in
    select * from (values
      ('22222222-2222-2222-2222-222222222222'::uuid, 'gerencia', 'Gerencia Demo'),
      ('33333333-3333-3333-3333-333333333333'::uuid, 'recepcion', 'Recepción Demo'),
      ('44444444-4444-4444-4444-444444444444'::uuid, 'peluquero', 'Peluquería Demo'),
      ('55555555-5555-5555-5555-555555555555'::uuid, 'veterinario', 'Veterinaria Demo')
    ) as t (id, rol, nombre)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated',
      u.rol || '@trufa-demo.test', crypt('Demo12345!', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
    );
    insert into auth.identities (
      id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at
    ) values (
      gen_random_uuid(), u.id, u.id::text,
      jsonb_build_object('sub', u.id, 'email', u.rol || '@trufa-demo.test', 'email_verified', true),
      'email', now(), now(), now()
    );
    insert into perfiles (id, negocio_id, nombre, correo, rol)
    values (u.id, '11111111-1111-1111-1111-111111111111', u.nombre, u.rol || '@trufa-demo.test', u.rol);
  end loop;
end $$;

-- Servicios, precios y horario de EJEMPLO (sacados del prototipo; se confirman con el cliente).
-- Recargo por tamaño: mediano +$6 y +15 min, grande +$12 y +30 min. La consulta no tiene recargo.
do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  s record;
  v_id uuid;
begin
  for s in
    select * from (values
      ('Baño', 'bano', 'Champú suave, secado y perfume.', 18, 60, 0, 0, 'tinas', true, 1),
      ('Baño y corte', 'corte', 'Baño completo y corte a tijera o máquina.', 28, 90, 8, 25, 'salon', true, 2),
      ('Consulta', 'consulta', 'Revisión general con veterinaria.', 25, 30, 0, 0, 'revision', true, 3),
      ('Caniche clásico', 'corte', 'Copete alto, hocico limpio y orejas largas.', 34, 100, 8, 25, 'caniche', false, 4),
      ('Redondo', 'corte', 'Cabeza en globo, ideal para bichón.', 32, 90, 8, 25, 'bichon', false, 5),
      ('Cachorro', 'corte', 'Todo a un mismo largo, fácil de cepillar.', 28, 75, 8, 25, 'cachorro', false, 6)
    ) as t (nombre, tipo, descripcion, precio, minutos, rec_nudos, min_nudos, imagen, portada, orden)
  loop
    insert into servicios (negocio_id, nombre, tipo, descripcion, precio_base, duracion_min,
      recargo_nudos, minutos_nudos, imagen, en_portada, orden)
    values (v_neg, s.nombre, s.tipo, s.descripcion, s.precio, s.minutos,
      s.rec_nudos, s.min_nudos, s.imagen, s.portada, s.orden)
    returning id into v_id;

    insert into servicio_tamanos (negocio_id, servicio_id, tamano, recargo, minutos_extra)
    select v_neg, v_id, t.tamano,
      case when s.tipo = 'consulta' then 0 else t.recargo end,
      case when s.tipo = 'consulta' then 0 else t.minutos end
    from (values ('pequeno', 0, 0), ('mediano', 6, 15), ('grande', 12, 30)) as t (tamano, recargo, minutos);
  end loop;

  insert into extras (negocio_id, nombre, precio, minutos, orden) values
    (v_neg, 'Uñas', 4, 10, 1), (v_neg, 'Oídos', 3, 5, 2), (v_neg, 'Dientes', 6, 10, 3);

  -- Lunes a viernes 09:00 a 18:00, sábado 09:00 a 14:00, domingo cerrado
  insert into horario_atencion (negocio_id, dia_semana, cerrado, abre, cierra)
  select v_neg, d, d = 7,
    case when d < 7 then time '09:00' end,
    case when d < 6 then time '18:00' when d = 6 then time '14:00' end
  from generate_series(1, 7) d;

  insert into excepciones_horario (negocio_id, fecha, motivo) values
    (v_neg, '2026-12-25', 'Navidad'), (v_neg, '2027-01-01', 'Año Nuevo');
end $$;

-- S3: profesionales, dueños, mascotas y citas FICTICIOS para la demo (D-22).
-- Las citas se crean para hoy y mañana, así la agenda nunca está vacía al presentar.
do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_hoy date := (now() at time zone 'America/Guayaquil')::date;
  v_pelu uuid; v_pelu2 uuid; v_vet uuid;
  v_carla uuid; v_luis uuid; v_maria uuid;
  v_nala uuid; v_copete uuid; v_bruno uuid; v_pelusa uuid;
  c record;
  v_cot record;
begin
  insert into profesionales (negocio_id, perfil_id, nombre, tipo, orden) values
    (v_neg, '44444444-4444-4444-4444-444444444444', 'Peluquero Demo', 'peluquero', 1) returning id into v_pelu;
  insert into profesionales (negocio_id, nombre, tipo, orden) values
    (v_neg, 'Andrea (sin cuenta)', 'peluquero', 2) returning id into v_pelu2;
  insert into profesionales (negocio_id, perfil_id, nombre, tipo, orden) values
    (v_neg, '55555555-5555-5555-5555-555555555555', 'Veterinaria Demo', 'veterinario', 1) returning id into v_vet;

  insert into duenos (negocio_id, nombre, celular) values (v_neg, 'Carla Demo', '593990000101') returning id into v_carla;
  insert into duenos (negocio_id, nombre, celular, correo) values (v_neg, 'Luis Demo', '593990000102', 'luis@ejemplo.test') returning id into v_luis;
  insert into duenos (negocio_id, nombre, celular) values (v_neg, 'María Demo', '593990000103') returning id into v_maria;

  insert into mascotas (negocio_id, dueno_id, nombre, raza, tamano, nacimiento, notas_manejo)
    values (v_neg, v_carla, 'Nala', 'Shih tzu', 'pequeno', '2022-03-10', 'Le asusta el secador: usarlo en tibio y lejos.') returning id into v_nala;
  insert into mascotas (negocio_id, dueno_id, nombre, raza, tamano, alergias)
    values (v_neg, v_luis, 'Copete', 'Caniche', 'mediano', 'Champú con avena') returning id into v_copete;
  insert into mascotas (negocio_id, dueno_id, nombre, raza, tamano, nacimiento)
    values (v_neg, v_maria, 'Bruno', 'Labrador', 'grande', '2019-08-01') returning id into v_bruno;
  insert into mascotas (negocio_id, dueno_id, nombre, raza, tamano)
    values (v_neg, v_maria, 'Pelusa', 'Bichón', 'pequeno') returning id into v_pelusa;

  for c in
    select * from (values
      (v_nala, 'Baño', v_pelu, 0, '09:00'::time, 'confirmada', 'panel', false),
      (v_copete, 'Caniche clásico', v_pelu2, 0, '10:30'::time, 'confirmada', 'panel', true),
      (v_bruno, 'Consulta', v_vet, 0, '11:00'::time, 'confirmada', 'panel', false),
      (v_pelusa, 'Redondo', v_pelu, 1, '09:30'::time, 'pendiente', 'web', false)
    ) as t (mascota, servicio, profesional, dia, hora, estado, origen, nudos)
  loop
    select * into v_cot from cotizar_cita(v_neg,
      (select id from servicios where negocio_id = v_neg and nombre = c.servicio),
      (select tamano from mascotas where id = c.mascota), c.nudos, '{}');
    insert into citas (negocio_id, mascota_id, profesional_id, servicio_id, tamano, nudos, periodo,
      precio_servicio, total, estado, origen)
    select v_neg, c.mascota, c.profesional, s.id, m.tamano, c.nudos,
      tstzrange(((v_hoy + c.dia) + c.hora) at time zone 'America/Guayaquil',
                ((v_hoy + c.dia) + c.hora) at time zone 'America/Guayaquil' + make_interval(mins => v_cot.minutos)),
      v_cot.precio_servicio, v_cot.total, c.estado, c.origen
    from servicios s, mascotas m
    where s.negocio_id = v_neg and s.nombre = c.servicio and m.id = c.mascota;
  end loop;
end $$;

-- S5: historial FICTICIO de Nala para mostrar el carnet: visitas pasadas, vacunas y pesos.
-- El enlace del carnet no va aquí: se crea desde la ficha y el token se muestra una sola vez.
do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_hoy date := (now() at time zone 'America/Guayaquil')::date;
  v_nala uuid := (select id from mascotas where negocio_id = v_neg and nombre = 'Nala');
  v_vet uuid := (select id from profesionales where negocio_id = v_neg and tipo = 'veterinario' limit 1);
  v_pelu uuid := (select id from profesionales where negocio_id = v_neg and nombre = 'Peluquero Demo');
  c record;
  v_cot record;
begin
  for c in
    select * from (values ('Consulta', v_vet, -34), ('Baño', v_pelu, -62), ('Baño y corte', v_pelu, -95))
      as t (servicio, profesional, dia)
  loop
    select * into v_cot from cotizar_cita(v_neg,
      (select id from servicios where negocio_id = v_neg and nombre = c.servicio), 'pequeno', false, '{}');
    insert into citas (negocio_id, mascota_id, profesional_id, servicio_id, tamano, nudos, periodo,
      precio_servicio, total, estado, origen)
    select v_neg, v_nala, c.profesional, s.id, 'pequeno', false,
      tstzrange(((v_hoy + c.dia) + time '10:00') at time zone 'America/Guayaquil',
                ((v_hoy + c.dia) + time '10:00') at time zone 'America/Guayaquil' + make_interval(mins => v_cot.minutos)),
      v_cot.precio_servicio, v_cot.total, 'atendida', 'panel'
    from servicios s where s.negocio_id = v_neg and s.nombre = c.servicio;
  end loop;

  insert into vacunas (negocio_id, mascota_id, tipo, nombre, aplicada_en, proxima_en, lote, veterinario_id) values
    (v_neg, v_nala, 'vacuna', 'Séxtuple', v_hoy - 347, v_hoy + 18, 'SX-2026-01', v_vet),
    (v_neg, v_nala, 'vacuna', 'Antirrábica', v_hoy - 173, v_hoy + 192, 'AR-2026-07', v_vet),
    (v_neg, v_nala, 'vacuna', 'Tos de las perreras', v_hoy - 225, v_hoy + 140, null, v_vet),
    (v_neg, v_nala, 'desparasitacion', 'Desparasitación', v_hoy - 43, v_hoy + 47, null, v_vet);

  insert into pesos (negocio_id, mascota_id, kg, registrado_en)
  select v_neg, v_nala, kg, v_hoy - dias
  from (values (5.8, 150), (5.9, 120), (6.1, 95), (6.2, 62), (6.3, 34), (6.4, 0)) as t (kg, dias);
end $$;

-- S6: guardia de emergencias y dirección del sitio (FICTICIOS), y una conversación de ejemplo.
-- La conversación entra por el mismo camino que un mensaje real (atender_mensaje).
update negocios
set celular_guardia = '593990000099',
    perfil_guardia = '33333333-3333-3333-3333-333333333333',
    sitio_url = 'http://localhost:3006'
where id = '11111111-1111-1111-1111-111111111111';

select atender_mensaje('11111111-1111-1111-1111-111111111111', '593990000102', 'Hola, ¿cuánto cuesta el baño?', 'seed:1');
select atender_mensaje('11111111-1111-1111-1111-111111111111', '593990000102', '1', 'seed:2');
-- Los avisos de ejemplo quedan como simulados para no enviarse al levantar la demo
update avisos set estado = 'simulado', enviado_en = now() where tipo = 'respuesta';

-- E1: nota de consulta FICTICIA de la consulta pasada de Nala
insert into consultas (negocio_id, mascota_id, cita_id, veterinario_id, fecha, motivo, hallazgos, diagnostico,
  tratamiento, creado_en)
select c.negocio_id, c.mascota_id, c.id, c.profesional_id, (lower(c.periodo) at time zone 'America/Guayaquil')::date,
  'Control anual y picazón en las orejas',
  'Buen estado general. Temperatura 38,5 °C. Cerumen oscuro en el oído izquierdo, sin dolor.',
  'Otitis externa leve',
  'Limpieza de oídos cada 3 días por 2 semanas. Control en 15 días si sigue rascándose.',
  lower(c.periodo)
from citas c join servicios s on s.id = c.servicio_id and s.tipo = 'consulta'
join mascotas m on m.id = c.mascota_id and m.nombre = 'Nala'
where c.negocio_id = '11111111-1111-1111-1111-111111111111' and c.estado = 'atendida';

-- E4: citas atendidas FICTICIAS de los últimos días, para que el resumen de gerencia tenga datos
do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_hoy date := (now() at time zone 'America/Guayaquil')::date;
  v_pelu uuid := (select id from profesionales where negocio_id = v_neg and nombre = 'Peluquero Demo');
  v_vet uuid := (select id from profesionales where negocio_id = v_neg and tipo = 'veterinario' limit 1);
  c record;
  v_cot record;
begin
  for c in
    select * from (values
      ('Copete', 'Baño', v_pelu, -1, time '09:00'), ('Bruno', 'Consulta', v_vet, -1, time '11:00'),
      ('Pelusa', 'Baño y corte', v_pelu, -2, time '10:00'), ('Copete', 'Consulta', v_vet, -3, time '15:00'),
      ('Bruno', 'Baño', v_pelu, -4, time '09:30'), ('Pelusa', 'Baño', v_pelu, -4, time '14:00'),
      ('Nala', 'Baño', v_pelu, -5, time '10:30'), ('Bruno', 'Baño y corte', v_pelu, -6, time '09:00'),
      ('Copete', 'Baño', v_pelu, -6, time '15:00'))
      as t (mascota, servicio, profesional, dia, hora)
  loop
    select * into v_cot from cotizar_cita(v_neg,
      (select id from servicios where negocio_id = v_neg and nombre = c.servicio),
      (select tamano from mascotas where negocio_id = v_neg and nombre = c.mascota), false, '{}');
    insert into citas (negocio_id, mascota_id, profesional_id, servicio_id, tamano, nudos, periodo,
      precio_servicio, total, estado, origen)
    select v_neg, m.id, c.profesional, s.id, m.tamano, false,
      tstzrange(((v_hoy + c.dia) + c.hora) at time zone 'America/Guayaquil',
                ((v_hoy + c.dia) + c.hora) at time zone 'America/Guayaquil' + make_interval(mins => v_cot.minutos)),
      v_cot.precio_servicio, v_cot.total, 'atendida', 'panel'
    from servicios s, mascotas m
    where s.negocio_id = v_neg and s.nombre = c.servicio and m.negocio_id = v_neg and m.nombre = c.mascota;
  end loop;
end $$;
