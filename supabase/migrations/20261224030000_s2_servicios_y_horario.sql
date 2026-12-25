-- S2 · Sitio y servicios: servicios con precio por tamaño, extras, horario y feriados, más las
-- vistas públicas web_*. Criterio de la fase: el precio de la web sale del panel.
-- Ver docs/BASE-DE-DATOS.md (Tablas propias) y DECISIONES.md D-20.

-- ============================================================
-- servicios: baño, baño y corte, cortes de estilo y consulta
-- ============================================================
create table servicios (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  nombre text not null check (length(btrim(nombre)) between 2 and 60),
  tipo text not null check (tipo in ('bano', 'corte', 'consulta')),
  descripcion text check (length(descripcion) <= 160),
  precio_base numeric(10,2) not null check (precio_base >= 0 and precio_base <= 1000),
  duracion_min int not null check (duracion_min between 5 and 480),
  -- Pelaje con nudos: cuesta y tarda más (solo baño y corte)
  recargo_nudos numeric(10,2) not null default 0 check (recargo_nudos between 0 and 1000),
  minutos_nudos int not null default 0 check (minutos_nudos between 0 and 240),
  -- Foto de public/img (sin extensión); se elige de una lista cerrada en el panel
  imagen text check (imagen ~ '^[a-z0-9-]{1,40}$'),
  -- Destacado en la portada como botón
  en_portada boolean not null default false,
  visible_en_web boolean not null default true,
  orden int not null default 0,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  unique (id, negocio_id),
  unique (negocio_id, nombre)
);
create index servicios_negocio_idx on servicios (negocio_id, orden);

-- Recargo y minutos extra por tamaño. Consulta suele tener recargo 0.
create table servicio_tamanos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  servicio_id uuid not null,
  tamano text not null check (tamano in ('pequeno', 'mediano', 'grande')),
  recargo numeric(10,2) not null default 0 check (recargo between 0 and 1000),
  minutos_extra int not null default 0 check (minutos_extra between 0 and 240),
  unique (servicio_id, tamano),
  foreign key (servicio_id, negocio_id) references servicios (id, negocio_id)
);

create table extras (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  nombre text not null check (length(btrim(nombre)) between 2 and 40),
  precio numeric(10,2) not null check (precio between 0 and 1000),
  minutos int not null default 0 check (minutos between 0 and 120),
  orden int not null default 0,
  activo boolean not null default true,
  unique (negocio_id, nombre)
);

-- ============================================================
-- Horario semanal (1 = lunes … 7 = domingo) y excepciones (feriados, cierres)
-- ============================================================
create table horario_atencion (
  negocio_id uuid not null references negocios(id),
  dia_semana int not null check (dia_semana between 1 and 7),
  cerrado boolean not null default false,
  abre time,
  cierra time,
  primary key (negocio_id, dia_semana),
  check (cerrado or (abre is not null and cierra is not null and abre < cierra))
);

create table excepciones_horario (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  fecha date not null,
  cerrado boolean not null default true,
  abre time,
  cierra time,
  motivo text not null check (length(btrim(motivo)) between 2 and 80),
  activo boolean not null default true,
  unique (negocio_id, fecha),
  check (cerrado or (abre is not null and cierra is not null and abre < cierra))
);

-- ============================================================
-- RLS: todo el equipo lee; solo gerencia crea y edita. Nada se borra: se desactiva.
-- ============================================================
do $$
declare
  t text;
begin
  foreach t in array array['servicios', 'servicio_tamanos', 'extras', 'horario_atencion', 'excepciones_horario']
  loop
    execute format('alter table %I enable row level security', t);
    execute format(
      'create policy %I on %I for select to authenticated using (negocio_id = (select mi_negocio()))',
      t || '_lectura', t);
    execute format(
      'create policy %I on %I for insert to authenticated
         with check (negocio_id = (select mi_negocio()) and (select mi_rol()) = ''gerencia'')',
      t || '_alta', t);
    execute format(
      'create policy %I on %I for update to authenticated
         using (negocio_id = (select mi_negocio()) and (select mi_rol()) = ''gerencia'')
         with check (negocio_id = (select mi_negocio()) and (select mi_rol()) = ''gerencia'')',
      t || '_edicion', t);
  end loop;
