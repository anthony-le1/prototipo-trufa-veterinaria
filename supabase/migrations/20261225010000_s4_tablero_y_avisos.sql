-- S4 · Tablero del día: visitas con etapas, historial que no se edita y cola de avisos.
-- Criterio de la fase: el aviso «ya está lista» se envía una sola vez (clave_unica + toma con
-- skip locked). Ver docs/BASE-DE-DATOS.md (Tareas programadas) y DECISIONES.md D-26 a D-28.

-- ============================================================
-- Visitas: una por cita, con su etapa actual
-- ============================================================
create table visitas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  cita_id uuid not null unique,
  etapa text not null default 'recibida'
    check (etapa in ('recibida', 'bano', 'secado', 'corte', 'lista', 'entregada')),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (id, negocio_id),
  foreign key (cita_id, negocio_id) references citas (id, negocio_id)
);

-- Cada cambio de etapa, con quién y cuándo. Solo se agrega: nunca se edita ni se borra.
create table visita_eventos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  visita_id uuid not null,
  etapa text not null check (etapa in ('recibida', 'bano', 'secado', 'corte', 'lista', 'entregada')),
  creado_por uuid references perfiles(id),
  creado_en timestamptz not null default now(),
  foreign key (visita_id, negocio_id) references visitas (id, negocio_id)
);
create index visita_eventos_visita_idx on visita_eventos (visita_id, creado_en);

create function eventos_intocables() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception using errcode = '42501', message = 'El historial de la visita no se edita ni se borra';
end;
$$;
create trigger visita_eventos_intocables before update or delete on visita_eventos
  for each row execute function eventos_intocables();
create trigger visita_eventos_sin_vaciar before truncate on visita_eventos
  for each statement execute function eventos_intocables();

-- ============================================================
-- Avisos: cola con clave única. Un mismo hecho (p. ej. «lista:<visita>») entra una vez.
-- Guarda el celular del dueño: dato personal con plazo de 90 días (CUMPLIMIENTO.md §6).
-- ============================================================
create table avisos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  tipo text not null check (tipo in ('lista')),
  canal text not null check (canal in ('whatsapp', 'correo')),
  destinatario text not null check (length(destinatario) <= 120),
  datos jsonb not null default '{}',
  clave_unica text not null check (length(clave_unica) <= 120),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'enviando', 'enviado', 'simulado', 'fallido')),
  intentos int not null default 0,
  ultimo_error text check (length(ultimo_error) <= 200),
  visita_id uuid,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  enviado_en timestamptz,
  unique (negocio_id, clave_unica),
  foreign key (visita_id, negocio_id) references visitas (id, negocio_id)
);
create index avisos_pendientes_idx on avisos (creado_en) where estado in ('pendiente', 'enviando');
comment on table avisos is 'Cola de avisos. clave_unica evita duplicados; se borran a los 90 días (borrar_avisos_vencidos).';

-- ============================================================
-- RLS: se lee según lo que deja ver citas; nadie escribe directo (solo funciones)
-- ============================================================
alter table visitas enable row level security;
alter table visita_eventos enable row level security;
alter table avisos enable row level security;

create policy visitas_lectura on visitas for select to authenticated
  using (negocio_id = (select mi_negocio()) and exists (select 1 from citas c where c.id = cita_id));
create policy visita_eventos_lectura on visita_eventos for select to authenticated
  using (negocio_id = (select mi_negocio()) and exists (select 1 from visitas v where v.id = visita_id));
-- El estado del aviso lo ven quienes atienden al dueño (tiene su celular)
create policy avisos_lectura on avisos for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('recepcion', 'gerencia'));

revoke insert, update, delete, truncate on visitas, visita_eventos, avisos from authenticated;

-- ============================================================
-- Funciones del tablero
-- ============================================================
create function orden_etapa(p_etapa text) returns int
language sql immutable set search_path = '' as $$
  select array_position(array['recibida', 'bano', 'secado', 'corte', 'lista', 'entregada'], p_etapa)
$$;
revoke execute on function orden_etapa(text) from public, anon;

-- Recepción recibe a la mascota: la visita empieza y la cita queda confirmada
create function recibir_mascota(p_cita uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['recepcion', 'gerencia']);
  v_cita public.citas;
  v_visita uuid;
begin
  select * into v_cita from public.citas where id = p_cita and negocio_id = v_negocio for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'cita_no_encontrada';
  end if;
  if v_cita.estado not in ('pendiente', 'confirmada') then
    raise exception using errcode = 'P0001', message = 'cita_cerrada';
  end if;

  insert into public.visitas (negocio_id, cita_id) values (v_negocio, p_cita)
  on conflict (cita_id) do nothing
  returning id into v_visita;
  if v_visita is null then
    raise exception using errcode = 'P0001', message = 'ya_recibida';
  end if;

  insert into public.visita_eventos (negocio_id, visita_id, etapa, creado_por)
  values (v_negocio, v_visita, 'recibida', (select auth.uid()));
  if v_cita.estado = 'pendiente' then
    update public.citas set estado = 'confirmada' where id = p_cita;
  end if;
  return v_visita;
end;
$$;

