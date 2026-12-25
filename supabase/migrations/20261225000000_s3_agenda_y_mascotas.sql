-- S3 · Agenda y mascotas: dueños, mascotas, profesionales, citas sin cruces y reserva en línea.
-- Criterio de la fase: dos reservas del mismo turno, solo entra una (restricción de exclusión).
-- Ver docs/BASE-DE-DATOS.md (La regla principal, en la base) y DECISIONES.md D-22 a D-24.

create extension if not exists btree_gist with schema extensions;

-- extras necesita la llave compuesta para que cita_extras no cruce negocios
alter table extras add constraint extras_id_negocio_unico unique (id, negocio_id);

-- ============================================================
-- Dueños y mascotas (datos personales: CUMPLIMIENTO.md §2)
-- ============================================================
create table duenos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  nombre text not null check (length(btrim(nombre)) between 2 and 80),
  -- Siempre en formato internacional de Ecuador: 593 + 9 dígitos
  celular text not null check (celular ~ '^593[0-9]{9}$'),
  correo text check (correo is null or (correo = lower(btrim(correo)) and correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  unique (id, negocio_id),
  unique (negocio_id, celular)
);
comment on table duenos is 'Dueños de mascotas. Nombre, celular y correo opcional: CUMPLIMIENTO.md §2 (turnos y avisos; 24 meses sin actividad).';

create table mascotas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  dueno_id uuid not null,
  nombre text not null check (length(btrim(nombre)) between 1 and 40),
  especie text not null default 'perro' check (especie in ('perro', 'gato')),
  raza text check (length(raza) <= 60),
  tamano text not null check (tamano in ('pequeno', 'mediano', 'grande')),
  nacimiento date,
  alergias text check (length(alergias) <= 300),
  notas_manejo text check (length(notas_manejo) <= 500),
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  unique (id, negocio_id),
  foreign key (dueno_id, negocio_id) references duenos (id, negocio_id)
);
create index mascotas_dueno_idx on mascotas (dueno_id);
create index mascotas_negocio_nombre_idx on mascotas (negocio_id, lower(nombre));

-- ============================================================
-- Profesionales: quien atiende. Puede tener o no cuenta en el panel.
-- ============================================================
create table profesionales (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  perfil_id uuid,
  nombre text not null check (length(btrim(nombre)) between 2 and 60),
  tipo text not null check (tipo in ('peluquero', 'veterinario')),
  orden int not null default 0,
  activo boolean not null default true,
  unique (id, negocio_id),
  unique (perfil_id),
  foreign key (perfil_id, negocio_id) references perfiles (id, negocio_id)
);

-- ============================================================
-- Citas: la regla principal vive aquí (D-03)
-- ============================================================
create table citas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  mascota_id uuid not null,
  profesional_id uuid not null,
  servicio_id uuid not null,
  tamano text not null check (tamano in ('pequeno', 'mediano', 'grande')),
  nudos boolean not null default false,
  periodo tstzrange not null check (not isempty(periodo) and lower_inc(periodo) and not upper_inc(periodo)),
  -- Precios copiados al reservar: un cambio de tarifa no altera el historial
  precio_servicio numeric(10,2) not null check (precio_servicio >= 0),
  total numeric(10,2) not null check (total >= 0),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'confirmada', 'cancelada', 'no_asistio', 'atendida')),
  origen text not null check (origen in ('web', 'panel')),
  notas text check (length(notas) <= 300),
  motivo_cancelacion text check (length(motivo_cancelacion) <= 200),
  creado_por uuid references perfiles(id),
  creado_en timestamptz not null default now(),
  unique (id, negocio_id),
  foreign key (mascota_id, negocio_id) references mascotas (id, negocio_id),
  foreign key (profesional_id, negocio_id) references profesionales (id, negocio_id),
  foreign key (servicio_id, negocio_id) references servicios (id, negocio_id),
  constraint profesional_sin_cruce exclude using gist
    (profesional_id with =, periodo with &&) where (estado <> 'cancelada'),
  constraint mascota_sin_cruce exclude using gist
    (mascota_id with =, periodo with &&) where (estado <> 'cancelada')
);
create index citas_negocio_inicio_idx on citas (negocio_id, lower(periodo));
create index citas_mascota_idx on citas (mascota_id);

