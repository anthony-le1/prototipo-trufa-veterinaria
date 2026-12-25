-- Pruebas de S3 · Agenda y mascotas. Criterio: dos reservas del mismo turno, solo entra una.
-- Termina en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_rec uuid := '33333333-3333-3333-3333-333333333333';
  v_pel uuid := '44444444-4444-4444-4444-444444444444';
  v_vet uuid := '55555555-5555-5555-5555-555555555555';
  v_secreto text;
  v_fecha date;
  v_inicio timestamptz;
  v_bano uuid;
  v_caniche uuid;
  v_consulta uuid;
  v_unas uuid;
  v_prof_pel uuid;
  v_nala uuid;
  v_copete uuid;
  v_bruno uuid;
  v_cita uuid;
  v_cita2 uuid;
  v_filas bigint;
  v_total numeric;
  v_texto text;
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
begin
  select decrypted_secret into v_secreto from vault.decrypted_secrets where name = 'secreto_servidor';
  if v_secreto is null then
    v_secreto := encode(gen_random_bytes(24), 'hex');
    perform vault.create_secret(v_secreto, 'secreto_servidor');
  end if;

  -- Próximo día hábil sin feriado (a partir de pasado mañana), a las 10:00 de Ecuador
  select d into v_fecha
  from generate_series((now() at time zone 'America/Guayaquil')::date + 2,
                       (now() at time zone 'America/Guayaquil')::date + 12, interval '1 day') g,
       lateral (select g::date as d) x
  where extract(isodow from d) < 6
    and not exists (select 1 from excepciones_horario e where e.negocio_id = v_neg and e.fecha = d)
  order by d limit 1;
  v_inicio := (v_fecha + time '10:00') at time zone 'America/Guayaquil';

  select id into v_bano from servicios where negocio_id = v_neg and nombre = 'Baño';
  select id into v_caniche from servicios where negocio_id = v_neg and nombre = 'Caniche clásico';
  select id into v_consulta from servicios where negocio_id = v_neg and nombre = 'Consulta';
  select id into v_unas from extras where negocio_id = v_neg and nombre = 'Uñas';
  select id into v_prof_pel from profesionales where perfil_id = v_pel;
  select id into v_nala from mascotas where negocio_id = v_neg and nombre = 'Nala';
  select id into v_copete from mascotas where negocio_id = v_neg and nombre = 'Copete';
  select id into v_bruno from mascotas where negocio_id = v_neg and nombre = 'Bruno';

  -- 1. CRITERIO: con un solo profesional elegido, la segunda reserva del mismo turno no entra
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  v_cita := reservar_turno_panel(v_nala, v_bano, false, '{}', v_inicio, v_prof_pel);
  begin
    perform reservar_turno_panel(v_copete, v_bano, false, '{}', v_inicio, v_prof_pel);
    assert false, 'Entraron dos citas en el mismo turno del mismo profesional';
  exception when sqlstate 'P0001' then
    assert sqlerrm = 'turno_ocupado', 'Mensaje inesperado: ' || sqlerrm;
  end;
  -- Sin elegir profesional, la segunda va a la otra peluquera libre; la tercera ya no cabe
  v_cita2 := reservar_turno_panel(v_copete, v_bano, false, '{}', v_inicio);
  assert (select profesional_id from citas where id = v_cita2) <> v_prof_pel, 'No buscó otro profesional';
  begin
    perform reservar_turno_panel(v_bruno, v_bano, false, '{}', v_inicio);
    assert false, 'Entró una tercera cita sin peluqueros libres';
  exception when sqlstate 'P0001' then null;
  end;
  -- La misma mascota no puede estar en dos citas a la vez
  begin
    perform reservar_turno_panel(v_nala, v_consulta, false, '{}', v_inicio);
    assert false, 'Una mascota quedó en dos citas a la vez';
  exception when sqlstate 'P0001' then
    assert sqlerrm = 'mascota_ocupada', 'Mensaje inesperado: ' || sqlerrm;
  end;
  reset role;

  -- 2. La restricción de la base frena el cruce aunque alguien salte las funciones
  begin
    insert into citas (negocio_id, mascota_id, profesional_id, servicio_id, tamano, periodo,
      precio_servicio, total, origen)
    values (v_neg, v_bruno, v_prof_pel, v_bano, 'grande',
      tstzrange(v_inicio + interval '15 minutes', v_inicio + interval '45 minutes'), 1, 1, 'panel');
    assert false, 'La base aceptó un cruce directo';
  exception when exclusion_violation then null;
  end;

  -- 3. La web ya no ofrece ese turno (los dos peluqueros están ocupados) y exige el secreto
  set local role anon;
  select count(*) into v_filas from turnos_disponibles(v_secreto, 'trufa-demo', v_bano, 'pequeno', false, '{}', v_fecha)
  where inicio = v_inicio;
  assert v_filas = 0, 'La web ofrece un turno lleno';
  select count(*) into v_filas from turnos_disponibles(v_secreto, 'trufa-demo', v_bano, 'pequeno', false, '{}', v_fecha);
  assert v_filas > 5, 'La web no ofrece turnos en un día hábil: ' || v_filas;
  begin
    perform turnos_disponibles('falso', 'trufa-demo', v_bano, 'pequeno', false, '{}', v_fecha);
    assert false, 'turnos_disponibles responde sin el secreto';
  exception when insufficient_privilege then null;
  end;
  -- Domingo y Navidad: cerrado
  select count(*) into v_filas from turnos_disponibles(v_secreto, 'trufa-demo', v_bano, 'pequeno', false, '{}',
    (select d::date from generate_series(v_fecha, v_fecha + 6, interval '1 day') d where extract(isodow from d) = 7));
  assert v_filas = 0, 'Ofrece turnos en domingo';

  -- 4. Reserva web: el precio lo calcula la base. Caniche grande con nudos y uñas = $58
  select r.total, r.cita_id into v_total, v_cita from reservar_turno_web(v_secreto, '203.0.113.9', 'trufa-demo',
    v_caniche, 'grande', true, array[v_unas], v_inicio + interval '3 hours', 'Persona de prueba', '593990000999',
    'Toby', 'Caniche', 'v1-prueba') r;
  assert v_total = 58, 'Total calculado mal: ' || v_total;
  reset role;
  assert (select estado from citas where id = v_cita) = 'pendiente', 'La reserva web no queda pendiente';
  assert (select upper(periodo) - lower(periodo) from citas where id = v_cita) = interval '165 minutes',
    'Duración calculada mal';
  assert exists (select 1 from consentimientos c join duenos d on d.id = c.titular_id
                 where d.celular = '593990000999' and c.finalidad = 'aviso_reserva'), 'No guardó el aviso';
  -- El mismo celular no renombra al dueño existente
  set local role anon;
  perform reservar_turno_web(v_secreto, '203.0.113.9', 'trufa-demo', v_bano, 'pequeno', false, '{}',
    v_inicio + interval '6 hours', 'Otro nombre', '593990000999', 'Toby', null, 'v1-prueba');
  reset role;
  assert (select nombre from duenos where celular = '593990000999') = 'Persona de prueba', 'La web renombró a un dueño';
  assert (select count(*) from mascotas m join duenos d on d.id = m.dueno_id where d.celular = '593990000999') = 1,
    'Duplicó la mascota';
  -- Celular mal escrito
  set local role anon;
  begin
    perform reservar_turno_web(v_secreto, '203.0.113.9', 'trufa-demo', v_bano, 'pequeno', false, '{}',
      v_inicio + interval '6 hours', 'X', '0991234567', 'Y', null, 'v1-prueba');
    assert false, 'Aceptó un celular sin formato';
  exception when sqlstate '22023' then null;
  end;
  reset role;

  -- 5. La auditoría de citas no guarda datos personales
  select string_agg(detalle::text, ' ') into v_texto from auditoria where tabla = 'citas';
  assert v_texto not like '%593990000999%' and v_texto not like '%Persona de prueba%',
    'La auditoría de citas tiene datos personales';
  assert exists (select 1 from auditoria where tabla = 'citas' and registro_id = v_cita and accion = 'crear'),
    'La cita no quedó auditada';

  -- 6. Permisos por rol
  -- Recepción no escribe citas directo
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    update citas set total = 0 where id = v_cita;
    assert false, 'Recepción edita citas directo';
  exception when insufficient_privilege then null;
  end;
  begin
    perform cambiar_estado_cita(v_cita, 'cancelada', null);
    assert false, 'Cancela sin motivo';
  exception when sqlstate '22023' then null;
  end;
  perform cambiar_estado_cita(v_cita, 'cancelada', 'El dueño avisó');
  begin
    perform cambiar_estado_cita(v_cita, 'confirmada', null);
    assert false, 'Reabrió una cita cancelada';
  exception when sqlstate 'P0001' then null;
  end;
  reset role;

  -- El peluquero ve solo sus citas y ningún dueño; no reserva ni cancela
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_pel, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into v_filas from citas where profesional_id <> v_prof_pel;
  assert v_filas = 0, 'El peluquero ve citas ajenas';
  select count(*) into v_filas from duenos;
  assert v_filas = 0, 'El peluquero ve datos de dueños';
  select count(*) into v_filas from mascotas;
  assert v_filas >= 4, 'El peluquero no ve las mascotas';
  begin
    perform reservar_turno_panel(v_bruno, v_bano, false, '{}', v_inicio + interval '1 day');
    assert false, 'El peluquero reserva';
  exception when insufficient_privilege then null;
  end;
  select id into v_cita from citas where profesional_id = v_prof_pel and estado <> 'cancelada' limit 1;
  begin
    perform cambiar_estado_cita(v_cita, 'cancelada', 'No quiero');
    assert false, 'El peluquero cancela';
  exception when insufficient_privilege then null;
  end;
  perform cambiar_estado_cita(v_cita, 'atendida', null);
  reset role;

  -- La veterinaria no marca citas de otro profesional
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_vet, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform cambiar_estado_cita(v_cita2, 'no_asistio', null);
    assert false, 'La veterinaria cambia una cita ajena';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 7. Otro negocio no ve nada ni reserva con mascotas ajenas
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B (prueba)', 'negocio-b-agenda');
  insert into auth.users (id, email) values (v_ger_b, 'gerencia-b-agenda@example.com');
  insert into perfiles (id, negocio_id, nombre, correo, rol)
  values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia-b-agenda@example.com', 'gerencia');
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select (select count(*) from citas) + (select count(*) from mascotas) + (select count(*) from duenos)
    into v_filas;
  assert v_filas = 0, 'La gerencia de B ve datos de A';
  begin
    perform reservar_turno_panel(v_nala, v_bano, false, '{}', v_inicio + interval '1 day');
    assert false, 'La gerencia de B reserva con una mascota de A';
  exception when sqlstate 'P0002' then null;
  end;
  begin
    insert into mascotas (negocio_id, dueno_id, nombre, tamano)
    values (v_neg_b, (select dueno_id from mascotas where id = v_nala), 'Intrusa', 'pequeno');
    assert false, 'B crea una mascota con un dueño de A';
  exception when foreign_key_violation or not_null_violation then null;
  end;
  reset role;
end;
$$;

select 'ok: agenda';
rollback;
