-- S1 · Acceso: bloqueo tras 3 intentos, límites de recuperación e ingreso, dos pasos para
-- gerencia, usuarios por invitación y auditoría de accesos. Adaptado de GymOS.
-- Ver README (Seguridad y datos personales), SEGURIDAD.md §6 y DECISIONES.md D-17 a D-19.

-- ============================================================
-- 1. Secreto del servidor (D-17)
-- ============================================================
-- Los contadores de intentos solo los mueve el servidor de Next.js. Sin esto, cualquiera con
-- la clave pública podría bloquear la cuenta de otra persona sin pasar por el CAPTCHA.
-- Vault: secreto_servidor · Next.js: SERVIDOR_SECRETO (el mismo valor; nunca en el repositorio)
create function exigir_secreto_servidor(p_secreto text) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v_secreto text;
begin
  select decrypted_secret into v_secreto
  from vault.decrypted_secrets where name = 'secreto_servidor';
  if v_secreto is null or length(v_secreto) < 32 or p_secreto is distinct from v_secreto then
    raise exception using errcode = '42501', message = 'sin_permiso';
  end if;
end;
$$;
revoke execute on function exigir_secreto_servidor(text) from public, anon, authenticated;

-- ============================================================
-- 2. Bloqueo de 15 minutos tras 3 intentos fallidos
-- ============================================================
-- Hasta cuándo está bloqueado el correo, o null si no lo está.
create function login_bloqueado(p_correo text, p_secreto text) returns timestamptz
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.exigir_secreto_servidor(p_secreto);
  return (
    select bloqueado_hasta from public.intentos_login
    where correo = lower(btrim(p_correo)) and bloqueado_hasta > now()
  );
end;
$$;

-- Cuenta un intento fallido; al tercero seguido (en 15 minutos) bloquea 15 minutos.
-- Se cuenta igual para correos que no existen, para no revelar qué cuentas hay.
create function registrar_intento_login_fallido(p_correo text, p_secreto text)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_correo text := lower(btrim(p_correo));
  v_fila public.intentos_login%rowtype;
  v_intentos int;
  v_bloqueo timestamptz;
begin
  perform public.exigir_secreto_servidor(p_secreto);
  if v_correo is null or length(v_correo) not between 3 and 254 then
    return null;
  end if;

  insert into public.intentos_login (correo) values (v_correo) on conflict (correo) do nothing;
  select * into v_fila from public.intentos_login where correo = v_correo for update;

  if v_fila.bloqueado_hasta > now() then
    return v_fila.bloqueado_hasta;
  end if;

  -- Bloqueo vencido o última falla hace más de 15 minutos: la cuenta empieza de nuevo
  if v_fila.bloqueado_hasta is not null or v_fila.actualizado_en < now() - interval '15 minutes' then
    v_intentos := 1;
  else
    v_intentos := v_fila.intentos + 1;
  end if;

  if v_intentos >= 3 then
    v_bloqueo := now() + interval '15 minutes';
  end if;

  update public.intentos_login
  set intentos = v_intentos, bloqueado_hasta = v_bloqueo, actualizado_en = now()
  where correo = v_correo;

  return v_bloqueo;
end;
$$;

-- Reinicia el contador de quien acaba de entrar bien. Solo con sesión propia: si cualquiera
-- pudiera limpiar el contador de otro, anularía el bloqueo.
create function limpiar_intentos_login() returns void
language sql security definer set search_path = '' as $$
  delete from public.intentos_login
  where correo = lower(btrim((select auth.jwt()) ->> 'email'))
$$;

-- ============================================================
-- 3. Límites por correo y por IP (con limites_peticiones de S0)
-- ============================================================
-- Conteo actual de una clave en su ventana, sin sumar
create function cuota_usada(p_clave text, p_ventana_segundos int) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select conteo from public.limites_peticiones
    where clave = p_clave
      and ventana_inicio = to_timestamp(
        floor(extract(epoch from now()) / p_ventana_segundos) * p_ventana_segundos)
  ), 0)