create table cita_extras (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  cita_id uuid not null,
  extra_id uuid not null,
  precio numeric(10,2) not null check (precio >= 0),
  minutos int not null check (minutos >= 0),
  unique (cita_id, extra_id),
  foreign key (cita_id, negocio_id) references citas (id, negocio_id),
  foreign key (extra_id, negocio_id) references extras (id, negocio_id)
);

-- ============================================================
-- RLS
-- ============================================================
alter table duenos enable row level security;
alter table mascotas enable row level security;
alter table profesionales enable row level security;
alter table citas enable row level security;
alter table cita_extras enable row level security;

-- Dueños: el peluquero no ve celulares ni correos (README, Roles)
create policy duenos_lectura on duenos for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('recepcion', 'veterinario', 'gerencia'));
create policy duenos_alta on duenos for insert to authenticated
  with check (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('recepcion', 'gerencia'));
create policy duenos_edicion on duenos for update to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('recepcion', 'gerencia'))
  with check (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('recepcion', 'gerencia'));

-- Mascotas: todo el equipo las ve; el peluquero y la veterinaria actualizan notas y alergias
create policy mascotas_lectura on mascotas for select to authenticated
  using (negocio_id = (select mi_negocio()));
create policy mascotas_alta on mascotas for insert to authenticated
  with check (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('recepcion', 'gerencia'));
create policy mascotas_edicion on mascotas for update to authenticated
  using (negocio_id = (select mi_negocio()))
  with check (negocio_id = (select mi_negocio()));

create policy profesionales_lectura on profesionales for select to authenticated
  using (negocio_id = (select mi_negocio()));
create policy profesionales_alta on profesionales for insert to authenticated
  with check (negocio_id = (select mi_negocio()) and (select mi_rol()) = 'gerencia');
create policy profesionales_edicion on profesionales for update to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) = 'gerencia')
  with check (negocio_id = (select mi_negocio()) and (select mi_rol()) = 'gerencia');

-- Citas: el peluquero ve solo las suyas. Sin insert ni update: solo cambian mediante funciones.
create function mi_profesional() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.profesionales
  where perfil_id = (select auth.uid()) and negocio_id = public.mi_negocio() and activo
$$;
revoke execute on function mi_profesional() from public, anon;
grant execute on function mi_profesional() to authenticated;

create policy citas_lectura on citas for select to authenticated
  using (negocio_id = (select mi_negocio())
    and ((select mi_rol()) <> 'peluquero' or profesional_id = (select mi_profesional())));
create policy cita_extras_lectura on cita_extras for select to authenticated
  using (negocio_id = (select mi_negocio())
    and exists (select 1 from citas c where c.id = cita_id));

revoke insert, update, delete, truncate on citas, cita_extras from authenticated;
revoke delete, truncate on duenos, mascotas, profesionales from authenticated;

-- ============================================================
-- Auditoría: citas con sus valores (no tienen datos personales); dueños y mascotas solo
-- con los nombres de los campos cambiados (regla 3)
-- ============================================================
create function auditar_campos() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_campos jsonb;
begin
  select jsonb_agg(d.key order by d.key) into v_campos
  from jsonb_each(to_jsonb(new)) d
  where d.key not in ('id', 'negocio_id', 'creado_en')
    and (tg_op = 'INSERT' or d.value is distinct from to_jsonb(old) -> d.key);
  if v_campos is null then return null; end if;

  insert into public.auditoria (negocio_id, usuario_id, accion, tabla, registro_id, detalle)
  values (
    new.negocio_id,
    (select id from public.perfiles where id = (select auth.uid()) and negocio_id = new.negocio_id),
    case tg_op when 'INSERT' then 'crear' else 'editar' end,
    tg_table_name, new.id, jsonb_build_object('campos', v_campos)
  );
  return null;
end;
$$;
revoke execute on function auditar_campos() from public, anon, authenticated;

create trigger duenos_auditoria after insert or update on duenos
  for each row execute function auditar_campos();
create trigger mascotas_auditoria after insert or update on mascotas
  for each row execute function auditar_campos();
create trigger profesionales_auditoria after insert or update on profesionales
  for each row execute function auditar_campos();

