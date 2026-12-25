-- S6 · WhatsApp y recordatorios: agente con menú y palabras clave (la IA sigue apagada, regla 7),
-- bandeja para el equipo, emergencias y recordatorios de vacunas y citas.
-- Criterio de la fase: una emergencia llega a una persona. Ver docs/IA.md y DECISIONES.md D-31 a D-34.

-- ============================================================
-- Datos del negocio para el agente (no salen en la vista pública web_negocios)
-- ============================================================
alter table negocios
  add column celular_guardia text check (celular_guardia ~ '^593[0-9]{9}$'),
  add column perfil_guardia uuid references perfiles(id),
  add column sitio_url text check (sitio_url ~ '^https?://[^ ]+$');
comment on column negocios.celular_guardia is 'Celular de quien atiende emergencias: recibe el aviso al instante.';

-- Preferencia del dueño: escribir BAJA por WhatsApp apaga los recordatorios (CUMPLIMIENTO.md)
alter table duenos add column recordatorios boolean not null default true;

-- Nuevos tipos de aviso
alter table avisos drop constraint avisos_tipo_check;
alter table avisos add constraint avisos_tipo_check
  check (tipo in ('lista', 'respuesta', 'emergencia', 'vacuna', 'cita'));

-- ============================================================
-- Conversaciones y mensajes. El texto se guarda 12 meses (CUMPLIMIENTO.md §6).
-- ============================================================
create table conversaciones (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  celular text not null check (celular ~ '^593[0-9]{9}$'),
  dueno_id uuid,
  estado text not null default 'bot' check (estado in ('bot', 'humano', 'emergencia')),
  asignada_a uuid references perfiles(id),
  emergencia_en timestamptz,
  ultimo_entrante_en timestamptz,
  actualizado_en timestamptz not null default now(),
  creado_en timestamptz not null default now(),
  unique (negocio_id, celular),
  unique (id, negocio_id),
  foreign key (dueno_id, negocio_id) references duenos (id, negocio_id)
);
create index conversaciones_bandeja_idx on conversaciones (negocio_id, actualizado_en desc);

create table mensajes_whatsapp (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  conversacion_id uuid not null,
  direccion text not null check (direccion in ('entrante', 'saliente')),
  autor text not null check (autor in ('cliente', 'agente', 'persona')),
  texto text not null check (length(texto) between 1 and 1500),
  wa_id text check (length(wa_id) <= 200),
  enviado_por uuid references perfiles(id),
  creado_en timestamptz not null default now(),
  -- Meta reintenta los webhooks: el mismo mensaje entra una sola vez
  unique (negocio_id, wa_id),
  foreign key (conversacion_id, negocio_id) references conversaciones (id, negocio_id)
);
create index mensajes_whatsapp_conv_idx on mensajes_whatsapp (conversacion_id, creado_en);

alter table conversaciones enable row level security;
alter table mensajes_whatsapp enable row level security;

-- Las ve quien atiende al público; el peluquero no
create policy conversaciones_lectura on conversaciones for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('recepcion', 'gerencia', 'veterinario'));
create policy mensajes_whatsapp_lectura on mensajes_whatsapp for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('recepcion', 'gerencia', 'veterinario'));
revoke insert, update, delete, truncate on conversaciones, mensajes_whatsapp from authenticated;

-- ============================================================
-- El agente: respuestas fijas con datos de la base. Nunca diagnostica ni demora una emergencia.
-- ============================================================
create function texto_normalizado(p text) returns text
language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(translate(lower(coalesce(p, '')), 'áéíóúüñ', 'aeiouun'), '\s+', ' ', 'g'))
$$;
revoke execute on function texto_normalizado(text) from public, anon;

-- 593990000000 → 099 000 0000 (como lo escribe la gente en Ecuador)
create function telefono_legible(p text) returns text
language sql immutable set search_path = '' as $$
  select case when p ~ '^593[0-9]{9}$'
    then '0' || substr(p, 4, 2) || ' ' || substr(p, 6, 3) || ' ' || substr(p, 9, 4) else p end
