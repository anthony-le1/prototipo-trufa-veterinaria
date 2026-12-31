-- Pruebas de S4 · Tablero del día. Criterio: el aviso «ya está lista» se envía una sola vez.
-- Termina en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_rec uuid := '33333333-3333-3333-3333-333333333333';
  v_pel uuid := '44444444-4444-4444-4444-444444444444';
  v_cita_nala uuid;
  v_cita_copete uuid;
  v_visita uuid;
  v_visita_copete uuid;
  v_r jsonb;
  v_filas bigint;
  v_aviso uuid;
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
begin
  select c.id into v_cita_nala from citas c join mascotas m on m.id = c.mascota_id
  where m.nombre = 'Nala' and c.negocio_id = v_neg and c.estado <> 'atendida';
  select c.id into v_cita_copete from citas c join mascotas m on m.id = c.mascota_id
  where m.nombre = 'Copete' and c.negocio_id = v_neg and c.estado <> 'atendida';

  -- 1. Recepción recibe; una cita no se recibe dos veces
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  v_visita := recibir_mascota(v_cita_nala);
  v_visita_copete := recibir_mascota(v_cita_copete);
  begin
    perform recibir_mascota(v_cita_nala);
    assert false, 'Recibió dos veces la misma cita';
  exception when sqlstate 'P0001' then null;
  end;
  begin
    insert into visitas (negocio_id, cita_id) values (v_neg, v_cita_nala);
    assert false, 'Recepción escribe visitas directo';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 2. El peluquero mueve SU visita; no la de otra peluquera ni hacia atrás
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_pel, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  perform avanzar_visita(v_visita, 'bano');
  perform avanzar_visita(v_visita, 'secado');
  begin
    perform avanzar_visita(v_visita, 'bano');
    assert false, 'La visita volvió hacia atrás';
  exception when sqlstate 'P0001' then null;
  end;
  begin
    perform avanzar_visita(v_visita, 'corte');
    assert false, 'Un baño pasó por corte';
  exception when sqlstate 'P0001' then
    assert sqlerrm = 'sin_corte', 'Mensaje inesperado: ' || sqlerrm;
  end;
  begin
    perform avanzar_visita(v_visita_copete, 'bano');
    assert false, 'El peluquero movió una visita ajena';
  exception when insufficient_privilege or sqlstate 'P0002' then null;
  end;

  -- 3. CRITERIO: al llegar a «lista» se encola un aviso, y solo uno
  v_r := avanzar_visita(v_visita, 'lista');
  assert (v_r ->> 'aviso_nuevo')::boolean, 'No encoló el aviso';
  begin
    perform avanzar_visita(v_visita, 'lista');
    assert false, 'Marcó lista dos veces';
  exception when sqlstate 'P0001' then null;
  end;
  begin
    perform avanzar_visita(v_visita, 'entregada');
    assert false, 'El peluquero entregó la mascota';
  exception when insufficient_privilege then null;
  end;
  select count(*) into v_filas from avisos;
  assert v_filas = 0, 'El peluquero ve avisos (con el celular del dueño)';
  reset role;

  select count(*) into v_filas from avisos where visita_id = v_visita;
  assert v_filas = 1, 'Hay ' || v_filas || ' avisos para la misma visita';
  assert (select destinatario from avisos where visita_id = v_visita) = '593990000101',
    'El aviso no va al celular del dueño';
  -- Aunque se intente encolar otra vez el mismo hecho, la base lo rechaza
  begin
    insert into avisos (negocio_id, tipo, canal, destinatario, clave_unica)
    values (v_neg, 'lista', 'whatsapp', '593990000101', 'lista:' || v_visita);
    assert false, 'Entró un aviso duplicado';
  exception when unique_violation then null;
  end;

  -- 4. El envío toma el aviso una vez: un segundo turno del envío ya no lo ve
  set local role service_role;
  select id into v_aviso from tomar_avisos(10) where id = (select id from avisos where visita_id = v_visita);
  assert v_aviso is not null, 'El envío no tomó el aviso';
  select count(*) into v_filas from tomar_avisos(10) t where t.id = v_aviso;
  assert v_filas = 0, 'Un segundo envío tomó el mismo aviso';
  perform marcar_aviso(v_aviso, 'simulado');
  select count(*) into v_filas from tomar_avisos(10) t where t.id = v_aviso;
  assert v_filas = 0, 'Un aviso enviado volvió a la cola';
  reset role;
  assert (select estado from avisos where id = v_aviso) = 'simulado', 'El aviso no quedó marcado';
  assert (select intentos from avisos where id = v_aviso) = 1, 'Se intentó más de una vez';

  -- Nadie con sesión toma ni marca avisos
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform tomar_avisos(10);
    assert false, 'Recepción toma avisos';
  exception when insufficient_privilege then null;
  end;
  select count(*) into v_filas from avisos;
  assert v_filas >= 1, 'Recepción no ve el estado de los avisos';

  -- 5. Recepción entrega: la cita queda atendida
  perform avanzar_visita(v_visita, 'entregada');
  reset role;
  assert (select estado from citas where id = v_cita_nala) = 'atendida', 'La cita no quedó atendida';
  assert (select count(*) from visita_eventos where visita_id = v_visita) = 5,
    'El historial no tiene las 5 etapas';

  -- 6. El historial no se edita ni se borra, ni siquiera como dueño de la base
  begin
    update visita_eventos set etapa = 'bano' where visita_id = v_visita;
    assert false, 'Se editó el historial de la visita';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from visita_eventos where visita_id = v_visita;
    assert false, 'Se borró el historial de la visita';
  exception when insufficient_privilege then null;
  end;

  -- 7. Otro negocio no ve visitas ni avisos
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B (prueba)', 'negocio-b-tablero');
  insert into auth.users (id, email) values (v_ger_b, 'gerencia-b-tablero@example.com');
  insert into perfiles (id, negocio_id, nombre, correo, rol)
  values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia-b-tablero@example.com', 'gerencia');
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select (select count(*) from visitas) + (select count(*) from avisos) + (select count(*) from visita_eventos)
    into v_filas;
  assert v_filas = 0, 'La gerencia de B ve el tablero de A';
  begin
    perform avanzar_visita(v_visita_copete, 'bano');
    assert false, 'La gerencia de B mueve una visita de A';
  exception when sqlstate 'P0002' then null;
  end;
  reset role;
end;
$$;

select 'ok: tablero';
rollback;
