-- S5 · Carnet y vacunas: vacunas, pesos y enlace de solo lectura para el dueño.
-- Criterio de la fase: un enlace revocado deja de abrir. El token solo existe en el enlace;
-- la base guarda su hash (README, Seguridad). Ver DECISIONES.md D-29 y D-30.

-- ============================================================
-- Vacunas y desparasitaciones
-- ============================================================
create table vacunas (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  mascota_id uuid not null,
  tipo text not null default 'vacuna' check (tipo in ('vacuna', 'desparasitacion')),
  nombre text not null check (length(btrim(nombre)) between 2 and 60),
  aplicada_en date not null check (aplicada_en > '2000-01-01'),
  proxima_en date check (proxima_en is null or proxima_en > aplicada_en),
  lote text check (length(lote) <= 40),
  veterinario_id uuid,
  creado_por uuid references perfiles(id),
  creado_en timestamptz not null default now(),
  foreign key (mascota_id, negocio_id) references mascotas (id, negocio_id),
  foreign key (veterinario_id, negocio_id) references profesionales (id, negocio_id)
);
create index vacunas_mascota_idx on vacunas (mascota_id, aplicada_en desc);
-- Para los recordatorios de S6: dosis que vencen pronto
create index vacunas_proxima_idx on vacunas (negocio_id, proxima_en) where proxima_en is not null;

create table pesos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  mascota_id uuid not null,
  kg numeric(5, 2) not null check (kg > 0 and kg < 150),
  registrado_en date not null default (now() at time zone 'America/Guayaquil')::date,
  creado_por uuid references perfiles(id),
  creado_en timestamptz not null default now(),
  foreign key (mascota_id, negocio_id) references mascotas (id, negocio_id)
);
create index pesos_mascota_idx on pesos (mascota_id, registrado_en);

-- ============================================================
-- Enlaces del carnet: un token al azar por enlace; aquí solo su hash
-- ============================================================
create table enlaces_carnet (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id),
  mascota_id uuid not null,
  token_hash bytea not null unique check (length(token_hash) = 32),
  vence_en timestamptz not null,
  revocado_en timestamptz,
  usos int not null default 0,
  ultimo_uso_en timestamptz,
  creado_por uuid references perfiles(id),
  creado_en timestamptz not null default now(),
  foreign key (mascota_id, negocio_id) references mascotas (id, negocio_id)
);
create index enlaces_carnet_mascota_idx on enlaces_carnet (mascota_id) where revocado_en is null;

-- ============================================================
-- RLS: todo el equipo lee vacunas y pesos; los enlaces, quien atiende al dueño.
-- Nadie escribe directo: solo las funciones de abajo.
-- ============================================================
alter table vacunas enable row level security;
alter table pesos enable row level security;
alter table enlaces_carnet enable row level security;

create policy vacunas_lectura on vacunas for select to authenticated
  using (negocio_id = (select mi_negocio()));
create policy pesos_lectura on pesos for select to authenticated
  using (negocio_id = (select mi_negocio()));
create policy enlaces_carnet_lectura on enlaces_carnet for select to authenticated
  using (negocio_id = (select mi_negocio()) and (select mi_rol()) in ('recepcion', 'gerencia', 'veterinario'));

revoke insert, update, delete, truncate on vacunas, pesos, enlaces_carnet from authenticated;

create trigger vacunas_auditoria after insert or update on vacunas
  for each row execute function auditar_campos();
create trigger pesos_auditoria after insert or update on pesos
  for each row execute function auditar_campos();
create trigger enlaces_carnet_auditoria after insert or update of revocado_en on enlaces_carnet
  for each row execute function auditar_campos();

-- ============================================================
-- Registro desde el panel
-- ============================================================
-- Guarda la dosis y deja programada la siguiente (proxima_en), que usará S6 para recordar
create function registrar_vacuna(
  p_mascota uuid, p_tipo text, p_nombre text, p_aplicada date, p_proxima date default null, p_lote text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['veterinario', 'gerencia']);
  v_id uuid;
begin
  if not exists (select 1 from public.mascotas where id = p_mascota and negocio_id = v_negocio) then
    raise exception using errcode = 'P0002', message = 'mascota_no_encontrada';
  end if;
  if p_aplicada > (now() at time zone 'America/Guayaquil')::date then
    raise exception using errcode = '22023', message = 'fecha_futura';
  end if;
  insert into public.vacunas (negocio_id, mascota_id, tipo, nombre, aplicada_en, proxima_en, lote,
    veterinario_id, creado_por)
  values (v_negocio, p_mascota, p_tipo, btrim(p_nombre), p_aplicada, p_proxima,
    nullif(btrim(p_lote), ''), public.mi_profesional(), (select auth.uid()))
  returning id into v_id;
  return v_id;
