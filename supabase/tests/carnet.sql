-- Pruebas de S5 · Carnet y vacunas. Criterio: un enlace revocado deja de abrir.
-- Termina en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_rec uuid := '33333333-3333-3333-3333-333333333333';
  v_pel uuid := '44444444-4444-4444-4444-444444444444';
  v_vet uuid := '55555555-5555-5555-5555-555555555555';
  v_secreto text;
  v_nala uuid := (select id from mascotas where negocio_id = v_neg and nombre = 'Nala');
  v_token text;
  v_token2 text;
  v_hoy date := (now() at time zone 'America/Guayaquil')::date;
  v_carnet jsonb;
  v_filas bigint;
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
begin
  -- En la CI no corre configurar:local: la prueba crea el secreto dentro de su transacción
  select decrypted_secret into v_secreto from vault.decrypted_secrets where name = 'secreto_servidor';
  if v_secreto is null then
    v_secreto := encode(gen_random_bytes(24), 'hex');
    perform vault.create_secret(v_secreto, 'secreto_servidor');
  end if;

  -- 1. Recepción crea el enlace; la base guarda el hash, nunca el token
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  v_token := crear_enlace_carnet(v_nala, 30);
  assert v_token ~ '^[A-Za-z0-9_-]{43}$', 'Token con formato inesperado';
  begin
    insert into enlaces_carnet (negocio_id, mascota_id, token_hash, vence_en)
    values (v_neg, v_nala, sha256('x'), now() + interval '1 day');
    assert false, 'Recepción escribe enlaces directo';
  exception when insufficient_privilege then null;
  end;
  reset role;
  assert exists (select 1 from enlaces_carnet where token_hash = sha256(convert_to(v_token, 'UTF8'))),
    'No guardó el hash del token';
  assert not exists (select 1 from enlaces_carnet e where to_jsonb(e)::text like '%' || v_token || '%'),
    'El token quedó guardado tal cual';

  -- 2. El enlace abre el carnet, sin datos del dueño
  set local role anon;
  v_carnet := ver_carnet(v_secreto, '203.0.113.9', v_token);
  assert v_carnet ->> 'mascota' is not null, 'El enlace válido no abre';
  assert v_carnet -> 'mascota' ->> 'nombre' = 'Nala', 'Abrió otra mascota';
  assert jsonb_array_length(v_carnet -> 'vacunas') = 4, 'Faltan vacunas en el carnet';
  assert jsonb_array_length(v_carnet -> 'pesos') = 6, 'Faltan pesos en el carnet';
  assert jsonb_array_length(v_carnet -> 'visitas') >= 3, 'Faltan visitas en el carnet';
  assert v_carnet::text !~ '5939900001', 'El carnet muestra el celular del dueño';
  assert v_carnet::text !~ 'Carla', 'El carnet muestra el nombre del dueño';

  -- Sin el secreto o con un token inventado, nada
  begin
    perform ver_carnet('secreto-falso', '203.0.113.9', v_token);
    assert false, 'Abrió sin el secreto del servidor';
  exception when insufficient_privilege then null;
  end;
  assert ver_carnet(v_secreto, '203.0.113.9', repeat('A', 43)) is null, 'Abrió un token inventado';
  assert ver_carnet(v_secreto, '203.0.113.9', 'corto') is null, 'Abrió un token mal formado';
  begin
    select count(*) into v_filas from vacunas;
    assert false, 'anon lee vacunas directo';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 3. CRITERIO: revocado, deja de abrir
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  assert revocar_enlaces_carnet(v_nala) = 1, 'No revocó el enlace';
  reset role;
  set local role anon;
  assert ver_carnet(v_secreto, '203.0.113.9', v_token) is null, 'Un enlace revocado sigue abriendo';
  reset role;

  -- Uno nuevo revoca al anterior: solo hay un enlace activo
  set local role authenticated;
  v_token := crear_enlace_carnet(v_nala, 30);
  v_token2 := crear_enlace_carnet(v_nala, 30);
  reset role;
  assert (select count(*) from enlaces_carnet where mascota_id = v_nala and revocado_en is null) = 1,
    'Hay más de un enlace activo';
  set local role anon;
  assert ver_carnet(v_secreto, '203.0.113.9', v_token) is null, 'El enlace reemplazado sigue abriendo';
  assert ver_carnet(v_secreto, '203.0.113.9', v_token2) is not null, 'El enlace nuevo no abre';
  reset role;

  -- Vencido, tampoco abre
  update enlaces_carnet set vence_en = now() - interval '1 minute' where mascota_id = v_nala and revocado_en is null;
  set local role anon;
  assert ver_carnet(v_secreto, '203.0.113.9', v_token2) is null, 'Un enlace vencido sigue abriendo';
  reset role;

  -- 4. Vacunas: la veterinaria registra; el peluquero no, pero sí pesa
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_vet, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  perform registrar_vacuna(v_nala, 'vacuna', 'Leptospirosis', v_hoy - 1, v_hoy + 364, 'LP-1');
  begin
    perform registrar_vacuna(v_nala, 'vacuna', 'Futura', v_hoy + 5, null, null);
    assert false, 'Registró una vacuna con fecha futura';
  exception when sqlstate '22023' then null;
  end;
  begin
    perform registrar_vacuna(v_nala, 'vacuna', 'Al revés', v_hoy - 1, v_hoy - 3, null);
    assert false, 'La próxima dosis quedó antes de la aplicada';
  exception when check_violation then null;
  end;
  reset role;
  assert (select veterinario_id from vacunas where nombre = 'Leptospirosis')
    = (select id from profesionales where perfil_id = v_vet), 'La vacuna no quedó firmada por la veterinaria';

  perform set_config('request.jwt.claims',
    json_build_object('sub', v_pel, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform registrar_vacuna(v_nala, 'vacuna', 'Peluquero', v_hoy, null, null);
    assert false, 'El peluquero registró una vacuna';
  exception when insufficient_privilege then null;
  end;
  begin
    perform crear_enlace_carnet(v_nala, 30);
    assert false, 'El peluquero creó un enlace del carnet';
  exception when insufficient_privilege then null;
  end;
  perform registrar_peso(v_nala, 6.5, v_hoy);
  begin
    perform registrar_peso(v_nala, 0, v_hoy);
    assert false, 'Registró un peso de 0 kg';
  exception when check_violation then null;
  end;
  reset role;

  -- 5. Otro negocio no ve ni toca el carnet de A
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B (prueba)', 'negocio-b-carnet');
  insert into auth.users (id, email) values (v_ger_b, 'gerencia-b-carnet@example.com');
  insert into perfiles (id, negocio_id, nombre, correo, rol)
  values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia-b-carnet@example.com', 'gerencia');
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select (select count(*) from vacunas) + (select count(*) from pesos) + (select count(*) from enlaces_carnet)
    into v_filas;
  assert v_filas = 0, 'La gerencia de B ve el carnet de A';
  begin
    perform crear_enlace_carnet(v_nala, 30);
    assert false, 'La gerencia de B creó un enlace para una mascota de A';
  exception when sqlstate 'P0002' then null;
  end;
  assert revocar_enlaces_carnet(v_nala) = 0, 'La gerencia de B revocó enlaces de A';
  reset role;
end;
$$;

select 'ok: carnet';
rollback;
