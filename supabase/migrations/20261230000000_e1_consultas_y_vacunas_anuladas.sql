-- E1 · Notas de consulta y vacunas anuladas (mejora posterior a S7, pedida por Anthony el 2026-12-30).
-- Criterio: una nota de consulta no se cambia después de 24 horas, y una vacuna mal cargada
-- se anula con motivo sin borrarse: deja de contar en el carnet y en los recordatorios.
-- Ver DECISIONES.md D-36 y D-37.

-- ============================================================
-- Notas de consulta: motivo, hallazgos, diagnóstico y tratamiento
-- ============================================================
create table consultas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  mascota_id uuid not null,
  cita_id uuid unique,
  veterinario_id uuid not null,
  fecha date not null check (fecha > '2000-01-01'),
  motivo text not null check (length(btrim(motivo)) between 3 and 200),
  hallazgos text check (length(hallazgos) <= 2000),
  diagnostico text check (length(diagnostico) <= 500),
  tratamiento text check (length(tratamiento) <= 2000),
  creado_por uuid references perfiles(id),
  creado_en timestamptz not null default now(),
  editado_en timestamptz,
  foreign key (mascota_id, negocio_id) references mascotas (id, negocio_id),
  foreign key (veterinario_id, negocio_id) references profesionales (id, negocio_id)
);
create index consultas_mascota_idx on consultas (mascota_id, fecha desc);

alter table consultas enable row level security;
-- La historia clínica la leen la veterinaria y la gerencia; recepción y peluquería no
create policy consultas_lectura on consultas for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('veterinario', 'gerencia'));
revoke insert, update, delete, truncate on consultas from authenticated;

-- La auditoría anota qué campos cambiaron, nunca el texto clínico
create trigger consultas_auditoria after insert or update on consultas
  for each row execute function auditar_campos();

-- Solo la veterinaria escribe la nota. Si viene de una cita de consulta suya, la cita queda atendida.
create function registrar_consulta(
  p_mascota uuid, p_fecha date, p_motivo text, p_hallazgos text default null,
  p_diagnostico text default null, p_tratamiento text default null, p_cita uuid default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['veterinario']);
  v_vet uuid := public.mi_profesional();
  v_cita public.citas;
  v_id uuid;
begin
  if v_vet is null then
    raise exception using errcode = '42501', message = 'sin_permiso';
  end if;
  if not exists (select 1 from public.mascotas where id = p_mascota and negocio_id = v_negocio) then
    raise exception using errcode = 'P0002', message = 'mascota_no_encontrada';
  end if;
  if p_fecha > (now() at time zone 'America/Guayaquil')::date then
    raise exception using errcode = '22023', message = 'fecha_futura';
  end if;

  if p_cita is not null then
    select c.* into v_cita from public.citas c
    join public.servicios s on s.id = c.servicio_id and s.tipo = 'consulta'
    where c.id = p_cita and c.negocio_id = v_negocio and c.mascota_id = p_mascota
      and c.profesional_id = v_vet
    for update of c;
    if not found then
      raise exception using errcode = 'P0002', message = 'cita_no_encontrada';
    end if;
    if v_cita.estado in ('cancelada', 'no_asistio') then
      raise exception using errcode = 'P0001', message = 'cita_cerrada';
    end if;
    if exists (select 1 from public.consultas where cita_id = p_cita) then
      raise exception using errcode = 'P0001', message = 'cita_con_nota';
    end if;
  end if;

  insert into public.consultas (negocio_id, mascota_id, cita_id, veterinario_id, fecha, motivo,
    hallazgos, diagnostico, tratamiento, creado_por)
  values (v_negocio, p_mascota, p_cita, v_vet, p_fecha, btrim(p_motivo),
    nullif(btrim(p_hallazgos), ''), nullif(btrim(p_diagnostico), ''), nullif(btrim(p_tratamiento), ''),
    (select auth.uid()))
  returning id into v_id;

  if v_cita.id is not null and v_cita.estado in ('pendiente', 'confirmada') then
    update public.citas set estado = 'atendida' where id = v_cita.id;
  end if;
  return v_id;
end;
$$;

-- Quien la escribió la corrige durante 24 horas; después queda cerrada y se agrega otra nota
create function editar_consulta(
  p_consulta uuid, p_motivo text, p_hallazgos text, p_diagnostico text, p_tratamiento text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['veterinario']);
  v_nota public.consultas;
begin
  select * into v_nota from public.consultas
  where id = p_consulta and negocio_id = v_negocio for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'consulta_no_encontrada';
  end if;
  if v_nota.creado_por is distinct from (select auth.uid()) then
    raise exception using errcode = '42501', message = 'sin_permiso';
  end if;
  if v_nota.creado_en < now() - interval '24 hours' then
    raise exception using errcode = 'P0001', message = 'consulta_cerrada';
  end if;
  update public.consultas
  set motivo = btrim(p_motivo), hallazgos = nullif(btrim(p_hallazgos), ''),
      diagnostico = nullif(btrim(p_diagnostico), ''), tratamiento = nullif(btrim(p_tratamiento), ''),
      editado_en = now()
  where id = p_consulta;
end;
$$;

