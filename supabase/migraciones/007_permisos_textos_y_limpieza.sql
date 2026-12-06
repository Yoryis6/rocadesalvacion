-- =====================================================================
-- 007 · Ajuste de permisos: quitar privilegios de más a visitantes y al panel
-- =====================================================================
-- Problema detectado por supabase/tests/permisos.sql:
--   La tabla «textos» (migración 003) se creó concediendo permisos SIN revocar antes los
--   que Supabase otorga por defecto a anon y authenticated. Así el visitante (anon) quedó
--   con INSERT, UPDATE, DELETE, TRUNCATE, TRIGGER y REFERENCES sobre «textos», cuando solo
--   debe poder LEERLA. Las tablas de la migración 001 no tienen este problema porque allí
--   sí se hizo «revoke all ... from anon, authenticated» antes de los grants.
--
-- Esta migración:
--   1) Deja «textos» con SOLO SELECT para el visitante (el panel conserva lo suyo).
--   2) Quita TRUNCATE, TRIGGER y REFERENCES a anon y authenticated en TODAS las tablas del
--      esquema public (la API de Supabase nunca los usa; el panel conserva SELECT/INSERT/
--      UPDATE/DELETE donde ya los tenía).
--
-- No se modifica ninguna migración anterior. Nota para futuras tablas: al crearlas, hacer
-- primero «revoke all ... from anon, authenticated» y luego conceder solo lo necesario.
--
-- Cómo aplicarla: Supabase → SQL Editor → New query → pegar todo este archivo → Run.
-- Se puede ejecutar más de una vez sin dañar nada.

-- 1) «textos»: el visitante solo puede LEER
revoke all on public.textos from anon;
grant select on public.textos to anon;

-- 2) Nadie que entre por la API necesita vaciar tablas, crear disparadores ni referencias
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate, trigger, references on public.%I from anon, authenticated', t.tablename);
  end loop;
end $$;
