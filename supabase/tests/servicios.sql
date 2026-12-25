-- Pruebas de S2 · Servicios y horario: permisos, aislamiento, auditoría y vistas web_*.
-- Criterio de la fase: el precio de la web sale del panel. Termina en rollback.
begin;

do $$
declare
  v_neg uuid := '11111111-1111-1111-1111-111111111111';
  v_ger uuid := '22222222-2222-2222-2222-222222222222';
  v_rec uuid := '33333333-3333-3333-3333-333333333333';
  v_neg_b uuid := gen_random_uuid();
  v_ger_b uuid := gen_random_uuid();
  v_bano uuid;
  v_sin_tamanos uuid;
  v_filas bigint;
  v_precio numeric;
  v_texto text;
begin
  select id into v_bano from servicios where negocio_id = v_neg and nombre = 'Baño';

  -- 1. Recepción lee el catálogo pero no lo cambia
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_rec, 'role', 'authenticated', 'aal', 'aal1')::text, true);
  set local role authenticated;
  select count(*) into v_filas from servicios;
  assert v_filas = 6, 'Recepción no ve los servicios: ' || v_filas;
  update servicios set precio_base = 1 where id = v_bano;
  get diagnostics v_filas = row_count;
  assert v_filas = 0, 'Recepción cambia precios';
  begin
    insert into extras (negocio_id, nombre, precio) values (v_neg, 'Falso', 1);
    assert false, 'Recepción crea extras';
  exception when insufficient_privilege then null;
  end;
  begin
    update horario_atencion set cerrado = true where negocio_id = v_neg;
    get diagnostics v_filas = row_count;
    assert v_filas = 0, 'Recepción cambia el horario';
  end;
  reset role;

  -- 2. Gerencia cambia el precio y la web lo muestra; queda auditado con antes y después
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  update servicios set precio_base = 20 where id = v_bano;
  get diagnostics v_filas = row_count;
  assert v_filas = 1, 'Gerencia no puede cambiar precios';
  reset role;

  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  select precio_base into v_precio from web_servicios where id = v_bano;
  assert v_precio = 20, 'La web no muestra el precio del panel';
  reset role;

  select detalle -> 'precio_base' ->> 'despues' into v_texto from auditoria
  where tabla = 'servicios' and registro_id = v_bano and usuario_id = v_ger and accion = 'editar';
  assert v_texto = '20.00', 'El cambio de precio no quedó auditado: ' || coalesce(v_texto, 'nada');

  -- 3. La web pública: solo lo activo y visible; anon no toca las tablas
  update servicios set visible_en_web = false where negocio_id = v_neg and nombre = 'Cachorro';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  select count(*) into v_filas from web_servicios where negocio_slug = 'trufa-demo';
  assert v_filas = 5, 'La web muestra servicios ocultos: ' || v_filas;
  select jsonb_array_length(tamanos) into v_filas from web_servicios where id = v_bano;
  assert v_filas = 3, 'La web no trae los tres tamaños';
  select count(*) into v_filas from web_horario where negocio_slug = 'trufa-demo';
  assert v_filas = 7, 'La web no trae el horario semanal';
  begin
    perform 1 from servicios;
    assert false, 'anon lee la tabla servicios';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from extras;
    assert false, 'anon lee la tabla extras';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 4. Otro negocio no ve ni toca este catálogo, ni lo enlaza desde el suyo
  insert into servicios (negocio_id, nombre, tipo, precio_base, duracion_min)
  values (v_neg, 'Sin tamaños (prueba)', 'bano', 10, 30) returning id into v_sin_tamanos;
  insert into negocios (id, nombre, slug) values (v_neg_b, 'Negocio B (prueba)', 'negocio-b-servicios');
  insert into auth.users (id, email) values (v_ger_b, 'gerencia-b-servicios@example.com');
  insert into perfiles (id, negocio_id, nombre, correo, rol)
  values (v_ger_b, v_neg_b, 'Gerencia B', 'gerencia-b-servicios@example.com', 'gerencia');
  perform set_config('request.jwt.claims',
    json_build_object('sub', v_ger_b, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  set local role authenticated;
  select count(*) into v_filas from servicios;
  assert v_filas = 0, 'La gerencia de B ve servicios de A';
  update servicios set precio_base = 1 where id = v_bano;
  get diagnostics v_filas = row_count;
  assert v_filas = 0, 'La gerencia de B cambia precios de A';
  begin
    insert into servicios (negocio_id, nombre, tipo, precio_base, duracion_min)
    values (v_neg, 'Intruso', 'bano', 1, 30);
    assert false, 'La gerencia de B crea servicios en A';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into servicio_tamanos (negocio_id, servicio_id, tamano, recargo)
    values (v_neg_b, v_bano, 'gigante', 0);
    assert false, 'Acepta un tamaño inexistente';
  exception when check_violation then null;
  end;
  begin
    insert into servicio_tamanos (negocio_id, servicio_id, tamano, recargo)
    values (v_neg_b, v_sin_tamanos, 'grande', 0);
    assert false, 'Un recargo de B apunta a un servicio de A';
  exception when foreign_key_violation then null;
  end;
  reset role;

  -- 5. Reglas de datos: horario coherente y precios no negativos
  begin
    update horario_atencion set abre = '18:00', cierra = '09:00'
    where negocio_id = v_neg and dia_semana = 1;
    assert false, 'Acepta un horario que cierra antes de abrir';
  exception when check_violation then null;
  end;
  begin
    update servicios set precio_base = -5 where id = v_bano;
    assert false, 'Acepta un precio negativo';
  exception when check_violation then null;
  end;
end;
$$;

select 'ok: servicios';
rollback;