$$;
revoke execute on function telefono_legible(text) from public, anon;

create function es_emergencia(p_texto text) returns boolean
language sql immutable set search_path = '' as $$
  select public.texto_normalizado(p_texto) ~
    '(emergencia|urgencia|urgente|sangr|convuls|envenen|veneno|intoxic|atropell|no respira|no puede respirar|se ahoga|ahogando|desmay|inconsciente|mordid|golpe fuerte|parto|se esta muriendo|muriendo)'
$$;
revoke execute on function es_emergencia(text) from public, anon;

-- Agrega un mensaje saliente y lo encola para enviar (una vez, por la clave del mensaje)
create function encolar_saliente(p_conv public.conversaciones, p_texto text, p_autor text, p_perfil uuid)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_msg uuid;
begin
  insert into public.mensajes_whatsapp (negocio_id, conversacion_id, direccion, autor, texto, enviado_por)
  values (p_conv.negocio_id, p_conv.id, 'saliente', p_autor, left(p_texto, 1500), p_perfil)
  returning id into v_msg;
  insert into public.avisos (negocio_id, tipo, canal, destinatario, datos, clave_unica)
  values (p_conv.negocio_id, 'respuesta', 'whatsapp', p_conv.celular,
    jsonb_build_object('texto', left(p_texto, 1500)), 'respuesta:' || v_msg);
  return v_msg;
end;
$$;
revoke execute on function encolar_saliente(public.conversaciones, text, text, uuid) from public, anon, authenticated;

