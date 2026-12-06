-- =====================================================================
-- 009 · Foto en los cumpleaños (pedido del usuario, 6/12/2026)
-- =====================================================================
-- En Comunidad los cumpleaños pasan a tarjetas con la foto de la persona y sus datos debajo,
-- en tres bloques que rotan: mes pasado, este mes y próximo mes.
-- Esta migración solo agrega la columna «foto» (dirección https de la carpeta de fotos).
--
-- Ley 1581: la foto solo se publica con la autorización de la persona (la casilla
-- «consentimiento» ya es obligatoria); de menores de edad, con autorización escrita de sus padres.
-- Permisos: no cambian. El visitante lee la tabla completa de lo publicado (concesión por tabla
-- de la migración 001) y solo el administrador y el editor la cambian.
--
-- Cómo aplicarla: Supabase → SQL Editor → New query → pegar todo este archivo → Run.
-- Se puede ejecutar más de una vez sin dañar nada. Después, correr supabase/tests/permisos.sql.

alter table public.cumpleanos add column if not exists foto text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'cumpleanos_foto_https' and conrelid = 'public.cumpleanos'::regclass) then
    alter table public.cumpleanos add constraint cumpleanos_foto_https check (foto is null or foto ~ '^https://');
  end if;
end $$;
