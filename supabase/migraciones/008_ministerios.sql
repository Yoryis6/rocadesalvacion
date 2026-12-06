-- =====================================================================
-- 008 · Ministerios desde el panel (pedido del usuario, 6/12/2026)
-- =====================================================================
-- Hasta ahora los cinco ministerios tenían una página fija cada uno. Con esta migración:
--   1) La tabla «ministerios» guarda nombre, lema, reuniones, líder, lugar, foto y orden de cada uno.
--      El panel los crea, cambia, oculta y borra; el sitio arma su página en /ministerio.html?m=clave.
--   2) Se cargan los cinco de siempre (jóvenes, damas, caballeros, niños y servicio social) con lo que
--      ya se hubiera cambiado en «Textos y fotos de las páginas» (si no, con su texto original).
--   3) Las fotos de la galería aceptan cualquier ministerio (antes solo los cinco fijos y «general»).
--
-- Seguridad: igual que el resto del contenido. El visitante solo LEE lo publicado; el administrador y
-- el editor gestionan; el equipo de oración no toca nada. Se revoca todo antes de conceder (ver 007).
--
-- Cómo aplicarla: Supabase → SQL Editor → New query → pegar todo este archivo → Run.
-- Se puede ejecutar más de una vez sin dañar nada. Después, correr supabase/tests/permisos.sql.

-- 1) Tabla
create table if not exists public.ministerios (
  id         bigint generated always as identity primary key,
  -- «clave» va en la dirección de la página (/ministerio.html?m=jovenes) y une las fotos de la galería
  clave      text not null unique check (clave ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(clave) between 2 and 40 and clave <> 'general'),
  nombre     text not null check (char_length(nombre) between 2 and 60),
  lema       text check (char_length(lema) <= 160),
  reuniones  text check (char_length(reuniones) <= 120),
  lider      text check (char_length(lider) <= 80),
  lugar      text check (char_length(lugar) <= 120),
  imagen     text check (imagen is null or imagen ~ '^https://'),
  orden      smallint not null default 10 check (orden between 1 and 99),
  publicado  boolean not null default true,
  creado     timestamptz not null default now()
);

alter table public.ministerios enable row level security;

drop policy if exists "leer publicado" on public.ministerios;
create policy "leer publicado" on public.ministerios for select to anon, authenticated
  using (publicado or (select privado.tiene_rol(array['administrador', 'editor'])));

drop policy if exists "gestionar contenido" on public.ministerios;
create policy "gestionar contenido" on public.ministerios for all to authenticated
  using ((select privado.tiene_rol(array['administrador', 'editor'])))
  with check ((select privado.tiene_rol(array['administrador', 'editor'])));

revoke all on public.ministerios from anon, authenticated;
grant select on public.ministerios to anon;
grant select, insert, update, delete on public.ministerios to authenticated;

-- 2) Los cinco de siempre, con los cambios que ya se hubieran hecho desde el panel
insert into public.ministerios (clave, nombre, lema, reuniones, lider, lugar, imagen, orden)
select
  m.clave,
  left(coalesce((select t.valor from public.textos t where t.clave = 'ministerios.' || m.clave || '.nombre'), m.nombre), 60),
  left(coalesce((select t.valor from public.textos t where t.clave = 'ministerios.' || m.clave || '.lema'), m.lema), 160),
  left((select t.valor from public.textos t where t.clave = 'ministerios.' || m.clave || '.reuniones'), 120),
  left((select t.valor from public.textos t where t.clave = 'ministerios.' || m.clave || '.lider'), 80),
  left((select t.valor from public.textos t where t.clave = 'ministerios.' || m.clave || '.lugar'), 120),
  (select t.valor from public.textos t where t.clave = 'ministerios.' || m.clave || '.foto' and t.valor ~ '^https://'),
  m.orden
from (values
  ('jovenes',         'Jóvenes',                   'Una generación apasionada por Jesús.',        1),
  ('damas',           'Damas',                     'Mujeres de fe, oración y propósito.',         2),
  ('caballeros',      'Caballeros',                'Hombres firmes que lideran con amor.',        3),
  ('ninos',           'Niños y escuela dominical', 'Niños que crecen en la Palabra con alegría.', 4),
  ('servicio-social', 'Servicio social',           'Fe en acción: esperanza para nuestro barrio.', 5)
) as m (clave, nombre, lema, orden)
on conflict (clave) do nothing;

-- 3) Fotos: cualquier ministerio (su clave) o «general»
alter table public.fotos drop constraint if exists fotos_ministerio_check;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'fotos_ministerio_clave' and conrelid = 'public.fotos'::regclass) then
    alter table public.fotos add constraint fotos_ministerio_clave
      check (ministerio ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(ministerio) between 2 and 40);
  end if;
end $$;