$$;
revoke execute on function cuota_usada(text, int) from public, anon, authenticated;

-- 3 enlaces de recuperación por correo cada hora. Con p_contar = false solo consulta; se
-- cuenta después de que Supabase acepte el CAPTCHA, para que un envío falso no gaste el cupo.
create function permitir_recuperacion(p_correo text, p_secreto text, p_contar boolean)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_correo text := lower(btrim(p_correo));
  v_clave text;
begin
  perform public.exigir_secreto_servidor(p_secreto);
  if v_correo is null or length(v_correo) not between 3 and 254 then
    return false;
  end if;
  v_clave := 'recuperar:' || encode(sha256(convert_to(v_correo, 'UTF8')), 'hex');
  if p_contar then
    return public.consumir_cuota(v_clave, 3, 3600);
  end if;
  return public.cuota_usada(v_clave, 3600) < 3;
end;
$$;

-- 10 ingresos fallidos por IP cada 15 minutos. La IP se guarda como hash, no en claro.
create function permitir_ingreso(p_ip text, p_secreto text, p_contar boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_clave text := 'acceso-ip:' || encode(sha256(convert_to(
    left(coalesce(nullif(btrim(p_ip), ''), 'desconocida'), 64), 'UTF8')), 'hex');
begin
  perform public.exigir_secreto_servidor(p_secreto);
  if p_contar then
    return public.consumir_cuota(v_clave, 10, 900);
  end if;
  return public.cuota_usada(v_clave, 900) < 10;
end;
$$;

-- El secreto las protege; sin él fallan aunque anon pueda llamarlas
revoke execute on function login_bloqueado(text, text) from public;
revoke execute on function registrar_intento_login_fallido(text, text) from public;
revoke execute on function permitir_recuperacion(text, text, boolean) from public;
revoke execute on function permitir_ingreso(text, text, boolean) from public;
revoke execute on function limpiar_intentos_login() from public, anon;
grant execute on function
  login_bloqueado(text, text),
  registrar_intento_login_fallido(text, text),
  permitir_recuperacion(text, text, boolean),
  permitir_ingreso(text, text, boolean)
  to anon, authenticated;
grant execute on function limpiar_intentos_login() to authenticated;

-- ============================================================
-- 4. Dos pasos para gerencia, exigido en la base (D-18)
-- ============================================================
-- Una sesión de gerencia que solo pasó la contraseña (aal1) no obtiene negocio ni rol, así que
-- RLS le niega todo. Puede leer su propio perfil (perfiles_lectura) para saber que debe verificarse.
create or replace function mi_negocio() returns uuid
language sql stable security definer set search_path = '' as $$
  select negocio_id from public.perfiles
  where id = (select auth.uid()) and activo
    and (rol <> 'gerencia' or coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2')
$$;

create or replace function mi_rol() returns text
language sql stable security definer set search_path = '' as $$
  select rol from public.perfiles
  where id = (select auth.uid()) and activo
    and (rol <> 'gerencia' or coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2')
$$;
comment on function mi_negocio() is 'Negocio del usuario con sesión. Base de todas las políticas RLS. Devuelve null si la cuenta está inactiva o si gerencia no completó el segundo factor (aal2).';

-- ============================================================
-- 5. Usuarios: correo visible para gerencia y cambios solo mediante funciones (D-19)
-- ============================================================
alter table perfiles add column correo text;
update perfiles p set correo = lower(u.email) from auth.users u where u.id = p.id;
alter table perfiles
  alter column correo set not null,
  add constraint perfiles_correo_valido check (correo = lower(btrim(correo)) and correo like '%_@_%');
create unique index perfiles_correo_unico on perfiles (correo);
comment on column perfiles.correo is 'Correo de acceso del personal. Dato personal: CUMPLIMIENTO.md §2.';

-- Bloquea las gerencias activas del negocio y avisa si p_excluir es la última
create function exigir_otra_gerencia(p_negocio uuid, p_excluir uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Bloquea las filas para que dos gerentes no se desactiven entre sí a la vez
  perform 1 from public.perfiles
  where negocio_id = p_negocio and rol = 'gerencia' and activo for update;
  if not exists (
    select 1 from public.perfiles
    where negocio_id = p_negocio and id <> p_excluir and rol = 'gerencia' and activo
  ) then
    raise exception 'Debe quedar al menos una cuenta de gerencia activa' using errcode = 'P0001';
  end if;
end;
$$;
revoke execute on function exigir_otra_gerencia(uuid, uuid) from public, anon, authenticated;

-- Perfil de gerencia que hace el cambio; falla si no lo es o si apunta a otro negocio
create function exigir_gerencia_sobre(p_usuario uuid) returns public.perfiles
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_destino public.perfiles;
begin
  if v_negocio is null or public.mi_rol() is distinct from 'gerencia' then
    raise exception 'Solo gerencia administra usuarios' using errcode = '42501';
  end if;
  select * into v_destino from public.perfiles
  where id = p_usuario and negocio_id = v_negocio for update;
  if not found then
    raise exception 'Usuario no encontrado' using errcode = 'P0002';
  end if;
  if v_destino.id = (select auth.uid()) then
    raise exception 'No puedes cambiar tu propio rol ni desactivarte' using errcode = 'P0001';
  end if;
  return v_destino;
end;
$$;
revoke execute on function exigir_gerencia_sobre(uuid) from public, anon, authenticated;

-- La llama la Edge Function invitar-usuario con la sesión de gerencia, justo después de crear
-- la cuenta con service_role. Solo acepta cuentas recién invitadas y sin perfil.
create function crear_perfil_invitado(p_usuario uuid, p_nombre text, p_rol text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_correo text;
begin
  if v_negocio is null or public.mi_rol() is distinct from 'gerencia' then
    raise exception 'Solo gerencia invita usuarios' using errcode = '42501';
  end if;
  if p_rol not in ('recepcion', 'peluquero', 'veterinario', 'gerencia') then
    raise exception 'Rol no válido' using errcode = '22023';
  end if;

  select lower(email) into v_correo from auth.users
  where id = p_usuario and invited_at > now() - interval '10 minutes';
  if v_correo is null then
    raise exception 'Invitación no encontrada o vencida' using errcode = 'P0002';
  end if;

  insert into public.perfiles (id, negocio_id, nombre, correo, rol)
  values (p_usuario, v_negocio, btrim(p_nombre), v_correo, p_rol);

  perform public.registrar_auditoria('usuario_invitado', 'perfiles', p_usuario,
    jsonb_build_object('rol', p_rol));
end;
$$;

create function cambiar_estado_usuario(p_usuario uuid, p_activo boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_destino public.perfiles := public.exigir_gerencia_sobre(p_usuario);
begin
  if v_destino.activo = p_activo then return; end if;
  if not p_activo and v_destino.rol = 'gerencia' then
    perform public.exigir_otra_gerencia(v_destino.negocio_id, p_usuario);
  end if;

  update public.perfiles set activo = p_activo where id = p_usuario;
  -- Al desactivar, se cierran sus sesiones ese mismo momento (SEGURIDAD.md §6)
  if not p_activo then
    delete from auth.sessions where user_id = p_usuario;
  end if;

  perform public.registrar_auditoria(
    case when p_activo then 'usuario_activado' else 'usuario_desactivado' end,
    'perfiles', p_usuario, null);
end;
$$;

create function cambiar_rol_usuario(p_usuario uuid, p_rol text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_destino public.perfiles := public.exigir_gerencia_sobre(p_usuario);
begin
  if p_rol not in ('recepcion', 'peluquero', 'veterinario', 'gerencia') then
    raise exception 'Rol no válido' using errcode = '22023';
  end if;
  if v_destino.rol = p_rol then return; end if;
  if v_destino.rol = 'gerencia' and v_destino.activo then
    perform public.exigir_otra_gerencia(v_destino.negocio_id, p_usuario);
  end if;

  update public.perfiles set rol = p_rol where id = p_usuario;
  -- El permiso nuevo o el retirado vale desde el próximo ingreso
  delete from auth.sessions where user_id = p_usuario;

  perform public.registrar_auditoria('rol_cambiado', 'perfiles', p_usuario,
    jsonb_build_object('antes', v_destino.rol, 'despues', p_rol));
end;
$$;

revoke execute on function
  crear_perfil_invitado(uuid, text, text),
  cambiar_estado_usuario(uuid, boolean),
  cambiar_rol_usuario(uuid, text)
  from public, anon;
grant execute on function
  crear_perfil_invitado(uuid, text, text),
  cambiar_estado_usuario(uuid, boolean),
  cambiar_rol_usuario(uuid, text)
  to authenticated;

-- ============================================================
-- 6. Auditoría de accesos: contraseña, segundo factor y bloqueos
-- ============================================================
-- registro_id es la cuenta afectada; usuario_id, quien hizo la acción (null si fue el sistema).
-- No se guarda el correo: la auditoría lleva identificadores (regla 3).
create function auditar_acceso(p_usuario uuid, p_accion text) returns void
language sql security definer set search_path = '' as $$
  insert into public.auditoria (negocio_id, usuario_id, accion, tabla, registro_id)
  select p.negocio_id,
    (select a.id from public.perfiles a where a.id = (select auth.uid()) and a.negocio_id = p.negocio_id),
    p_accion, 'accesos', p.id
  from public.perfiles p
  where p.id = p_usuario
$$;
revoke execute on function auditar_acceso(uuid, text) from public, anon, authenticated;

create function auditar_contrasena() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.auditar_acceso(new.id, 'contrasena_cambiada');
  return null;
end;
$$;
revoke execute on function auditar_contrasena() from public, anon, authenticated;

create trigger usuarios_contrasena_auditoria
  after update of encrypted_password on auth.users
  for each row
  when (old.encrypted_password is distinct from new.encrypted_password)
  execute function auditar_contrasena();

create function auditar_segundo_factor() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.status = 'verified' then
      perform public.auditar_acceso(old.user_id, 'segundo_factor_eliminado');
    end if;
  elsif new.status = 'verified' and old.status is distinct from new.status then
    perform public.auditar_acceso(new.user_id, 'segundo_factor_activado');
  end if;
  return null;
end;
$$;
revoke execute on function auditar_segundo_factor() from public, anon, authenticated;

create trigger segundo_factor_auditoria
  after update or delete on auth.mfa_factors
  for each row execute function auditar_segundo_factor();

create function auditar_bloqueo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.auditar_acceso(u.id, 'cuenta_bloqueada')
  from auth.users u
  where lower(u.email) = new.correo;
  return null;
end;
$$;
revoke execute on function auditar_bloqueo() from public, anon, authenticated;

create trigger intentos_login_auditoria
  after update of bloqueado_hasta on intentos_login
  for each row
  when (new.bloqueado_hasta is not null
        and old.bloqueado_hasta is distinct from new.bloqueado_hasta)
  execute function auditar_bloqueo();

-- ============================================================
-- 7. Cambios en los datos del negocio: qué campos cambiaron, sin los valores
-- ============================================================
create function auditar_negocio() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_campos jsonb;
begin
  select jsonb_agg(d.key order by d.key) into v_campos
  from jsonb_each(to_jsonb(new)) d
  where d.value is distinct from to_jsonb(old) -> d.key;
  if v_campos is null then return null; end if;

  insert into public.auditoria (negocio_id, usuario_id, accion, tabla, registro_id, detalle)
  values (
    new.id,
    (select id from public.perfiles where id = (select auth.uid()) and negocio_id = new.id),
    'editar', 'negocios', new.id, jsonb_build_object('campos', v_campos)
  );
  return null;
end;
$$;
revoke execute on function auditar_negocio() from public, anon, authenticated;

create trigger negocios_auditoria
  after update on negocios
  for each row execute function auditar_negocio();
