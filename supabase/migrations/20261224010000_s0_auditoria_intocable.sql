-- S0 · Cierre: la auditoría no se edita ni se borra, ni siquiera con service_role (regla 4).
-- Agrega la columna ip y la limpieza diaria de datos técnicos con plazo (SEGURIDAD.md §4,
-- CUMPLIMIENTO.md §6). No edita la migración base, que ya está aplicada.

-- ============================================================
-- IP en la auditoría: dato personal, se borra a los 90 días
-- ============================================================
alter table auditoria add column ip inet;
comment on column auditoria.ip is 'IP de quien hizo la acción. Dato personal: borrar_datos_vencidos() la quita a los 90 días.';

-- ============================================================
-- Inalterable: los disparadores corren también para service_role y postgres
-- ============================================================
create function auditoria_intocable() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- Único cambio permitido: quitar la IP cuando vence su plazo
  if tg_op = 'UPDATE' and new.ip is null
     and to_jsonb(new) - 'ip' = to_jsonb(old) - 'ip' then
    return new;
  end if;
  raise exception 'La auditoría no se modifica ni se borra' using errcode = '42501';
end;
$$;
revoke execute on function auditoria_intocable() from public, anon, authenticated;

create trigger auditoria_sin_cambios
  before update or delete on auditoria
  for each row execute function auditoria_intocable();
create trigger auditoria_sin_vaciar
  before truncate on auditoria
  for each statement execute function auditoria_intocable();

-- ============================================================
-- Limpieza diaria de datos técnicos con plazo
-- ============================================================
-- IP de la auditoría: 90 días · contadores por IP o correo: 7 días · intentos de acceso sin
-- bloqueo vigente: 1 día. Las tablas de negocio no se tocan aquí: se anulan, no se borran.
create function borrar_datos_vencidos() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_ip int;
  v_cuotas int;
  v_intentos int;
begin
  update public.auditoria set ip = null
  where ip is not null and creado_en < now() - interval '90 days';
  get diagnostics v_ip = row_count;

  delete from public.limites_peticiones where ventana_inicio < now() - interval '7 days';
  get diagnostics v_cuotas = row_count;

  delete from public.intentos_login
  where actualizado_en < now() - interval '1 day'
    and (bloqueado_hasta is null or bloqueado_hasta < now());
  get diagnostics v_intentos = row_count;

  -- Solo cantidades: ningún dato personal en el resultado
  return jsonb_build_object('ip_auditoria', v_ip, 'cuotas', v_cuotas, 'intentos_login', v_intentos);
end;
$$;
revoke execute on function borrar_datos_vencidos() from public, anon, authenticated;

-- 04:00 en Ecuador = 09:00 UTC (README, Tareas programadas)
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('limpieza-diaria', '0 9 * * *', 'select public.borrar_datos_vencidos()');
