-- Pruebas de S6 · WhatsApp y recordatorios. Criterio: una emergencia llega a una persona.
-- Termina en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_rec uuid := '33333333-3333-3333-3333-333333333333';
  v_pel uuid := '44444444-4444-4444-4444-444444444444';
  v_r jsonb;
  v_conv uuid;
  v_filas bigint;
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
begin
  -- 1. CRITERIO: una emergencia responde con el teléfono, se asigna a la guardia y la avisa
  set local role service_role;
  v_r := recibir_whatsapp('trufa-demo', '593990000201', 'Ayuda, mi perro comió veneno y está convulsionando', 'wamid.E1');
  reset role;
  assert (v_r ->> 'emergencia')::boolean, 'No detectó la emergencia';
  assert v_r ->> 'respuesta' like '%llama ahora al 099 000 0000%', 'La respuesta no da el teléfono primero';
  assert v_r ->> 'respuesta' !~* '(dale|administra|espera a)', 'El agente dio una indicación médica';

  select id into v_conv from conversaciones where celular = '593990000201';
  assert (select estado from conversaciones where id = v_conv) = 'emergencia', 'No quedó como emergencia';
  assert (select asignada_a from conversaciones where id = v_conv) = v_rec, 'La emergencia no se asignó a una persona';
  assert (select count(*) from avisos where tipo = 'emergencia' and destinatario = '593990000099') = 1,
    'La guardia no recibió el aviso';

  -- Insiste tres veces: un solo aviso a la guardia y el agente no le manda el menú
  set local role service_role;
  perform recibir_whatsapp('trufa-demo', '593990000201', 'urgente por favor', 'wamid.E2');
  v_r := recibir_whatsapp('trufa-demo', '593990000201', 'hola?', 'wamid.E3');
  reset role;
  assert v_r ->> 'respuesta' is null, 'El agente interrumpió una emergencia con el menú';
  assert (select count(*) from avisos where tipo = 'emergencia') = 1, 'Se repitió el aviso a la guardia';

  -- La recepción la ve primero en su bandeja y responde
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into v_filas from conversaciones where estado = 'emergencia';
  assert v_filas = 1, 'Recepción no ve la emergencia';
  perform responder_conversacion(v_conv, 'Hola, soy de recepción. Ven ahora, te esperamos.');
  perform cerrar_conversacion(v_conv);
  reset role;
  assert (select count(*) from mensajes_whatsapp where conversacion_id = v_conv and autor = 'persona') = 1,
    'No quedó la respuesta de la persona';
  assert (select estado from conversaciones where id = v_conv) = 'bot', 'No volvió al agente';

  -- 2. Meta reintenta el webhook: el mismo mensaje entra una vez
  set local role service_role;
  v_r := recibir_whatsapp('trufa-demo', '593990000201', 'urgente por favor', 'wamid.E2');
  reset role;
  assert (v_r ->> 'duplicado')::boolean, 'El reintento no se marcó como duplicado';
  assert (select count(*) from mensajes_whatsapp where wa_id = 'wamid.E2') = 1, 'Entró dos veces el mismo mensaje';

  -- 3. Menú: precios y horario salen de la base; «4» pasa a una persona
  set local role service_role;
  v_r := recibir_whatsapp('trufa-demo', '593990000202', 'hola', 'wamid.M1');
  assert v_r ->> 'respuesta' like '%asistente automático%', 'No se presenta como asistente automático';
  v_r := recibir_whatsapp('trufa-demo', '593990000202', '1', 'wamid.M2');
  assert v_r ->> 'respuesta' like '%Baño: $18.00%', 'Los precios no salen de la base';
  v_r := recibir_whatsapp('trufa-demo', '593990000202', 'Horario', 'wamid.M3');
  assert v_r ->> 'respuesta' like '%Domingo: cerrado%', 'El horario no sale de la base';
  v_r := recibir_whatsapp('trufa-demo', '593990000202', '4', 'wamid.M4');
  assert v_r ->> 'estado' = 'humano', 'Pedir una persona no pasó a la bandeja';
  reset role;

  -- 4. Nadie con sesión entra mensajes falsos con números reales; el peluquero no ve la bandeja
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform recibir_whatsapp('trufa-demo', '593990000203', 'hola', 'x');
    assert false, 'Recepción usó la entrada del webhook';
  exception when insufficient_privilege then null;
  end;
  begin
    perform probar_agente('593987654321', 'hola');
    assert false, 'El simulador aceptó un celular real';
  exception when sqlstate '22023' then null;
  end;
  perform probar_agente('593990000204', 'hola');
  reset role;
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_pel, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select (select count(*) from conversaciones) + (select count(*) from mensajes_whatsapp) into v_filas;
  assert v_filas = 0, 'El peluquero ve las conversaciones';
  reset role;

  -- 5. Recordatorios: una vez por vacuna y por cita; BAJA los apaga
  insert into vacunas (negocio_id, mascota_id, nombre, aplicada_en, proxima_en)
  select v_neg, id, 'Leptospirosis', current_date - 360, current_date + 5 from mascotas where nombre = 'Bruno';
  -- La tarea diaria real puede haber corrido ya hoy: se mira que exista uno por hecho, no cuántos nuevos
  perform programar_recordatorios();
  assert exists (select 1 from avisos a join citas c on a.clave_unica = 'cita:' || c.id
                 join mascotas m on m.id = c.mascota_id where m.nombre = 'Pelusa'),
    'No programó el recordatorio de la cita de mañana';
  assert programar_recordatorios() = 0, 'Repitió recordatorios';
  assert exists (select 1 from avisos where tipo = 'vacuna' and datos ->> 'vacuna' = 'Leptospirosis'), 'Falta el de la vacuna';
  assert not exists (select 1 from avisos where tipo = 'vacuna' and datos ->> 'vacuna' = 'Séxtuple'),
    'Recordó una vacuna que vence en más de 7 días';
  set local role service_role;
  perform recibir_whatsapp('trufa-demo', '593990000103', 'BAJA', 'wamid.B1');
  reset role;
  assert not (select recordatorios from duenos where celular = '593990000103'), 'BAJA no apagó los recordatorios';

  -- 6. Otro negocio no ve las conversaciones de A ni les responde
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B (prueba)', 'negocio-b-whatsapp');
  insert into auth.users (id, email) values (v_ger_b, 'gerencia-b-whatsapp@example.com');
  insert into perfiles (id, negocio_id, nombre, correo, rol)
  values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia-b-whatsapp@example.com', 'gerencia');
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_filas from conversaciones;
  assert v_filas = 0, 'La gerencia de B ve conversaciones de A';
  begin
    perform responder_conversacion(v_conv, 'hola');
    assert false, 'La gerencia de B respondió una conversación de A';
  exception when sqlstate 'P0002' then null;
  end;
  reset role;
end;
$$;

select 'ok: whatsapp';
rollback;