create function auditar_cita() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.auditoria (negocio_id, usuario_id, accion, tabla, registro_id, detalle)
  values (
    new.negocio_id,
    (select id from public.perfiles where id = (select auth.uid()) and negocio_id = new.negocio_id),
    case when tg_op = 'INSERT' then 'crear' else 'cambiar_estado' end,
    'citas', new.id,
    case when tg_op = 'INSERT' then
      jsonb_build_object('origen', new.origen, 'estado', new.estado, 'inicio', lower(new.periodo),
        'profesional_id', new.profesional_id, 'servicio_id', new.servicio_id, 'total', new.total)
    else
      -- El motivo de cancelación es texto libre: solo se anota que existe
      jsonb_build_object('antes', old.estado, 'despues', new.estado,
        'con_motivo', new.motivo_cancelacion is not null)
    end
  );
  return null;
end;
$$;
revoke execute on function auditar_cita() from public, anon, authenticated;

create trigger citas_auditoria after insert or update of estado on citas
  for each row execute function auditar_cita();

-- ============================================================
-- Cálculo de precio y duración (D-04: el servidor calcula, nunca el navegador)
-- ============================================================
create function cotizar_cita(
  p_negocio uuid, p_servicio uuid, p_tamano text, p_nudos boolean, p_extras uuid[],
  out precio_servicio numeric, out total numeric, out minutos int, out tipo_profesional text,
  out nombre_servicio text
)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_s public.servicios;
  v_t public.servicio_tamanos;
  v_extras uuid[] := array(select distinct x from unnest(coalesce(p_extras, '{}')) x);
  v_n int;
  v_precio_extras numeric;
  v_min_extras int;
begin
  if p_tamano is null or p_tamano not in ('pequeno', 'mediano', 'grande') then
    raise exception using errcode = '22023', message = 'tamano_invalido';
  end if;
  select * into v_s from public.servicios
  where id = p_servicio and negocio_id = p_negocio and activo;
  if not found then
    raise exception using errcode = 'P0002', message = 'servicio_no_disponible';
  end if;
  select * into v_t from public.servicio_tamanos where servicio_id = v_s.id and tamano = p_tamano;

  precio_servicio := v_s.precio_base + coalesce(v_t.recargo, 0)
    + case when p_nudos then v_s.recargo_nudos else 0 end;
  minutos := v_s.duracion_min + coalesce(v_t.minutos_extra, 0)
    + case when p_nudos then v_s.minutos_nudos else 0 end;

  select count(*), coalesce(sum(e.precio), 0), coalesce(sum(e.minutos), 0)
  into v_n, v_precio_extras, v_min_extras
  from public.extras e where e.negocio_id = p_negocio and e.activo and e.id = any (v_extras);
  if v_n <> cardinality(v_extras) then
    raise exception using errcode = 'P0002', message = 'extra_no_disponible';
  end if;

  total := precio_servicio + v_precio_extras;
  minutos := minutos + v_min_extras;
  tipo_profesional := case when v_s.tipo = 'consulta' then 'veterinario' else 'peluquero' end;
  nombre_servicio := v_s.nombre;
end;
$$;
revoke execute on function cotizar_cita(uuid, uuid, text, boolean, uuid[]) from public, anon, authenticated;

-- Horario de un día: primero los días especiales, luego la semana. Sin filas = cerrado.
create function franja_del_dia(p_negocio uuid, p_fecha date)
returns table (abre time, cierra time)
language sql stable security definer set search_path = '' as $$
  with especial as (
    select x.cerrado, x.abre, x.cierra from public.excepciones_horario x
    where x.negocio_id = p_negocio and x.fecha = p_fecha and x.activo
  ),
  semanal as (
    select h.cerrado, h.abre, h.cierra from public.horario_atencion h
    where h.negocio_id = p_negocio and h.dia_semana = extract(isodow from p_fecha)
      and not exists (select 1 from especial)
  )
  select abre, cierra from (select * from especial union all select * from semanal) f
  where not f.cerrado
$$;
revoke execute on function franja_del_dia(uuid, date) from public, anon, authenticated;

