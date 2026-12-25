-- Seed de DESARROLLO con datos ficticios. Nunca cargar datos reales aquí.
-- Se ejecuta con `npx supabase db reset`. Contraseña de todos los usuarios: Demo12345!

insert into negocios (id, nombre, slug, razon_social, ruc, color_primario, direccion, whatsapp, correo)
values (
  '11111111-1111-1111-1111-111111111111', 'Trufa Demo', 'trufa-demo', 'Trufa Demo S.A. (ficticio)', '1790000000001',
  '#3D1220',
  'Av. Ejemplo N10-20, Quito (ficticia)', '593990000000', 'contacto@trufa-demo.test'
);

insert into negocio_modulos (negocio_id, modulo_codigo)
select '11111111-1111-1111-1111-111111111111', codigo from modulos;

-- Un usuario por rol: <rol>@trufa-demo.test. Gerencia debe activar los dos pasos al entrar.
do $$
declare
  u record;
begin
  for u in
    select * from (values
      ('22222222-2222-2222-2222-222222222222'::uuid, 'gerencia', 'Gerencia Demo'),
      ('33333333-3333-3333-3333-333333333333'::uuid, 'recepcion', 'Recepción Demo'),
      ('44444444-4444-4444-4444-444444444444'::uuid, 'peluquero', 'Peluquería Demo'),
      ('55555555-5555-5555-5555-555555555555'::uuid, 'veterinario', 'Veterinaria Demo')
    ) as t (id, rol, nombre)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated',
      u.rol || '@trufa-demo.test', crypt('Demo12345!', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
    );
    insert into auth.identities (
      id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at
    ) values (
      gen_random_uuid(), u.id, u.id::text,
      jsonb_build_object('sub', u.id, 'email', u.rol || '@trufa-demo.test', 'email_verified', true),
      'email', now(), now(), now()
    );
    insert into perfiles (id, negocio_id, nombre, correo, rol)
    values (u.id, '11111111-1111-1111-1111-111111111111', u.nombre, u.rol || '@trufa-demo.test', u.rol);
  end loop;
end $$;