-- Mueve la visita hacia adelante. Al llegar a «lista» encola un solo aviso; al entregar, la
-- cita queda atendida. El peluquero mueve solo sus visitas y no entrega.
create function avanzar_visita(p_visita uuid, p_etapa text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.mi_negocio();
  v_rol text := public.mi_rol();
  v_visita public.visitas;
  v_cita public.citas;
  v_tipo text;
  v_dueno record;
  v_aviso uuid;
begin
  if v_negocio is null then
    raise exception using errcode = '42501', message = 'sin_permiso';
  end if;
  if public.orden_etapa(p_etapa) is null then
    raise exception using errcode = '22023', message = 'etapa_invalida';
  end if;
  select * into v_visita from public.visitas where id = p_visita and negocio_id = v_negocio for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'visita_no_encontrada';
  end if;
  select * into v_cita from public.citas where id = v_visita.cita_id;
  select tipo into v_tipo from public.servicios where id = v_cita.servicio_id;

  if v_rol not in ('recepcion', 'gerencia') and not (
    v_cita.profesional_id = public.mi_profesional() and p_etapa <> 'entregada'
  ) then
    raise exception using errcode = '42501', message = 'sin_permiso';
  end if;
  if public.orden_etapa(p_etapa) <= public.orden_etapa(v_visita.etapa) then
    raise exception using errcode = 'P0001', message = 'etapa_hacia_atras';
  end if;
  if p_etapa = 'corte' and v_tipo <> 'corte' then
    raise exception using errcode = 'P0001', message = 'sin_corte';
  end if;

  update public.visitas set etapa = p_etapa, actualizado_en = now() where id = p_visita;
  insert into public.visita_eventos (negocio_id, visita_id, etapa, creado_por)
  values (v_negocio, p_visita, p_etapa, (select auth.uid()));

  -- Si se vuelve a marcar «lista» (o dos personas a la vez), la clave única deja un solo aviso
  if p_etapa = 'lista' then
    select d.nombre, d.celular, m.nombre as mascota into v_dueno
    from public.mascotas m join public.duenos d on d.id = m.dueno_id
    where m.id = v_cita.mascota_id;
    insert into public.avisos (negocio_id, tipo, canal, destinatario, datos, clave_unica, visita_id)
    values (v_negocio, 'lista', 'whatsapp', v_dueno.celular,
      jsonb_build_object('nombre', split_part(v_dueno.nombre, ' ', 1), 'mascota', v_dueno.mascota,
        'negocio', (select nombre from public.negocios where id = v_negocio)),
      'lista:' || p_visita, p_visita)
    on conflict (negocio_id, clave_unica) do nothing
    returning id into v_aviso;
  end if;

  if p_etapa = 'entregada' then
    update public.citas set estado = 'atendida' where id = v_cita.id and estado <> 'atendida';
  end if;

  return jsonb_build_object('etapa', p_etapa, 'aviso_nuevo', v_aviso is not null);
end;
$$;

revoke execute on function recibir_mascota(uuid) from public, anon;
revoke execute on function avanzar_visita(uuid, text) from public, anon;
grant execute on function recibir_mascota(uuid), avanzar_visita(uuid, text) to authenticated;

-- ============================================================
-- Envío: solo la Edge Function enviar-avisos (service_role) toma y marca avisos.
-- skip locked: dos envíos a la vez nunca toman el mismo aviso.
-- ============================================================
create function tomar_avisos(p_limite int default 10)
returns table (id uuid, canal text, destinatario text, tipo text, datos jsonb, intentos int)
language sql security definer set search_path = '' as $$
  update public.avisos a
  set estado = 'enviando', intentos = a.intentos + 1, actualizado_en = now()
  where a.id in (
    select x.id from public.avisos x
    where x.intentos < 5
      and (x.estado = 'pendiente'
           -- Un envío que quedó colgado más de 5 minutos se reintenta
           or (x.estado = 'enviando' and x.actualizado_en < now() - interval '5 minutes'))
    order by x.creado_en
    limit least(greatest(p_limite, 1), 50)
    for update skip locked
  )
  returning a.id, a.canal, a.destinatario, a.tipo, a.datos, a.intentos
$$;

create function marcar_aviso(p_aviso uuid, p_estado text, p_error text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_estado not in ('enviado', 'simulado', 'fallido', 'pendiente') then
    raise exception using errcode = '22023', message = 'estado_invalido';
  end if;
  update public.avisos
  set estado = p_estado,
      ultimo_error = left(p_error, 200),
      actualizado_en = now(),
      enviado_en = case when p_estado in ('enviado', 'simulado') then now() end
  where id = p_aviso and estado = 'enviando';
end;
$$;

revoke execute on function tomar_avisos(int) from public, anon, authenticated;
revoke execute on function marcar_aviso(uuid, text, text) from public, anon, authenticated;
grant execute on function tomar_avisos(int), marcar_aviso(uuid, text, text) to service_role;

-- ============================================================
-- Tareas programadas
-- ============================================================
create function borrar_avisos_vencidos() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v int;
begin
  delete from public.avisos where creado_en < now() - interval '90 days';
  get diagnostics v = row_count;
  return v;
end;
$$;
revoke execute on function borrar_avisos_vencidos() from public, anon, authenticated;
select cron.schedule('limpieza-avisos', '10 9 * * *', 'select public.borrar_avisos_vencidos()');

-- Cada minuto llama a la Edge Function enviar-avisos, si Vault tiene su dirección y la clave
-- (las guarda scripts/configurar-local.sh en local; en la nube, el paso de despliegue).
create extension if not exists pg_net with schema extensions;

create function llamar_enviar_avisos() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_url text;
  v_clave text;
begin
  if not exists (select 1 from public.avisos where estado in ('pendiente', 'enviando') and intentos < 5) then
    return;
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'url_funciones';
  select decrypted_secret into v_clave from vault.decrypted_secrets where name = 'clave_servicio';
  if v_url is null or v_clave is null then return; end if;
  perform net.http_post(
    url := v_url || '/enviar-avisos',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_clave, 'Content-Type', 'application/json'),
    body := '{}'::jsonb
  );
end;
$$;
revoke execute on function llamar_enviar_avisos() from public, anon, authenticated;
select cron.schedule('enviar-avisos', '* * * * *', 'select public.llamar_enviar_avisos()');
