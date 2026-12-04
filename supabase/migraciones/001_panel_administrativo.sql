-- =====================================================================
-- Iglesia Roca de Salvación · Panel administrativo (Supabase)
-- Migración 001: tablas, seguridad por filas (RLS), permisos y fotos.
--
-- Roles del panel (tabla administradores):
--   administrador → todo, incluidas peticiones de oración y mensajes
--   editor        → contenido público (eventos, prédicas, horarios, fotos, testimonios, cumpleaños)
--   oracion       → solo leer y marcar como atendidas las peticiones de oración
--
-- El público (sin sesión) solo puede LEER lo publicado y ENVIAR oraciones,
-- mensajes de contacto y testimonios (estos quedan sin aprobar).
-- =====================================================================

-- ---------- Funciones auxiliares (esquema privado, no expuesto en la API) ----------
create schema if not exists privado;
grant usage on schema privado to anon, authenticated;

create table public.administradores (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  nombre     text not null check (char_length(nombre) between 2 and 80),
  rol        text not null default 'editor' check (rol in ('administrador', 'editor', 'oracion')),
  creado     timestamptz not null default now()
);

-- ¿La persona con sesión tiene alguno de estos roles?
create or replace function privado.tiene_rol(roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.administradores a
    where a.usuario_id = (select auth.uid()) and a.rol = any (roles)
  );
$$;
revoke execute on function privado.tiene_rol(text[]) from public;
grant execute on function privado.tiene_rol(text[]) to anon, authenticated;

-- ---------- Contenido público ----------
create table public.servicios (
  id                bigint generated always as identity primary key,
  nombre            text not null check (char_length(nombre) between 2 and 80),
  dia               smallint not null check (dia between 0 and 6),          -- 0 = domingo
  hora              time not null,
  duracion_minutos  smallint not null default 120 check (duracion_minutos between 15 and 600),
  publicado         boolean not null default true,
  creado            timestamptz not null default now()
);

create table public.eventos (
  id           bigint generated always as identity primary key,
  titulo       text not null check (char_length(titulo) between 2 and 120),
  fecha        date not null,
  hora         time,
  lugar        text check (char_length(lugar) <= 120),
  descripcion  text check (char_length(descripcion) <= 600),
  imagen       text check (imagen is null or imagen ~ '^https://'),
  publicado    boolean not null default true,
  creado       timestamptz not null default now()
);

create table public.predicas (
  id          bigint generated always as identity primary key,
  titulo      text not null check (char_length(titulo) between 2 and 120),
  predicador  text not null check (char_length(predicador) between 2 and 80),
  serie       text check (char_length(serie) <= 80),
  fecha       date not null,
  enlace      text not null check (enlace ~ '^https://(www\.|m\.|web\.)?(facebook\.com|fb\.watch)/'),
  imagen      text check (imagen is null or imagen ~ '^https://'),
  publicado   boolean not null default true,
  creado      timestamptz not null default now()
);

create table public.testimonios (
  id          bigint generated always as identity primary key,
  nombre      text not null check (char_length(nombre) between 2 and 80),
  ministerio  text check (char_length(ministerio) <= 80),
  cita        text not null check (char_length(cita) between 10 and 600),
  aprobado    boolean not null default false,   -- se publica solo después de aprobado
  creado      timestamptz not null default now()
);

create table public.cumpleanos (
  id              bigint generated always as identity primary key,
  nombre          text not null check (char_length(nombre) between 2 and 80),
  dia             smallint not null check (dia between 1 and 31),
  mes             smallint not null check (mes between 1 and 12),
  consentimiento  boolean not null check (consentimiento),   -- Ley 1581: solo con autorización
  publicado       boolean not null default true,
  creado          timestamptz not null default now()
);

create table public.fotos (
  id           bigint generated always as identity primary key,
  ministerio   text not null check (ministerio in ('jovenes', 'damas', 'caballeros', 'ninos', 'servicio-social', 'general')),
  imagen       text not null check (imagen ~ '^https://'),
  descripcion  text check (char_length(descripcion) <= 200),
  publicado    boolean not null default true,
  creado       timestamptz not null default now()
);

-- ---------- Datos privados (solo los ve el equipo autorizado) ----------
create table public.peticiones_oracion (
  id            bigint generated always as identity primary key,
  nombre        text not null check (char_length(nombre) between 2 and 80),
  contacto      text check (char_length(contacto) <= 120),
  peticion      text not null check (char_length(peticion) between 5 and 2000),
  privada       boolean not null default true,
  autorizacion  boolean not null check (autorizacion),        -- Ley 1581
  atendida      boolean not null default false,
  creado        timestamptz not null default now()
);

create table public.mensajes_contacto (
  id            bigint generated always as identity primary key,
  nombre        text not null check (char_length(nombre) between 2 and 80),
  correo        text not null check (correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(correo) <= 120),
  mensaje       text not null check (char_length(mensaje) between 5 and 2000),
  autorizacion  boolean not null check (autorizacion),
  leido         boolean not null default false,
  creado        timestamptz not null default now()
);

-- ---------- Seguridad por filas ----------
alter table public.administradores    enable row level security;
alter table public.servicios          enable row level security;
alter table public.eventos            enable row level security;
alter table public.predicas           enable row level security;
alter table public.testimonios        enable row level security;
alter table public.cumpleanos         enable row level security;
alter table public.fotos              enable row level security;
alter table public.peticiones_oracion enable row level security;
alter table public.mensajes_contacto  enable row level security;