revoke execute on function registrar_consulta(uuid, date, text, text, text, text, uuid) from public, anon;
revoke execute on function editar_consulta(uuid, text, text, text, text) from public, anon;
grant execute on function registrar_consulta(uuid, date, text, text, text, text, uuid),
  editar_consulta(uuid, text, text, text, text) to authenticated;

-- ============================================================
-- Vacuna mal cargada: se anula con motivo, nunca se borra
-- ============================================================
alter table vacunas
  add column anulada_en timestamptz,
  add column anulada_por uuid references perfiles(id),
  add column motivo_anulacion text check (length(btrim(motivo_anulacion)) between 3 and 200),
  add constraint vacunas_anulacion_completa
    check ((anulada_en is null) = (motivo_anulacion is null));

create function anular_vacuna(p_vacuna uuid, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['veterinario', 'gerencia']);
  v_vacuna public.vacunas;
begin
  if length(btrim(coalesce(p_motivo, ''))) < 3 then
    raise exception using errcode = '22023', message = 'falta_motivo';
  end if;
  select * into v_vacuna from public.vacunas where id = p_vacuna and negocio_id = v_negocio for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'vacuna_no_encontrada';
  end if;
  if v_vacuna.anulada_en is not null then
    raise exception using errcode = 'P0001', message = 'vacuna_anulada';
  end if;
  update public.vacunas
  set anulada_en = now(), anulada_por = (select auth.uid()), motivo_anulacion = left(btrim(p_motivo), 200)
  where id = p_vacuna;
  -- Un recordatorio que aún no salió ya no tiene sentido
  update public.avisos set estado = 'fallido', ultimo_error = 'vacuna_anulada'
  where negocio_id = v_negocio and clave_unica = 'vacuna:' || p_vacuna and estado = 'pendiente';
end;
$$;
revoke execute on function anular_vacuna(uuid, text) from public, anon;
grant execute on function anular_vacuna(uuid, text) to authenticated;

-- ver_carnet (S5) sin las vacunas anuladas
create or replace function ver_carnet(p_secreto text, p_ip text, p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_ip text := encode(sha256(convert_to(left(coalesce(nullif(btrim(p_ip), ''), 'desconocida'), 64), 'UTF8')), 'hex');
  v_enlace public.enlaces_carnet;
  v_hoy date := (now() at time zone 'America/Guayaquil')::date;
begin
  perform public.exigir_secreto_servidor(p_secreto);
  if not public.consumir_cuota('carnet-ip:' || v_ip, 60, 600) then
    raise exception using errcode = 'P0001', message = 'demasiadas_consultas';
  end if;
  if p_token !~ '^[A-Za-z0-9_-]{43}$' then
    return null;
  end if;

  select * into v_enlace from public.enlaces_carnet
  where token_hash = sha256(convert_to(p_token, 'UTF8'))
    and revocado_en is null and vence_en > now();
  if not found then
    return null;
  end if;
  update public.enlaces_carnet set usos = usos + 1, ultimo_uso_en = now() where id = v_enlace.id;

  return (
    select jsonb_build_object(
      'mascota', jsonb_build_object('nombre', m.nombre, 'especie', m.especie, 'raza', m.raza,
        'tamano', m.tamano, 'nacimiento', m.nacimiento, 'alergias', m.alergias),
      'negocio', jsonb_build_object('nombre', n.nombre, 'whatsapp', n.whatsapp),
      'vence_en', v_enlace.vence_en,
      'vacunas', coalesce((
        select jsonb_agg(jsonb_build_object('tipo', x.tipo, 'nombre', x.nombre, 'aplicada_en', x.aplicada_en,
          'proxima_en', x.proxima_en) order by x.proxima_en nulls last)
        from (
          select distinct on (lower(v.nombre)) v.tipo, v.nombre, v.aplicada_en, v.proxima_en
          from public.vacunas v where v.mascota_id = m.id and v.anulada_en is null
          order by lower(v.nombre), v.aplicada_en desc
        ) x), '[]'),
      'pesos', coalesce((
        select jsonb_agg(jsonb_build_object('kg', p.kg, 'fecha', p.registrado_en) order by p.registrado_en)
        from (select * from public.pesos p where p.mascota_id = m.id order by registrado_en desc limit 12) p
      ), '[]'),
      'visitas', coalesce((
        select jsonb_agg(jsonb_build_object('servicio', s.nombre, 'fecha', lower(c.periodo)) order by lower(c.periodo) desc)
        from (select * from public.citas c where c.mascota_id = m.id and c.estado = 'atendida'
              and lower(c.periodo) < now() + interval '1 day' order by lower(c.periodo) desc limit 6) c
        join public.servicios s on s.id = c.servicio_id
      ), '[]'),
      'hoy', v_hoy
    )
    from public.mascotas m join public.negocios n on n.id = m.negocio_id
    where m.id = v_enlace.mascota_id
  );
end;
$$;

-- programar_recordatorios (S6) sin las vacunas anuladas
create or replace function programar_recordatorios() returns int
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
    and v.anulada_en is null
    and not exists (select 1 from public.vacunas w where w.mascota_id = v.mascota_id
                    and lower(w.nombre) = lower(v.nombre) and w.aplicada_en > v.aplicada_en
                    and w.anulada_en is null)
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
