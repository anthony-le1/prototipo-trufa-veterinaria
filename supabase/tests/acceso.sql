-- Pruebas de S1 · Acceso: secreto del servidor, bloqueo, dos pasos, usuarios y auditoría.
-- Criterio de la fase: un rol sin permiso no entra ni por la API. Termina en rollback.
begin;

do $$
declare
  v_secreto text;
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_ger uuid := '22222222-2222-2222-2222-222222222222';
  v_rec uuid := '33333333-3333-3333-3333-333333333333';
  v_pel uuid := '44444444-4444-4444-4444-444444444444';
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
  v_nuevo uuid := gen_random_uuid();
  v_viejo uuid := gen_random_uuid();
  v_hasta timestamptz;
  v_ok boolean;
  v_filas bigint;
  v_texto text;
begin
  -- El secreto existe en local tras configurar-local.sh; en la CI se crea solo para la prueba
  select decrypted_secret into v_secreto from vault.decrypted_secrets where name = 'secreto_servidor';
  if v_secreto is null then
    v_secreto := encode(gen_random_bytes(24), 'hex');
    perform vault.create_secret(v_secreto, 'secreto_servidor');
  end if;

  -- 1. Sin el secreto, anon no mueve contadores
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  begin
    perform registrar_intento_login_fallido('gerencia@trufa-demo.test', 'falso');
    assert false, 'anon cuenta intentos sin el secreto';
  exception when insufficient_privilege then null;
  end;
  begin
    perform permitir_recuperacion('gerencia@trufa-demo.test', null, true);
    assert false, 'anon gasta el cupo de recuperación sin el secreto';
  exception when insufficient_privilege then null;
  end;
  begin
    perform login_bloqueado('gerencia@trufa-demo.test', '');
    assert false, 'anon consulta bloqueos sin el secreto';
  exception when insufficient_privilege then null;
  end;

  -- 2. Tres intentos fallidos bloquean 15 minutos y quedan en la auditoría
  v_hasta := registrar_intento_login_fallido('Gerencia@Trufa-Demo.test ', v_secreto);
  assert v_hasta is null, 'Bloquea al primer intento';
  v_hasta := registrar_intento_login_fallido('gerencia@trufa-demo.test', v_secreto);
  assert v_hasta is null, 'Bloquea al segundo intento';
  v_hasta := registrar_intento_login_fallido('gerencia@trufa-demo.test', v_secreto);
  assert v_hasta between now() + interval '14 minutes' and now() + interval '16 minutes',
    'No bloquea 15 minutos al tercer intento';
  assert login_bloqueado('gerencia@trufa-demo.test', v_secreto) is not null, 'No informa el bloqueo';
  -- Un correo que no existe se cuenta igual (no revela qué cuentas hay)
  perform registrar_intento_login_fallido('nadie@example.com', v_secreto);
  reset role;
  assert exists (select 1 from auditoria where accion = 'cuenta_bloqueada' and registro_id = v_ger),
    'El bloqueo no quedó en la auditoría';
  assert not exists (select 1 from auditoria where detalle::text like '%@%'),
    'La auditoría guarda correos';

  -- 3. Recuperación: 3 enlaces por hora y por correo
  set local role anon;
  for i in 1..3 loop
    v_ok := permitir_recuperacion('recepcion@trufa-demo.test', v_secreto, true);
    assert v_ok, 'Niega la recuperación antes del límite';
  end loop;
  assert not permitir_recuperacion('recepcion@trufa-demo.test', v_secreto, false),
    'Permite un cuarto enlace en la misma hora';
  reset role;
  assert not exists (select 1 from limites_peticiones where clave like '%@%'),
    'Los límites guardan el correo en claro';

  -- 4. Gerencia sin segundo factor (aal1) no obtiene negocio ni ve datos; con aal2, sí
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  assert mi_negocio() is null, 'Gerencia con aal1 obtiene negocio';
  select count(*) into v_filas from negocios;
  assert v_filas = 0, 'Gerencia con aal1 ve el negocio';
  select count(*) into v_filas from perfiles;
  assert v_filas = 1, 'Gerencia con aal1 no puede leer su propio perfil';
  begin
    perform cambiar_estado_usuario(v_pel, false);
    assert false, 'Gerencia con aal1 desactiva usuarios';
  exception when insufficient_privilege then null;
  end;
  reset role;

  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  assert mi_negocio() = v_neg, 'Recepción con aal1 queda sin negocio';
  begin
    perform cambiar_estado_usuario(v_pel, false);
    assert false, 'Recepción desactiva usuarios';
  exception when insufficient_privilege then null;
  end;
  begin
    perform cambiar_rol_usuario(v_rec, 'gerencia');
    assert false, 'Recepción se sube el rol';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 5. Gerencia con aal2 administra usuarios de su negocio, nunca el suyo
  insert into auth.sessions (id, user_id) values (gen_random_uuid(), v_pel);
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  assert mi_negocio() = v_neg, 'Gerencia con aal2 queda sin negocio';
  select count(*) into v_filas from perfiles;
  assert v_filas = 4, 'Gerencia no ve los perfiles de su negocio';

  perform cambiar_estado_usuario(v_pel, false);
  perform cambiar_rol_usuario(v_rec, 'veterinario');
  begin
    perform cambiar_estado_usuario(v_ger, false);
    assert false, 'Gerencia se desactiva a sí misma';
  exception when sqlstate 'P0001' then null;
  end;
  begin
    perform cambiar_rol_usuario(v_rec, 'administrador');
    assert false, 'Acepta un rol inexistente';
  exception when invalid_parameter_value then null;
  end;
  begin
    update perfiles set rol = 'gerencia' where id = v_rec;
    assert false, 'Gerencia cambia perfiles sin pasar por las funciones';
  exception when insufficient_privilege then null;
  end;
  reset role;

  assert (select rol from perfiles where id = v_rec) = 'veterinario', 'No cambió el rol';
  assert not (select activo from perfiles where id = v_pel), 'No desactivó al usuario';
  assert not exists (select 1 from auth.sessions where user_id = v_pel),
    'El usuario desactivado conserva sus sesiones';
  assert (select count(*) from auditoria
          where usuario_id = v_ger and accion in ('usuario_desactivado', 'rol_cambiado')) = 2,
    'Los cambios de usuarios no quedaron en la auditoría';

  -- 6. Un usuario desactivado no ve nada, aunque su sesión siga siendo válida
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_pel, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  assert mi_negocio() is null, 'Un usuario desactivado obtiene negocio';
  select count(*) into v_filas from negocios;
  assert v_filas = 0, 'Un usuario desactivado ve el negocio';
  reset role;

  -- 7. La gerencia de otro negocio no toca usuarios de este
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B (prueba)', 'negocio-b-acceso');
  insert into auth.users (id, email) values (v_ger_b, 'gerencia-b@example.com');
  insert into perfiles (id, negocio_id, nombre, correo, rol)
  values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia-b@example.com', 'gerencia');
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  begin
    perform cambiar_estado_usuario(v_pel, true);
    assert false, 'La gerencia de B activa usuarios de A';
  exception when no_data_found then null;
  end;
  begin
    perform cambiar_rol_usuario(v_ger, 'recepcion');
    assert false, 'La gerencia de B cambia el rol de la gerencia de A';
  exception when no_data_found then null;
  end;
  reset role;

  -- 8. Invitación: solo cuentas recién invitadas y sin perfil, en el negocio de quien invita
  insert into auth.users (id, email, invited_at) values (v_nuevo, 'Nueva@Example.com', now());
  insert into auth.users (id, email, invited_at)
  values (v_viejo, 'vieja@example.com', now() - interval '1 hour');

  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  perform crear_perfil_invitado(v_nuevo, ' Persona Nueva ', 'peluquero');
  begin
    perform crear_perfil_invitado(v_viejo, 'Vieja', 'recepcion');
    assert false, 'Acepta una invitación vencida';
  exception when no_data_found then null;
  end;
  begin
    perform crear_perfil_invitado(v_ger_b, 'Ajena', 'recepcion');
    assert false, 'Se apropia de una cuenta que no es una invitación';
  exception when no_data_found then null;
  end;
  begin
    perform crear_perfil_invitado(v_nuevo, 'Otra vez', 'recepcion');
    assert false, 'Crea dos perfiles para la misma cuenta';
  exception when unique_violation then null;
  end;
  reset role;

  select correo into v_texto from perfiles where id = v_nuevo and negocio_id = v_neg
    and nombre = 'Persona Nueva' and rol = 'peluquero';
  assert v_texto = 'nueva@example.com', 'El perfil invitado no quedó bien creado';

  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  begin
    perform crear_perfil_invitado(v_viejo, 'X', 'gerencia');
    assert false, 'Un rol que no es gerencia invita';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 9. Contraseña cambiada y datos del negocio editados quedan en la auditoría, sin valores
  update auth.users set encrypted_password = crypt('Otra12345!', gen_salt('bf')) where id = v_rec;
  assert exists (select 1 from auditoria where accion = 'contrasena_cambiada' and registro_id = v_rec),
    'El cambio de contraseña no quedó en la auditoría';

  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  update negocios set direccion = 'Calle Ficticia 123' where id = v_neg;
  reset role;
  select detalle::text into v_texto from auditoria
  where tabla = 'negocios' and accion = 'editar' and usuario_id = v_ger;
  assert v_texto = '{"campos": ["direccion"]}', 'La auditoría del negocio guarda valores: ' || coalesce(v_texto, 'nada');

  -- 10. El cliente con sesión no llama a las funciones internas
  assert not has_function_privilege('authenticated', 'exigir_secreto_servidor(text)', 'execute'),
    'authenticated puede leer el secreto';
  assert not has_function_privilege('authenticated', 'auditar_acceso(uuid,text)', 'execute'),
    'authenticated puede escribir auditoría de accesos';
  assert not has_function_privilege('authenticated', 'exigir_otra_gerencia(uuid,uuid)', 'execute'),
    'authenticated puede llamar funciones internas';
end;
$$;

select 'ok: acceso';
rollback;