-- Administradores: cada quien ve su propia fila; el administrador ve y gestiona todas
create policy "ver administradores" on public.administradores for select to authenticated
  using (usuario_id = (select auth.uid()) or (select privado.tiene_rol(array['administrador'])));
create policy "gestionar administradores" on public.administradores for all to authenticated
  using ((select privado.tiene_rol(array['administrador'])))
  with check ((select privado.tiene_rol(array['administrador'])));

-- Contenido: el público lee lo publicado; el equipo de contenido lee todo y lo gestiona
do $$
declare t text;
begin
  foreach t in array array['servicios', 'eventos', 'predicas', 'cumpleanos', 'fotos'] loop
    execute format('create policy "leer publicado" on public.%I for select to anon, authenticated
      using (publicado or (select privado.tiene_rol(array[''administrador'',''editor''])))', t);
    execute format('create policy "gestionar contenido" on public.%I for all to authenticated
      using ((select privado.tiene_rol(array[''administrador'',''editor''])))
      with check ((select privado.tiene_rol(array[''administrador'',''editor''])))', t);
  end loop;
end $$;

-- Testimonios: público lee aprobados y puede enviar uno nuevo (siempre sin aprobar)
create policy "leer aprobados" on public.testimonios for select to anon, authenticated
  using (aprobado or (select privado.tiene_rol(array['administrador', 'editor'])));
create policy "enviar testimonio" on public.testimonios for insert to anon, authenticated
  with check (aprobado = false);
create policy "gestionar testimonios" on public.testimonios for update to authenticated
  using ((select privado.tiene_rol(array['administrador', 'editor'])))
  with check ((select privado.tiene_rol(array['administrador', 'editor'])));
create policy "borrar testimonios" on public.testimonios for delete to authenticated
  using ((select privado.tiene_rol(array['administrador', 'editor'])));

-- Peticiones de oración: el público solo envía; las leen el administrador y el equipo de oración
create policy "enviar peticion" on public.peticiones_oracion for insert to anon, authenticated
  with check (autorizacion and atendida = false);
create policy "leer peticiones" on public.peticiones_oracion for select to authenticated
  using ((select privado.tiene_rol(array['administrador', 'oracion'])));
create policy "marcar atendida" on public.peticiones_oracion for update to authenticated
  using ((select privado.tiene_rol(array['administrador', 'oracion'])))
  with check ((select privado.tiene_rol(array['administrador', 'oracion'])));
create policy "borrar peticiones" on public.peticiones_oracion for delete to authenticated
  using ((select privado.tiene_rol(array['administrador'])));

-- Mensajes de contacto: el público solo envía; solo el administrador los lee
create policy "enviar mensaje" on public.mensajes_contacto for insert to anon, authenticated
  with check (autorizacion and leido = false);
create policy "leer mensajes" on public.mensajes_contacto for select to authenticated
  using ((select privado.tiene_rol(array['administrador'])));
create policy "marcar leido" on public.mensajes_contacto for update to authenticated
  using ((select privado.tiene_rol(array['administrador'])))
  with check ((select privado.tiene_rol(array['administrador'])));
create policy "borrar mensajes" on public.mensajes_contacto for delete to authenticated
  using ((select privado.tiene_rol(array['administrador'])));

-- ---------- Permisos explícitos de la API (lo mínimo necesario) ----------
revoke all on public.administradores, public.servicios, public.eventos, public.predicas, public.testimonios,
  public.cumpleanos, public.fotos, public.peticiones_oracion, public.mensajes_contacto from anon, authenticated;

grant select on public.servicios, public.eventos, public.predicas, public.testimonios, public.cumpleanos, public.fotos to anon;
grant insert (nombre, ministerio, cita) on public.testimonios to anon;
grant insert (nombre, contacto, peticion, privada, autorizacion) on public.peticiones_oracion to anon;
grant insert (nombre, correo, mensaje, autorizacion) on public.mensajes_contacto to anon;

grant select, insert, update, delete on public.servicios, public.eventos, public.predicas, public.testimonios,
  public.cumpleanos, public.fotos, public.peticiones_oracion, public.mensajes_contacto, public.administradores to authenticated;

-- ---------- Fotos (almacenamiento) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagenes', 'imagenes', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "subir imagenes" on storage.objects for insert to authenticated
  with check (bucket_id = 'imagenes' and (select privado.tiene_rol(array['administrador', 'editor'])));
create policy "cambiar imagenes" on storage.objects for update to authenticated
  using (bucket_id = 'imagenes' and (select privado.tiene_rol(array['administrador', 'editor'])));
create policy "borrar imagenes" on storage.objects for delete to authenticated
  using (bucket_id = 'imagenes' and (select privado.tiene_rol(array['administrador', 'editor'])));

-- ---------- Índices para las consultas del sitio ----------
create index eventos_fecha_idx on public.eventos (fecha) where publicado;
create index predicas_fecha_idx on public.predicas (fecha desc) where publicado;
create index cumpleanos_mes_idx on public.cumpleanos (mes, dia) where publicado;
create index fotos_ministerio_idx on public.fotos (ministerio) where publicado;