-- Inicios cada 30 minutos donde cabe la duración completa, con cada profesional libre.
-- Solo desde 30 minutos después de ahora.
create function huecos_libres(
  p_negocio uuid, p_tipo text, p_minutos int, p_fecha date, p_profesional uuid default null
)
returns table (inicio timestamptz, profesional_id uuid)
language sql stable security definer set search_path = '' as $$
  with zona as (
    select n.zona_horaria as z from public.negocios n where n.id = p_negocio and n.activo
  ),
  candidatos as (
    select (t at time zone zona.z) as inicio
    from zona, public.franja_del_dia(p_negocio, p_fecha) f,
      generate_series((p_fecha + f.abre)::timestamp,
                      (p_fecha + f.cierra)::timestamp - make_interval(mins => p_minutos),
                      interval '30 minutes') t
  )
  select c.inicio, pr.id
  from candidatos c
  join public.profesionales pr
    on pr.negocio_id = p_negocio and pr.activo and pr.tipo = p_tipo
   and (p_profesional is null or pr.id = p_profesional)
  where c.inicio > now() + interval '30 minutes'
    and not exists (
      select 1 from public.citas ci
      where ci.profesional_id = pr.id and ci.estado <> 'cancelada'
        and ci.periodo && tstzrange(c.inicio, c.inicio + make_interval(mins => p_minutos))
    )
  order by c.inicio, pr.orden, pr.id
$$;
revoke execute on function huecos_libres(uuid, text, int, date, uuid) from public, anon, authenticated;

-- Crea la cita probando cada profesional libre. Si dos personas reservan a la vez, la
-- restricción de exclusión deja entrar a una sola; la otra prueba con el siguiente profesional.
create function crear_cita(
  p_negocio uuid, p_mascota uuid, p_servicio uuid, p_tamano text, p_nudos boolean,
  p_extras uuid[], p_inicio timestamptz, p_profesional uuid, p_origen text, p_estado text,
  p_notas text, p_creado_por uuid
)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_c record;
  v_zona text;
  v_prof uuid;
  v_cita uuid;
  v_restriccion text;
begin
  select * into v_c from public.cotizar_cita(p_negocio, p_servicio, p_tamano, p_nudos, p_extras);
  select zona_horaria into v_zona from public.negocios where id = p_negocio;

  for v_prof in
    select h.profesional_id from public.huecos_libres(
      p_negocio, v_c.tipo_profesional, v_c.minutos, (p_inicio at time zone v_zona)::date, p_profesional) h
    where h.inicio = p_inicio
  loop
    begin
      insert into public.citas (negocio_id, mascota_id, profesional_id, servicio_id, tamano, nudos,
        periodo, precio_servicio, total, estado, origen, notas, creado_por)
      values (p_negocio, p_mascota, v_prof, p_servicio, p_tamano, coalesce(p_nudos, false),
        tstzrange(p_inicio, p_inicio + make_interval(mins => v_c.minutos)),
        v_c.precio_servicio, v_c.total, p_estado, p_origen, nullif(btrim(p_notas), ''), p_creado_por)
      returning id into v_cita;

      insert into public.cita_extras (negocio_id, cita_id, extra_id, precio, minutos)
      select p_negocio, v_cita, e.id, e.precio, e.minutos
      from public.extras e where e.negocio_id = p_negocio and e.id = any (coalesce(p_extras, '{}'));
      return v_cita;
    exception when exclusion_violation then
      get stacked diagnostics v_restriccion = constraint_name;
      -- La mascota ya tiene otra cita a esa hora: no sirve probar con otro profesional
      if v_restriccion = 'mascota_sin_cruce' then
        raise exception using errcode = 'P0001', message = 'mascota_ocupada';
      end if;
      -- Otro profesional libre, si queda
    end;
  end loop;

  raise exception using errcode = 'P0001', message = 'turno_ocupado';
end;
$$;
revoke execute on function crear_cita(uuid, uuid, uuid, text, boolean, uuid[], timestamptz, uuid, text, text, text, uuid)
  from public, anon, authenticated;