end;
$$;

-- Cualquiera del equipo pesa (el peluquero lo hace al bañar)
create function registrar_peso(p_mascota uuid, p_kg numeric, p_fecha date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['recepcion', 'gerencia', 'veterinario', 'peluquero']);
  v_id uuid;
begin
  if not exists (select 1 from public.mascotas where id = p_mascota and negocio_id = v_negocio) then
    raise exception using errcode = 'P0002', message = 'mascota_no_encontrada';
  end if;
  if p_fecha > (now() at time zone 'America/Guayaquil')::date then
    raise exception using errcode = '22023', message = 'fecha_futura';
  end if;
  insert into public.pesos (negocio_id, mascota_id, kg, registrado_en, creado_por)
  values (v_negocio, p_mascota, p_kg, p_fecha, (select auth.uid()))
  returning id into v_id;
  return v_id;
end;
$$;

-- Crea un enlace nuevo y revoca los anteriores: hay a lo sumo uno activo por mascota.
-- Devuelve el token una sola vez; la base no puede volver a mostrarlo.
create function crear_enlace_carnet(p_mascota uuid, p_dias int default 365) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['recepcion', 'gerencia', 'veterinario']);
  v_token text;
begin
  if not exists (select 1 from public.mascotas where id = p_mascota and negocio_id = v_negocio) then
    raise exception using errcode = 'P0002', message = 'mascota_no_encontrada';
  end if;
  if p_dias not between 1 and 730 then
    raise exception using errcode = '22023', message = 'plazo_invalido';
  end if;
  update public.enlaces_carnet set revocado_en = now()
  where mascota_id = p_mascota and negocio_id = v_negocio and revocado_en is null;

  -- 32 bytes al azar en base64url: 43 caracteres, imposible de adivinar
  v_token := rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');
  insert into public.enlaces_carnet (negocio_id, mascota_id, token_hash, vence_en, creado_por)
  values (v_negocio, p_mascota, sha256(convert_to(v_token, 'UTF8')), now() + make_interval(days => p_dias),
    (select auth.uid()));
  return v_token;
end;
$$;

create function revocar_enlaces_carnet(p_mascota uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_negocio uuid := public.exigir_rol(array['recepcion', 'gerencia', 'veterinario']);
  v int;
begin
  update public.enlaces_carnet set revocado_en = now()
  where mascota_id = p_mascota and negocio_id = v_negocio and revocado_en is null;
  get diagnostics v = row_count;
  return v;
end;
$$;

revoke execute on function registrar_vacuna(uuid, text, text, date, date, text) from public, anon;
revoke execute on function registrar_peso(uuid, numeric, date) from public, anon;
revoke execute on function crear_enlace_carnet(uuid, int) from public, anon;
revoke execute on function revocar_enlaces_carnet(uuid) from public, anon;
grant execute on function registrar_vacuna(uuid, text, text, date, date, text), registrar_peso(uuid, numeric, date),
  crear_enlace_carnet(uuid, int), revocar_enlaces_carnet(uuid) to authenticated;

-- ============================================================
-- Única lectura pública: el carnet de una mascota, sin datos del dueño.
-- Solo desde el servidor de la web (secreto) y con límite por IP.
-- ============================================================
create function ver_carnet(p_secreto text, p_ip text, p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_ip text := encode(sha256(convert_to(left(coalesce(nullif(btrim(p_ip), ''), 'desconocida'), 64), 'UTF8')), 'hex');
  v_enlace public.enlaces_carnet;
  v_hoy date := (now() at time zone 'America/Guayaquil')::date;
begin
  perform public.exigir_secreto_servidor(p_secreto);
  -- 60 aperturas cada 10 minutos por IP: frena a quien pruebe tokens al azar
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
        -- La última dosis de cada vacuna, que es la que dice si está al día
        select jsonb_agg(jsonb_build_object('tipo', x.tipo, 'nombre', x.nombre, 'aplicada_en', x.aplicada_en,
          'proxima_en', x.proxima_en) order by x.proxima_en nulls last)
        from (
          select distinct on (lower(v.nombre)) v.tipo, v.nombre, v.aplicada_en, v.proxima_en
          from public.vacunas v where v.mascota_id = m.id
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
revoke execute on function ver_carnet(text, text, text) from public, authenticated;
grant execute on function ver_carnet(text, text, text) to anon;
