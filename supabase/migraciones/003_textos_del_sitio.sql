-- =====================================================================
-- 003 · Textos, enlaces e imágenes fijas del sitio, editables desde el panel
-- =====================================================================
-- Cada texto del sitio tiene una clave en el HTML (data-texto, data-enlace o data-imagen).
-- Si la clave NO está en esta tabla, el sitio muestra el texto original del HTML.
-- Si está, muestra el valor guardado. «Restaurar original» en el panel borra la fila.
--
-- Cómo aplicarla: Supabase → SQL Editor → New query → pegar todo este archivo → Run.
-- Se puede ejecutar más de una vez sin dañar nada.

create table if not exists public.textos (
  clave       text primary key check (clave ~ '^[a-z0-9]+(\.[a-z0-9-]+)+$' and char_length(clave) <= 80),
  tipo        text not null default 'texto' check (tipo in ('texto', 'enlace', 'imagen')),
  valor       text not null check (char_length(valor) between 1 and 3000),
  actualizado timestamptz not null default now(),
  -- Los enlaces y las imágenes solo pueden ser direcciones seguras (https) o rutas del propio sitio
  constraint textos_direccion_segura check (tipo = 'texto' or valor ~ '^(https://|/[^/])')
);

comment on table public.textos is 'Textos, enlaces e imágenes fijas del sitio que se cambian desde el panel. Sin fila = texto original del HTML.';

-- Fecha de la última modificación
create or replace function privado.marcar_actualizado() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.actualizado := now();
  return new;
end;
$$;

drop trigger if exists textos_actualizado on public.textos;
create trigger textos_actualizado before update on public.textos
  for each row execute function privado.marcar_actualizado();

-- ---------- Seguridad (RLS) ----------
alter table public.textos enable row level security;

drop policy if exists "leer textos" on public.textos;
create policy "leer textos" on public.textos for select to anon, authenticated using (true);

drop policy if exists "gestionar textos" on public.textos;
create policy "gestionar textos" on public.textos for all to authenticated
  using ((select privado.tiene_rol(array['administrador', 'editor'])))
  with check ((select privado.tiene_rol(array['administrador', 'editor'])));

grant select on public.textos to anon;
grant select, insert, update, delete on public.textos to authenticated;