create function atender_mensaje(p_negocio uuid, p_celular text, p_texto text, p_wa_id text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_neg public.negocios;
  v_conv public.conversaciones;
  v_dueno public.duenos;
  v_t text := public.texto_normalizado(p_texto);
  v_resp text;
  v_saludo text;
  v_tel text;
  v_msg uuid;
begin
  if p_celular !~ '^593[0-9]{9}$' then
    raise exception using errcode = '22023', message = 'celular_invalido';
  end if;
  if length(btrim(coalesce(p_texto, ''))) = 0 then
    return jsonb_build_object('respuesta', null, 'estado', null, 'emergencia', false);
  end if;
  select * into v_neg from public.negocios where id = p_negocio and activo;
  if not found then
    raise exception using errcode = 'P0002', message = 'negocio_no_encontrado';
  end if;
  select * into v_dueno from public.duenos where negocio_id = p_negocio and celular = p_celular;

  insert into public.conversaciones (negocio_id, celular, dueno_id)
  values (p_negocio, p_celular, v_dueno.id)
  on conflict (negocio_id, celular) do update set dueno_id = coalesce(excluded.dueno_id, public.conversaciones.dueno_id)
  returning * into v_conv;
  -- Un mensaje a la vez por conversación
  perform 1 from public.conversaciones where id = v_conv.id for update;

  insert into public.mensajes_whatsapp (negocio_id, conversacion_id, direccion, autor, texto, wa_id)
  values (p_negocio, v_conv.id, 'entrante', 'cliente', left(p_texto, 1500), p_wa_id)
  on conflict (negocio_id, wa_id) do nothing
  returning id into v_msg;
  if v_msg is null then
    -- Reintento de Meta: ya se atendió
    return jsonb_build_object('respuesta', null, 'estado', v_conv.estado, 'emergencia', false, 'duplicado', true);
  end if;
  update public.conversaciones set ultimo_entrante_en = now(), actualizado_en = now() where id = v_conv.id;

  v_tel := public.telefono_legible(coalesce(v_neg.whatsapp, v_neg.celular_guardia));

  -- 1. Emergencia: primero el teléfono, después una persona. Nunca se espera al menú.
  if public.es_emergencia(p_texto) then
    update public.conversaciones
    set estado = 'emergencia', emergencia_en = coalesce(emergencia_en, now()),
        asignada_a = coalesce(asignada_a, v_neg.perfil_guardia)
    where id = v_conv.id returning * into v_conv;
    -- Aviso a la guardia: uno por conversación y por hora, aunque escriba varias veces
    insert into public.avisos (negocio_id, tipo, canal, destinatario, datos, clave_unica)
    values (p_negocio, 'emergencia', 'whatsapp', coalesce(v_neg.celular_guardia, v_neg.whatsapp),
      jsonb_build_object('negocio', v_neg.nombre),
      'emergencia:' || v_conv.id || ':' || to_char(now() at time zone 'UTC', 'YYYYMMDDHH24'))
    on conflict (negocio_id, clave_unica) do nothing;
    v_resp := 'Si es una emergencia, llama ahora al ' || coalesce(v_tel, 'teléfono de la clínica')
      || '. Ya avisamos a una persona del equipo y te escribe en minutos. '
      || 'Este asistente automático no puede dar indicaciones médicas.';
    perform public.encolar_saliente(v_conv, v_resp, 'agente', null);
    return jsonb_build_object('respuesta', v_resp, 'estado', v_conv.estado, 'emergencia', true);
  end if;

  -- 2. Si ya la atiende una persona, el agente no interrumpe
  if v_conv.estado <> 'bot' then
    return jsonb_build_object('respuesta', null, 'estado', v_conv.estado, 'emergencia', false);
  end if;

  v_saludo := 'Hola' || coalesce(', ' || split_part(v_dueno.nombre, ' ', 1), '') || '. ';

  if v_t in ('1', 'precio', 'precios', 'servicio', 'servicios', 'cuanto cuesta', 'costo', 'costos') then
    select 'Precios para mascota pequeña (cambian según el tamaño):' || chr(10)
      || string_agg('• ' || s.nombre || ': $' || trim(to_char(s.precio_base, 'FM999990.00')), chr(10) order by s.orden)
    into v_resp
    from public.servicios s where s.negocio_id = p_negocio and s.activo and s.visible_en_web;
    v_resp := coalesce(v_resp, 'Todavía no tenemos precios publicados. Te pasamos con una persona.');
  elsif v_t in ('2', 'horario', 'horarios', 'hora', 'atienden', 'abren') then
    select 'Nuestro horario:' || chr(10) || string_agg('• ' ||
      (array['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'])[h.dia_semana] || ': '
      || case when h.cerrado then 'cerrado' else to_char(h.abre, 'HH24:MI') || ' a ' || to_char(h.cierra, 'HH24:MI') end,
      chr(10) order by h.dia_semana)
    into v_resp
    from public.horario_atencion h where h.negocio_id = p_negocio;
    v_resp := coalesce(v_resp, 'Todavía no tenemos el horario publicado.');
  elsif v_t in ('3', 'reservar', 'reserva', 'turno', 'cita', 'agendar') then
    v_resp := case when v_neg.sitio_url is not null
      then 'Reserva en línea, con precio y horario al momento: ' || v_neg.sitio_url || '/reservar'
      else 'Te pasamos con una persona para agendar.' end;
  elsif v_t in ('4', 'persona', 'humano', 'asesor', 'ayuda', 'hablar con alguien', 'carnet') then
    update public.conversaciones set estado = 'humano' where id = v_conv.id returning * into v_conv;
    v_resp := 'Listo, te atiende una persona del equipo en el horario de atención.';
  elsif v_t in ('baja', 'stop', 'no mas recordatorios') then
    update public.duenos set recordatorios = false where id = v_dueno.id;
    v_resp := 'Listo, no te enviaremos más recordatorios. Escribe ALTA para volver a recibirlos.';
  elsif v_t = 'alta' then
    update public.duenos set recordatorios = true where id = v_dueno.id;
    v_resp := 'Listo, volverás a recibir los recordatorios de citas y vacunas.';
  else
    v_resp := v_saludo || 'Soy el asistente automático de ' || v_neg.nombre || '. Escribe un número:' || chr(10)
      || '1 Precios' || chr(10) || '2 Horario' || chr(10) || '3 Reservar turno' || chr(10)
      || '4 Hablar con una persona' || chr(10)
      || 'Si es una emergencia, escribe EMERGENCIA o llama al ' || coalesce(v_tel, 'teléfono de la clínica') || '.';
  end if;

  -- Si el menú mandó a una persona (p. ej. sin datos), la conversación pasa a la bandeja
  if v_resp like '%Te pasamos con una persona%' then
    update public.conversaciones set estado = 'humano' where id = v_conv.id returning * into v_conv;
  end if;
  perform public.encolar_saliente(v_conv, v_resp, 'agente', null);
  return jsonb_build_object('respuesta', v_resp, 'estado', v_conv.estado, 'emergencia', false);
end;
$$;
revoke execute on function atender_mensaje(uuid, text, text, text) from public, anon, authenticated;

-- Entrada real: el webhook de WhatsApp (Edge Function con la clave de servicio)
create function recibir_whatsapp(p_slug text, p_celular text, p_texto text, p_wa_id text) returns jsonb
language sql security definer set search_path = '' as $$
  select public.atender_mensaje((select id from public.negocios where slug = p_slug), p_celular, p_texto, p_wa_id)
$$;
revoke execute on function recibir_whatsapp(text, text, text, text) from public, anon, authenticated;
grant execute on function recibir_whatsapp(text, text, text, text) to service_role;

-- Simulador del panel: solo celulares ficticios 593990000xxx, para no escribirle a nadie real
create function probar_agente(p_celular text, p_texto text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['recepcion', 'gerencia']);
begin
  if p_celular !~ '^593990000[0-9]{3}$' then
    raise exception using errcode = '22023', message = 'celular_no_ficticio';
  end if;
  return public.atender_mensaje(v_negocio, p_celular, left(p_texto, 1500), 'prueba:' || gen_random_uuid());
end;
$$;

-- ============================================================
-- La bandeja del equipo
-- ============================================================
create function responder_conversacion(p_conv uuid, p_texto text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['recepcion', 'gerencia', 'veterinario']);
  v_conv public.conversaciones;
begin
  if length(btrim(coalesce(p_texto, ''))) = 0 then
    raise exception using errcode = '22023', message = 'texto_vacio';
  end if;
  select * into v_conv from public.conversaciones where id = p_conv and negocio_id = v_negocio for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'conversacion_no_encontrada';
  end if;
  -- WhatsApp solo deja escribir libremente 24 horas después del último mensaje del cliente
  if v_conv.ultimo_entrante_en is null or v_conv.ultimo_entrante_en < now() - interval '24 hours' then
    raise exception using errcode = 'P0001', message = 'fuera_de_ventana';
  end if;
  update public.conversaciones
  set estado = case when estado = 'bot' then 'humano' else estado end,
      asignada_a = coalesce(asignada_a, (select auth.uid())), actualizado_en = now()
  where id = p_conv returning * into v_conv;
  perform public.encolar_saliente(v_conv, btrim(p_texto), 'persona', (select auth.uid()));
end;
$$;

create function tomar_conversacion(p_conv uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['recepcion', 'gerencia', 'veterinario']);
begin
  update public.conversaciones
  set asignada_a = (select auth.uid()), estado = case when estado = 'bot' then 'humano' else estado end,
      actualizado_en = now()
  where id = p_conv and negocio_id = v_negocio;
  if not found then
    raise exception using errcode = 'P0002', message = 'conversacion_no_encontrada';
  end if;
end;
$$;

-- Devuelve la conversación al agente (también cierra una emergencia ya atendida)
create function cerrar_conversacion(p_conv uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['recepcion', 'gerencia', 'veterinario']);
begin
  update public.conversaciones
  set estado = 'bot', asignada_a = null, emergencia_en = null, actualizado_en = now()
  where id = p_conv and negocio_id = v_negocio;
  if not found then
    raise exception using errcode = 'P0002', message = 'conversacion_no_encontrada';
  end if;
  perform public.registrar_auditoria('cerrar', 'conversaciones', p_conv, '{}'::jsonb);
end;
$$;

revoke execute on function probar_agente(text, text) from public, anon;
revoke execute on function responder_conversacion(uuid, text) from public, anon;
revoke execute on function tomar_conversacion(uuid) from public, anon;
revoke execute on function cerrar_conversacion(uuid) from public, anon;
grant execute on function probar_agente(text, text), responder_conversacion(uuid, text),
  tomar_conversacion(uuid), cerrar_conversacion(uuid) to authenticated;

-- ============================================================
-- Recordatorios: vacunas que vencen en 7 días y citas de mañana. La clave única evita repetir.
-- ============================================================
create function programar_recordatorios() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_hoy date := (now() at time zone 'America/Guayaquil')::date;
  v_vac int;
  v_cit int;
begin
  insert into public.avisos (negocio_id, tipo, canal, destinatario, datos, clave_unica)
  select v.negocio_id, 'vacuna', 'whatsapp', d.celular,
    jsonb_build_object('nombre', split_part(d.nombre, ' ', 1), 'mascota', m.nombre, 'vacuna', v.nombre,
      'fecha', to_char(v.proxima_en, 'DD/MM/YYYY'), 'negocio', n.nombre),
    'vacuna:' || v.id
  from public.vacunas v
  join public.mascotas m on m.id = v.mascota_id and m.activo
  join public.duenos d on d.id = m.dueno_id and d.recordatorios
  join public.negocios n on n.id = v.negocio_id and n.activo
  where v.proxima_en between v_hoy and v_hoy + 7
    -- Solo la última dosis de esa vacuna
    and not exists (select 1 from public.vacunas w where w.mascota_id = v.mascota_id
                    and lower(w.nombre) = lower(v.nombre) and w.aplicada_en > v.aplicada_en)
  on conflict (negocio_id, clave_unica) do nothing;
  get diagnostics v_vac = row_count;

  insert into public.avisos (negocio_id, tipo, canal, destinatario, datos, clave_unica)
  select c.negocio_id, 'cita', 'whatsapp', d.celular,
    jsonb_build_object('nombre', split_part(d.nombre, ' ', 1), 'mascota', m.nombre, 'servicio', s.nombre,
      'hora', to_char(lower(c.periodo) at time zone 'America/Guayaquil', 'HH24:MI'), 'negocio', n.nombre),
    'cita:' || c.id
  from public.citas c
  join public.mascotas m on m.id = c.mascota_id
  join public.duenos d on d.id = m.dueno_id and d.recordatorios
  join public.servicios s on s.id = c.servicio_id
  join public.negocios n on n.id = c.negocio_id and n.activo
  where c.estado in ('pendiente', 'confirmada')
    and (lower(c.periodo) at time zone 'America/Guayaquil')::date = v_hoy + 1
  on conflict (negocio_id, clave_unica) do nothing;
  get diagnostics v_cit = row_count;
  return v_vac + v_cit;
end;
$$;
revoke execute on function programar_recordatorios() from public, anon, authenticated;
-- 08:00 de Ecuador (13:00 UTC)
select cron.schedule('recordatorios', '0 13 * * *', 'select public.programar_recordatorios()');

-- Conversaciones: 12 meses desde el último movimiento
create function borrar_conversaciones_vencidas() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v int;
begin
  delete from public.mensajes_whatsapp where creado_en < now() - interval '12 months';
  delete from public.conversaciones c where c.actualizado_en < now() - interval '12 months'
    and not exists (select 1 from public.mensajes_whatsapp m where m.conversacion_id = c.id);
  get diagnostics v = row_count;
  return v;
end;
$$;
revoke execute on function borrar_conversaciones_vencidas() from public, anon, authenticated;
select cron.schedule('limpieza-conversaciones', '20 9 * * *', 'select public.borrar_conversaciones_vencidas()');
