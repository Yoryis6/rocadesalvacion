-- =====================================================================
-- 004 · «Comparte tu testimonio»: formulario público en Comunidad
-- =====================================================================
-- Cualquier persona, sin cuenta, puede enviar su testimonio. Queda SIN APROBAR y no se ve en el sitio
-- hasta que el administrador o el editor lo aprueben en el panel.
-- Ley 1581: la persona debe autorizar la publicación y el tratamiento de sus datos.
--
-- Cómo aplicarla: Supabase → SQL Editor → New query → pegar todo este archivo → Run.
-- Se puede ejecutar más de una vez sin dañar nada.

-- ¿La persona autorizó publicar su testimonio? (los que agrega el panel quedan en false: los registra el equipo)
alter table public.testimonios add column if not exists autorizacion boolean not null default false;
comment on column public.testimonios.autorizacion is 'true = enviado desde el sitio con la casilla de autorización marcada (Ley 1581)';

-- El público solo puede enviar testimonios sin aprobar y con la autorización marcada
drop policy if exists "enviar testimonio" on public.testimonios;
create policy "enviar testimonio" on public.testimonios for insert to anon, authenticated
  with check (aprobado = false and autorizacion);

-- El administrador y el editor pueden agregar testimonios ya aprobados desde el panel
drop policy if exists "agregar testimonios" on public.testimonios;
create policy "agregar testimonios" on public.testimonios for insert to authenticated
  with check ((select privado.tiene_rol(array['administrador', 'editor'])));

-- Columnas que el público puede escribir (nunca «aprobado»)
revoke insert on public.testimonios from anon;
grant insert (nombre, ministerio, cita, autorizacion) on public.testimonios to anon;
