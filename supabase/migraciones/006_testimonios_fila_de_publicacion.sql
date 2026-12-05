-- =====================================================================
-- 006 · Testimonios: fila de espera con publicación automática
-- =====================================================================
-- Al aprobar un testimonio no sale de inmediato: la base de datos le pone una fecha de salida
-- (publicar_desde) = la del último testimonio en la fila + 2 días. Si la fila está vacía y el último
-- publicado ya tiene 2 días o más, sale en ese momento.
-- El público solo ve los testimonios cuya fecha de salida ya llegó (lo hace cumplir la seguridad RLS).
-- Cada uno se muestra 8 días desde que SALE (el sitio aplica la regla y el mínimo de 3).
-- No hace falta ninguna tarea programada: cada visita muestra los que ya llegaron a su fecha.
--
-- Requiere la migración 005. Cómo aplicarla: Supabase → SQL Editor → New query → pegar todo → Run.
-- Se puede ejecutar más de una vez sin dañar nada.

alter table public.testimonios add column if not exists publicar_desde timestamptz;
comment on column public.testimonios.publicar_desde is 'Fecha en que el testimonio aprobado sale en el sitio (fila de 2 en 2 días)';

-- Los que ya estaban aprobados salen desde su fecha de aprobación
update public.testimonios set publicar_desde = coalesce(aprobado_en, creado) where aprobado and publicar_desde is null;

-- Al aprobar: fecha de aprobación y turno en la fila. Al quitar la aprobación: sale de la fila.
create or replace function privado.fecha_aprobacion_testimonio() returns trigger
language plpgsql set search_path = '' as $$
declare
  intervalo constant interval := interval '2 days';   -- cada cuánto sale un testimonio nuevo
  ultimo timestamptz;
begin
  if new.aprobado and (tg_op = 'INSERT' or not old.aprobado) then
    new.aprobado_en := now();
    select max(t.publicar_desde) into ultimo
      from public.testimonios as t
      where t.aprobado and t.id is distinct from new.id;
    new.publicar_desde := greatest(now(), coalesce(ultimo + intervalo, now()));
  elsif not new.aprobado then
    new.aprobado_en := null;
    new.publicar_desde := null;
  end if;
  return new;
end;
$$;

drop trigger if exists testimonios_fecha_aprobacion on public.testimonios;
create trigger testimonios_fecha_aprobacion before insert or update of aprobado on public.testimonios
  for each row execute function privado.fecha_aprobacion_testimonio();

-- El público solo ve los aprobados cuya fecha de salida ya llegó; el equipo del panel ve todos
drop policy if exists "leer aprobados" on public.testimonios;
create policy "leer aprobados" on public.testimonios for select to anon, authenticated
  using ((aprobado and publicar_desde <= now()) or (select privado.tiene_rol(array['administrador', 'editor'])));

-- Las reacciones solo cuentan en testimonios ya publicados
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
    where t.id = testimonio and t.aprobado and t.publicar_desde <= now()
    returning t.gloria, t.aleluya, t.cristo_vive;
end;
$$;

revoke all on function public.reaccionar_testimonio(bigint, text, boolean) from public;
grant execute on function public.reaccionar_testimonio(bigint, text, boolean) to anon, authenticated;

create index if not exists testimonios_publicar_desde_idx on public.testimonios (publicar_desde desc) where aprobado;
