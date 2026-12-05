-- =====================================================================
-- 005 · Testimonios: vigencia de 8 días y reacciones («Gloria a Dios», «Aleluya», «Cristo Vive»)
-- =====================================================================
-- Vigencia: cada testimonio cuenta sus 8 días desde que se APRUEBA (aprobado_en).
--   El sitio muestra los vigentes en un carrusel; si quedan menos de 3, muestra los 3 más recientes.
-- Reacciones: cualquier visitante, sin cuenta, puede sumar o quitar su reacción. Solo se cuentan
--   en testimonios aprobados y solo con la función reaccionar_testimonio (el público no puede escribir
--   directamente en la tabla).
--
-- Cómo aplicarla: Supabase → SQL Editor → New query → pegar todo este archivo → Run.
-- Se puede ejecutar más de una vez sin dañar nada.

alter table public.testimonios
  add column if not exists aprobado_en timestamptz,
  add column if not exists gloria      integer not null default 0 check (gloria >= 0),
  add column if not exists aleluya     integer not null default 0 check (aleluya >= 0),
  add column if not exists cristo_vive integer not null default 0 check (cristo_vive >= 0);

comment on column public.testimonios.aprobado_en is 'Cuándo se aprobó: desde ahí cuentan los 8 días de vigencia en el sitio';

-- Los que ya estaban aprobados toman como fecha la de envío
update public.testimonios set aprobado_en = creado where aprobado and aprobado_en is null;

-- Al aprobar se anota la fecha; al quitar la aprobación se borra (si se aprueba otra vez, vuelve a contar)
create or replace function privado.fecha_aprobacion_testimonio() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.aprobado and (tg_op = 'INSERT' or not old.aprobado) then
    new.aprobado_en := now();
  elsif not new.aprobado then
    new.aprobado_en := null;
  end if;
  return new;
end;
$$;

drop trigger if exists testimonios_fecha_aprobacion on public.testimonios;
create trigger testimonios_fecha_aprobacion before insert or update of aprobado on public.testimonios
  for each row execute function privado.fecha_aprobacion_testimonio();

-- Sumar (sumar = true) o quitar (sumar = false) una reacción. Devuelve los totales nuevos.
create or replace function public.reaccionar_testimonio(testimonio bigint, reaccion text, sumar boolean default true)
returns table (total_gloria integer, total_aleluya integer, total_cristo_vive integer)
language plpgsql security definer set search_path = '' as $$
declare
  cambio integer := case when sumar then 1 else -1 end;
begin
  if reaccion not in ('gloria', 'aleluya', 'cristo_vive') then
    raise exception 'Reacción no válida';
  end if;
  return query
    update public.testimonios as t set
      gloria      = greatest(t.gloria      + case when reaccion = 'gloria'      then cambio else 0 end, 0),
      aleluya     = greatest(t.aleluya     + case when reaccion = 'aleluya'     then cambio else 0 end, 0),
      cristo_vive = greatest(t.cristo_vive + case when reaccion = 'cristo_vive' then cambio else 0 end, 0)
    where t.id = testimonio and t.aprobado
    returning t.gloria, t.aleluya, t.cristo_vive;
end;
$$;

revoke all on function public.reaccionar_testimonio(bigint, text, boolean) from public;
grant execute on function public.reaccionar_testimonio(bigint, text, boolean) to anon, authenticated;

create index if not exists testimonios_aprobado_en_idx on public.testimonios (aprobado_en desc) where aprobado;