-- ============================================================
-- Funciones que llama la web (sin sesión, con el secreto del servidor: D-17)
-- ============================================================
create function turnos_disponibles(
  p_secreto text, p_slug text, p_servicio uuid, p_tamano text, p_nudos boolean,
  p_extras uuid[], p_fecha date
)
returns table (inicio timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_negocio uuid;
  v_zona text;
  v_c record;
begin
  perform public.exigir_secreto_servidor(p_secreto);
  select id, zona_horaria into v_negocio, v_zona from public.negocios where slug = p_slug and activo;
  if v_negocio is null then
    raise exception using errcode = 'P0002', message = 'negocio_no_encontrado';
  end if;
  -- Solo los próximos 30 días
  if p_fecha < (now() at time zone v_zona)::date or p_fecha > (now() at time zone v_zona)::date + 30 then
    return;
  end if;
  select * into v_c from public.cotizar_cita(v_negocio, p_servicio, p_tamano, p_nudos, p_extras);
  return query
    select distinct h.inicio from public.huecos_libres(v_negocio, v_c.tipo_profesional, v_c.minutos, p_fecha) h
    order by h.inicio;
end;
$$;

-- Reserva desde la web: busca o crea al dueño por celular y a la mascota por nombre.
-- Un dueño existente no cambia de nombre desde la web (nadie sobrescribe datos ajenos).
create function reservar_turno_web(
  p_secreto text, p_ip text, p_slug text, p_servicio uuid, p_tamano text, p_nudos boolean,
  p_extras uuid[], p_inicio timestamptz, p_nombre text, p_celular text, p_mascota text,
  p_raza text, p_version_aviso text
)
returns table (cita_id uuid, total numeric, minutos int, inicio timestamptz, servicio text)
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid;
  v_dueno uuid;
  v_mascota uuid;
  v_cita uuid;
  v_c record;
  v_ip text := encode(sha256(convert_to(left(coalesce(nullif(btrim(p_ip), ''), 'desconocida'), 64), 'UTF8')), 'hex');
begin
  perform public.exigir_secreto_servidor(p_secreto);
  select id into v_negocio from public.negocios where slug = p_slug and activo;
  if v_negocio is null then
    raise exception using errcode = 'P0002', message = 'negocio_no_encontrado';
  end if;
  if p_celular !~ '^593[0-9]{9}$' then
    raise exception using errcode = '22023', message = 'celular_invalido';
  end if;
  if length(btrim(coalesce(p_version_aviso, ''))) = 0 then
    raise exception using errcode = '22023', message = 'falta_aviso';
  end if;

  -- 5 reservas por hora desde la misma IP y 3 por celular al día
  if not public.consumir_cuota('reserva-ip:' || v_ip, 5, 3600)
     or not public.consumir_cuota('reserva-cel:' || encode(sha256(convert_to(p_celular, 'UTF8')), 'hex'), 3, 86400) then
    raise exception using errcode = 'P0001', message = 'demasiadas_reservas';
  end if;

  select id into v_dueno from public.duenos where negocio_id = v_negocio and celular = p_celular;
  if v_dueno is null then
    insert into public.duenos (negocio_id, nombre, celular)
    values (v_negocio, btrim(p_nombre), p_celular) returning id into v_dueno;
  end if;

  select id into v_mascota from public.mascotas
  where dueno_id = v_dueno and lower(btrim(nombre)) = lower(btrim(p_mascota)) and activo
  order by creado_en limit 1;
  if v_mascota is null then
    insert into public.mascotas (negocio_id, dueno_id, nombre, raza, tamano)
    values (v_negocio, v_dueno, btrim(p_mascota), nullif(btrim(p_raza), ''), p_tamano)
    returning id into v_mascota;
  end if;

  -- Constancia de que vio el aviso de privacidad al reservar (CUMPLIMIENTO.md §4)
  if not exists (
    select 1 from public.consentimientos
    where negocio_id = v_negocio and titular_tipo = 'dueno' and titular_id = v_dueno
      and finalidad = 'aviso_reserva' and version_politica = p_version_aviso and retirado_en is null
  ) then
    insert into public.consentimientos (negocio_id, titular_tipo, titular_id, finalidad, version_politica, canal)
    values (v_negocio, 'dueno', v_dueno, 'aviso_reserva', p_version_aviso, 'web');
  end if;

  v_cita := public.crear_cita(v_negocio, v_mascota, p_servicio, p_tamano, p_nudos, p_extras,
    p_inicio, null, 'web', 'pendiente', null, null);
  select * into v_c from public.cotizar_cita(v_negocio, p_servicio, p_tamano, p_nudos, p_extras);
  return query select v_cita, v_c.total, v_c.minutos, p_inicio, v_c.nombre_servicio;
end;
$$;

revoke execute on function turnos_disponibles(text, text, uuid, text, boolean, uuid[], date) from public;
revoke execute on function reservar_turno_web(text, text, text, uuid, text, boolean, uuid[], timestamptz, text, text, text, text, text) from public;
grant execute on function
  turnos_disponibles(text, text, uuid, text, boolean, uuid[], date),
  reservar_turno_web(text, text, text, uuid, text, boolean, uuid[], timestamptz, text, text, text, text, text)
  to anon, authenticated;

-- ============================================================
-- Funciones del panel (con sesión; el negocio sale de mi_negocio())
-- ============================================================
create function exigir_rol(p_roles text[]) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
begin
  if v_negocio is null or public.mi_rol() <> all (p_roles) then
    raise exception using errcode = '42501', message = 'sin_permiso';
  end if;
  return v_negocio;
end;
$$;
revoke execute on function exigir_rol(text[]) from public, anon, authenticated;

create function turnos_disponibles_panel(
  p_servicio uuid, p_tamano text, p_nudos boolean, p_extras uuid[], p_fecha date,
  p_profesional uuid default null
)
returns table (inicio timestamptz, profesional_id uuid, profesional text, total numeric, minutos int)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['recepcion', 'gerencia']);
  v_c record;
