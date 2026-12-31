-- Pruebas de E1 · Notas de consulta y vacunas anuladas. Termina en rollback.
-- Criterio: la nota no cambia después de 24 horas y una vacuna anulada deja de contar.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_ger uuid := '22222222-2222-2222-2222-222222222222';
  v_rec uuid := '33333333-3333-3333-3333-333333333333';
  v_pel uuid := '44444444-4444-4444-4444-444444444444';
  v_vet uuid := '55555555-5555-5555-5555-555555555555';
  v_nala uuid := (select id from mascotas where negocio_id = v_neg and nombre = 'Nala');
  v_secreto text;
  v_cita uuid;
  v_nota uuid;
  v_vacuna uuid;
  v_token text;
  v_carnet jsonb;
  v_usuario uuid;
  v_hoy date := (now() at time zone 'America/Guayaquil')::date;
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
begin
  select decrypted_secret into v_secreto from vault.decrypted_secrets where name = 'secreto_servidor';
  if v_secreto is null then
    v_secreto := encode(gen_random_bytes(24), 'hex');
    perform vault.create_secret(v_secreto, 'secreto_servidor');
  end if;

  -- Una cita de consulta confirmada de Nala con la veterinaria, a 40 días
  insert into citas (negocio_id, mascota_id, profesional_id, servicio_id, tamano, nudos, periodo,
    precio_servicio, total, estado, origen)
  select c.negocio_id, c.mascota_id, c.profesional_id, c.servicio_id, c.tamano, c.nudos,
    tstzrange(lower(c.periodo) + interval '74 days', upper(c.periodo) + interval '74 days'),
    c.precio_servicio, c.total, 'confirmada', 'panel'
  from citas c join servicios s on s.id = c.servicio_id and s.tipo = 'consulta'
  where c.mascota_id = v_nala and c.estado = 'atendida'
  limit 1
  returning id into v_cita;
  assert v_cita is not null, 'No se pudo preparar la cita de consulta';

  -- 1. La veterinaria escribe la nota desde la cita: la cita queda atendida
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_vet, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  v_nota := registrar_consulta(v_nala, v_hoy, 'Vómitos desde ayer', 'Abdomen blando',
    'Gastritis leve', 'Dieta blanda 3 días', v_cita);
  begin
    perform registrar_consulta(v_nala, v_hoy, 'Otra nota', null, null, null, v_cita);
    assert false, 'Una cita quedó con dos notas';
  exception when sqlstate 'P0001' then null;
  end;
  begin
    perform registrar_consulta(v_nala, v_hoy + 3, 'Futura', null, null, null, null);
    assert false, 'Registró una consulta con fecha futura';
  exception when sqlstate '22023' then null;
  end;
  begin
    insert into consultas (negocio_id, mascota_id, veterinario_id, fecha, motivo)
    values (v_neg, v_nala, mi_profesional(), v_hoy, 'Directo');
    assert false, 'La veterinaria escribe consultas directo';
  exception when insufficient_privilege then null;
  end;
  -- Dentro de las 24 horas la corrige
  perform editar_consulta(v_nota, 'Vómitos desde anoche', 'Abdomen blando', 'Gastritis leve',
    'Dieta blanda 3 días');
  reset role;
  assert (select estado from citas where id = v_cita) = 'atendida', 'La cita no quedó atendida';
  assert (select editado_en is not null from consultas where id = v_nota), 'No anotó la edición';

  -- La auditoría anota los campos, nunca el texto clínico
  assert exists (select 1 from auditoria where tabla = 'consultas' and registro_id = v_nota and accion = 'editar'),
    'La edición no quedó en la auditoría';
  assert not exists (select 1 from auditoria where tabla = 'consultas' and detalle::text like '%Gastritis%'),
    'La auditoría guardó el texto clínico';

  -- 2. CRITERIO: después de 24 horas no se cambia
  update consultas set creado_en = now() - interval '25 hours' where id = v_nota;
  set local role authenticated;
  begin
    perform editar_consulta(v_nota, 'Cambiada tarde', null, null, null);
    assert false, 'Editó una nota de hace más de 24 horas';
  exception when sqlstate 'P0001' then null;
  end;
  reset role;

  -- 3. Quién lee: veterinaria y gerencia sí; recepción y peluquero no; nadie más la edita
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  assert (select count(*) from consultas where mascota_id = v_nala) = 2, 'La gerencia no ve las notas';
  begin
    perform registrar_consulta(v_nala, v_hoy, 'Gerencia escribe', null, null, null, null);
    assert false, 'La gerencia escribió una nota clínica';
  exception when insufficient_privilege then null;
  end;
  reset role;
  foreach v_usuario in array array[v_rec, v_pel] loop
    perform set_config('request.jwt.claims',
      json_build_object('sub', v_usuario, 'role', 'authenticated', 'aal', 'aal1')::text, true);
    set local role authenticated;
    assert (select count(*) from consultas) = 0, 'Recepción o peluquería ven notas clínicas';
    reset role;
  end loop;

  -- 4. Vacuna mal cargada: se anula con motivo y sale del carnet y de los recordatorios
  insert into vacunas (negocio_id, mascota_id, tipo, nombre, aplicada_en, proxima_en)
  values (v_neg, v_nala, 'vacuna', 'Vacuna equivocada', v_hoy - 360, v_hoy + 5)
  returning id into v_vacuna;
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_vet, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform anular_vacuna(v_vacuna, '');
    assert false, 'Anuló sin motivo';
  exception when sqlstate '22023' then null;
  end;
  perform anular_vacuna(v_vacuna, 'Se cargó en la mascota equivocada');
  begin
    perform anular_vacuna(v_vacuna, 'Otra vez');
    assert false, 'Anuló dos veces';
  exception when sqlstate 'P0001' then null;
  end;
  v_token := crear_enlace_carnet(v_nala, 30);
  reset role;
  assert exists (select 1 from vacunas where id = v_vacuna and anulada_en is not null), 'La vacuna se borró';

  set local role anon;
  v_carnet := ver_carnet(v_secreto, '203.0.113.20', v_token);
  reset role;
  assert v_carnet::text not like '%Vacuna equivocada%', 'El carnet muestra una vacuna anulada';
  assert jsonb_array_length(v_carnet -> 'vacunas') = 4, 'El carnet perdió vacunas válidas';

  perform programar_recordatorios();
  assert not exists (select 1 from avisos where clave_unica = 'vacuna:' || v_vacuna),
    'Programó el recordatorio de una vacuna anulada';

  -- Anular la última dosis devuelve el recordatorio a la anterior
  insert into vacunas (negocio_id, mascota_id, tipo, nombre, aplicada_en, proxima_en)
  values (v_neg, v_nala, 'vacuna', 'Moquillo', v_hoy - 360, v_hoy + 6),
         (v_neg, v_nala, 'vacuna', 'Moquillo', v_hoy - 2, v_hoy + 4);
  update vacunas set anulada_en = now(), motivo_anulacion = 'prueba'
  where mascota_id = v_nala and nombre = 'Moquillo' and aplicada_en = v_hoy - 2;
  perform programar_recordatorios();
  assert exists (select 1 from avisos a join vacunas v on a.clave_unica = 'vacuna:' || v.id
                 where v.nombre = 'Moquillo' and v.aplicada_en = v_hoy - 360),
    'La dosis anterior no recibió su recordatorio';

  -- El peluquero no anula
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_pel, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform anular_vacuna((select id from vacunas where mascota_id = v_nala and anulada_en is null limit 1), 'No');
    assert false, 'El peluquero anuló una vacuna';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 5. Otro negocio no ve ni toca las notas de A
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B (prueba)', 'negocio-b-consultas');
  insert into auth.users (id, email) values (v_ger_b, 'gerencia-b-consultas@example.com');
  insert into perfiles (id, negocio_id, nombre, correo, rol)
  values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia-b-consultas@example.com', 'gerencia');
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  assert (select count(*) from consultas) = 0, 'La gerencia de B ve notas de A';
  begin
    perform anular_vacuna(v_vacuna, 'Intento de B');
    assert false, 'La gerencia de B anuló una vacuna de A';
  exception when sqlstate 'P0002' then null;
  end;
  reset role;
end;
$$;

select 'ok: consultas';
rollback;
