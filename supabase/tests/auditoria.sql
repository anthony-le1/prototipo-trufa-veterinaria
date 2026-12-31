-- La auditoría no se edita ni se borra, ni siquiera como postgres (regla 4, SEGURIDAD.md §4).
-- No deja datos: termina en rollback.
begin;

do $$
declare
  v_neg uuid;
  v_id uuid;
  v_ip inet;
  v_usuario uuid;
begin
  select id into v_neg from negocios where slug = 'trufa-demo';
  insert into auditoria (negocio_id, accion, tabla, ip, creado_en)
  values (v_neg, 'prueba', 'negocios', '192.0.2.10', now() - interval '91 days')
  returning id into v_id;

  begin
    update auditoria set accion = 'otra' where id = v_id;
    assert false, 'La auditoría se puede editar';
  exception when insufficient_privilege then null;
  end;

  begin
    update auditoria set ip = '192.0.2.99' where id = v_id;
    assert false, 'La IP de la auditoría se puede cambiar por otra';
  exception when insufficient_privilege then null;
  end;

  begin
    update auditoria set ip = null, accion = 'otra' where id = v_id;
    assert false, 'Al quitar la IP se puede editar otro campo';
  exception when insufficient_privilege then null;
  end;

  begin
    delete from auditoria where id = v_id;
    assert false, 'La auditoría se puede borrar';
  exception when insufficient_privilege then null;
  end;

  begin
    truncate auditoria;
    assert false, 'La auditoría se puede vaciar';
  exception when insufficient_privilege then null;
  end;

  -- La limpieza diaria quita la IP vencida y deja el registro
  perform borrar_datos_vencidos();
  select ip into v_ip from auditoria where id = v_id;
  assert v_ip is null, 'La limpieza no quitó la IP vencida';
  assert exists (select 1 from auditoria where id = v_id and accion = 'prueba'),
    'La limpieza cambió o borró el registro';

  assert exists (select 1 from cron.job where jobname = 'limpieza-diaria'),
    'Falta la tarea programada de limpieza';

  -- E2: la pantalla de auditoría solo la lee gerencia, y con el segundo factor
  perform set_config('request.jwt.claims', json_build_object('sub', '22222222-2222-2222-2222-222222222222',
    'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  assert (select count(*) from auditoria) > 0, 'La gerencia no lee la auditoría';
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', '22222222-2222-2222-2222-222222222222',
    'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  assert (select count(*) from auditoria) = 0, 'La gerencia lee la auditoría sin segundo factor';
  reset role;
  foreach v_usuario in array array['33333333-3333-3333-3333-333333333333',
    '44444444-4444-4444-4444-444444444444', '55555555-5555-5555-5555-555555555555']::uuid[] loop
    perform set_config('request.jwt.claims',
      json_build_object('sub', v_usuario, 'role', 'authenticated', 'aal', 'aal1')::text, true);
    set local role authenticated;
    assert (select count(*) from auditoria) = 0, 'Otro rol lee la auditoría';
    reset role;
  end loop;
end;
$$;

select 'ok: auditoria';
rollback;