end $$;

-- ============================================================
-- Auditoría de cambios de precios y horario (no hay datos personales: se guardan los valores)
-- ============================================================
create function auditar_configuracion() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_nuevo jsonb := to_jsonb(new);
  v_viejo jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  v_cambios jsonb;
  v_negocio uuid := (v_nuevo ->> 'negocio_id')::uuid;
begin
  select jsonb_object_agg(d.key, jsonb_build_object('antes', v_viejo -> d.key, 'despues', d.value))
  into v_cambios
  from jsonb_each(v_nuevo) d
  where d.key not in ('id', 'negocio_id', 'creado_en') and d.value is distinct from v_viejo -> d.key;
  if v_cambios is null then return null; end if;

  insert into public.auditoria (negocio_id, usuario_id, accion, tabla, registro_id, detalle)
  values (
    v_negocio,
    (select id from public.perfiles where id = (select auth.uid()) and negocio_id = v_negocio),
    case tg_op when 'INSERT' then 'crear' else 'editar' end,
    tg_table_name,
    case when v_nuevo ? 'id' then (v_nuevo ->> 'id')::uuid end,
    v_cambios
  );
  return null;
end;
$$;
revoke execute on function auditar_configuracion() from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['servicios', 'servicio_tamanos', 'extras', 'horario_atencion', 'excepciones_horario']
  loop
    execute format(
      'create trigger %I after insert or update on %I for each row execute function auditar_configuracion()',
      t || '_auditoria', t);
  end loop;
end $$;

-- Sin borrado desde la API (ya revocado por defecto en S0); el catálogo se edita, no se borra
revoke delete, truncate on servicios, servicio_tamanos, extras, horario_atencion, excepciones_horario
  from authenticated;

-- ============================================================
-- Vistas públicas web_*: solo columnas elegidas, sin costos ni datos personales.
-- Las lee el sitio sin sesión (anon). Son del dueño (postgres), así que no pasan por RLS:
-- por eso filtran ellas mismas lo activo y visible.
-- ============================================================
create view web_negocios with (security_barrier) as
select n.id, n.slug, n.nombre, n.direccion, n.whatsapp, n.correo, n.zona_horaria
from negocios n
where n.activo;

create view web_servicios with (security_barrier) as
select s.id, n.slug as negocio_slug, s.nombre, s.tipo, s.descripcion, s.precio_base,
  s.duracion_min, s.recargo_nudos, s.minutos_nudos, s.imagen, s.en_portada, s.orden,
  coalesce((
    select jsonb_agg(jsonb_build_object('tamano', t.tamano, 'recargo', t.recargo, 'minutos_extra', t.minutos_extra)
           order by array_position(array['pequeno', 'mediano', 'grande'], t.tamano))
    from servicio_tamanos t where t.servicio_id = s.id
  ), '[]'::jsonb) as tamanos
from servicios s
join negocios n on n.id = s.negocio_id and n.activo
where s.activo and s.visible_en_web;

create view web_extras with (security_barrier) as
select e.id, n.slug as negocio_slug, e.nombre, e.precio, e.minutos, e.orden
from extras e
join negocios n on n.id = e.negocio_id and n.activo
where e.activo;

create view web_horario with (security_barrier) as
select n.slug as negocio_slug, h.dia_semana, h.cerrado, h.abre, h.cierra
from horario_atencion h
join negocios n on n.id = h.negocio_id and n.activo;

-- Excepciones de hoy en adelante (60 días), para avisar feriados en la web
create view web_excepciones with (security_barrier) as
select n.slug as negocio_slug, x.fecha, x.cerrado, x.abre, x.cierra, x.motivo
from excepciones_horario x
join negocios n on n.id = x.negocio_id and n.activo
where x.activo
  and x.fecha between (now() at time zone n.zona_horaria)::date
                  and (now() at time zone n.zona_horaria)::date + 60;

grant select on web_negocios, web_servicios, web_extras, web_horario, web_excepciones
  to anon, authenticated;