begin
  select * into v_c from public.cotizar_cita(v_negocio, p_servicio, p_tamano, p_nudos, p_extras);
  return query
    select h.inicio, h.profesional_id, pr.nombre, v_c.total, v_c.minutos
    from public.huecos_libres(v_negocio, v_c.tipo_profesional, v_c.minutos, p_fecha, p_profesional) h
    join public.profesionales pr on pr.id = h.profesional_id;
end;
$$;

create function reservar_turno_panel(
  p_mascota uuid, p_servicio uuid, p_nudos boolean, p_extras uuid[], p_inicio timestamptz,
  p_profesional uuid default null, p_notas text default null
)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['recepcion', 'gerencia']);
  v_tamano text;
begin
  select tamano into v_tamano from public.mascotas
  where id = p_mascota and negocio_id = v_negocio and activo;
  if v_tamano is null then
    raise exception using errcode = 'P0002', message = 'mascota_no_encontrada';
  end if;
  return public.crear_cita(v_negocio, p_mascota, p_servicio, v_tamano, p_nudos, p_extras,
    p_inicio, p_profesional, 'panel', 'confirmada', p_notas, (select auth.uid()));
end;
$$;

-- Recepción y gerencia cambian cualquier cita abierta; quien atiende marca las suyas
-- como atendida o no asistió. Cancelada y atendida son estados finales.
create function cambiar_estado_cita(p_cita uuid, p_estado text, p_motivo text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_rol text := public.mi_rol();
  v_cita public.citas;
begin
  if v_negocio is null then
    raise exception using errcode = '42501', message = 'sin_permiso';
  end if;
  if p_estado not in ('confirmada', 'cancelada', 'no_asistio', 'atendida') then
    raise exception using errcode = '22023', message = 'estado_invalido';
  end if;
  select * into v_cita from public.citas where id = p_cita and negocio_id = v_negocio for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'cita_no_encontrada';
  end if;
  if v_rol not in ('recepcion', 'gerencia') and not (
    p_estado in ('atendida', 'no_asistio') and v_cita.profesional_id = public.mi_profesional()
  ) then
    raise exception using errcode = '42501', message = 'sin_permiso';
  end if;
  if v_cita.estado in ('cancelada', 'atendida') then
    raise exception using errcode = 'P0001', message = 'cita_cerrada';
  end if;
  if p_estado = 'cancelada' and length(btrim(coalesce(p_motivo, ''))) < 3 then
    raise exception using errcode = '22023', message = 'falta_motivo';
  end if;

  update public.citas
  set estado = p_estado,
      motivo_cancelacion = case when p_estado = 'cancelada' then left(btrim(p_motivo), 200) end
  where id = p_cita;
end;
$$;

revoke execute on function turnos_disponibles_panel(uuid, text, boolean, uuid[], date, uuid) from public, anon;
revoke execute on function reservar_turno_panel(uuid, uuid, boolean, uuid[], timestamptz, uuid, text) from public, anon;
revoke execute on function cambiar_estado_cita(uuid, text, text) from public, anon;
grant execute on function
  turnos_disponibles_panel(uuid, text, boolean, uuid[], date, uuid),
  reservar_turno_panel(uuid, uuid, boolean, uuid[], timestamptz, uuid, text),
  cambiar_estado_cita(uuid, text, text)
  to authenticated;
