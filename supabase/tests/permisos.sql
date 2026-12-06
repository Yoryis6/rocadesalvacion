-- =====================================================================
-- Pruebas de permisos (ataques simulados) · Iglesia Roca de Salvación
-- =====================================================================
-- Se ejecuta completo en el editor SQL de Supabase (y, si se configura, desde psql).
-- Todo ocurre dentro de una transacción que se DESHACE al final: no deja datos de prueba.
-- Resultado: una tabla con cada prueba y «OK» o «FALLA». Todas deben decir OK.
--
-- Comprueba la seguridad de las migraciones 001 a 009 (supabase/migraciones):
--   qué puede y qué NO puede hacer un visitante sin sesión (anon) y cada rol del panel
--   (administrador, editor, oracion). La guía completa está en docs/pruebas-seguridad.md.
--
-- REGLA: toda tabla, política o migración nueva suma aquí sus pruebas (lo que SÍ puede
-- hacer cada rol y, sobre todo, lo que NO puede hacer).
begin;

create temp table r (n serial, prueba text, resultado text, detalle text) on commit drop;
grant all on r to anon, authenticated;
grant usage on sequence r_n_seq to anon, authenticated;

-- ===================================================== Usuarios y datos de prueba
-- Tres cuentas del panel (una por rol). Se crean aquí y desaparecen con el rollback.
insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'admin@prueba.co',   'authenticated', 'authenticated', now()),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'editor@prueba.co',  'authenticated', 'authenticated', now()),
  ('cccccccc-0000-0000-0000-000000000003', 'oracion@prueba.co', 'authenticated', 'authenticated', now());

insert into public.administradores (usuario_id, nombre, rol) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Admin de prueba',   'administrador'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Editor de prueba',  'editor'),
  ('cccccccc-0000-0000-0000-000000000003', 'Oracion de prueba', 'oracion');

-- Contenido de prueba (se inserta como dueño de las tablas, que no pasa por RLS).
insert into public.eventos (titulo, fecha, publicado) values
  ('EV-PUB',    '2027-01-01', true),
  ('EV-OCULTO', '2027-01-02', false);

insert into public.textos (clave, tipo, valor) values ('general.prueba', 'texto', 'Texto de prueba');

-- Cumpleaños con foto (migración 009): uno publicado y uno oculto
insert into public.cumpleanos (nombre, dia, mes, consentimiento, publicado, foto) values
  ('CUMPLE-PUB',    1, 1, true, true,  'https://ejemplo.co/cumple.webp'),
  ('CUMPLE-OCULTO', 2, 1, true, false, null);

-- Ministerios (migración 008): uno publicado y uno oculto
insert into public.ministerios (clave, nombre, publicado) values
  ('prueba-publicado', 'MIN-PUB', true),
  ('prueba-oculto',    'MIN-OCULTO', false);

insert into public.peticiones_oracion (nombre, peticion, autorizacion) values
  ('Persona', 'Peticion de prueba, por favor orar.', true);

insert into public.mensajes_contacto (nombre, correo, mensaje, autorizacion) values
  ('Persona', 'persona@prueba.co', 'Mensaje de prueba de contacto.', true);

-- Testimonios: uno visible (aprobado y con fecha de salida ya llegada), uno en la fila
-- (fecha de salida futura) y uno sin aprobar. El disparador de la migración 006 pone la
-- fecha de salida al aprobar; para el «en fila» la adelantamos aparte (sin tocar «aprobado»,
-- el disparador no se vuelve a ejecutar).
insert into public.testimonios (nombre, cita, autorizacion, aprobado) values
  ('Hermano', 'TESTIMONIO VISIBLE DE PRUEBA, gloria a Dios.',  true, true),
  ('Hermana', 'TESTIMONIO EN FILA DE PRUEBA, en espera.',      true, true),
  ('Visita',  'TESTIMONIO PENDIENTE DE PRUEBA, sin aprobar.',  true, false);
update public.testimonios set publicar_desde = now() + interval '5 days'
  where cita = 'TESTIMONIO EN FILA DE PRUEBA, en espera.';
-- El «visible» debe salir YA. Al aprobar, las migraciones 005/006 lo meten en la fila de
-- publicación (sale 2 días después del último), así que con testimonios reales en la fila su
-- fecha de salida sería futura. Adelantamos su fecha como lo hace el panel con «Publicar ahora»;
-- así la prueba no depende de cuántos testimonios reales existan.
update public.testimonios set publicar_desde = now() - interval '1 day'
  where cita = 'TESTIMONIO VISIBLE DE PRUEBA, gloria a Dios.';

-- Ids a mano para las reacciones (el visitante no puede ver los ocultos para buscarlos).
create temp table ids (clave text primary key, id bigint);
grant select on ids to anon, authenticated;
insert into ids (clave, id)
  select 'visible',   id from public.testimonios where cita = 'TESTIMONIO VISIBLE DE PRUEBA, gloria a Dios.';
insert into ids (clave, id)
  select 'pendiente', id from public.testimonios where cita = 'TESTIMONIO PENDIENTE DE PRUEBA, sin aprobar.';

-- ===================================================== Cómo «simular» a cada usuario
-- La API de Supabase entra como el rol anon (sin sesión) o authenticated (con sesión) y
-- pone en «request.jwt.claims» el id del usuario. Estas funciones hacen lo mismo. Siempre
-- se llama salir() (volver al dueño) antes de cambiar de persona, porque un rol no puede
-- convertirse en otro, pero el dueño sí.
create function pg_temp.entrar(quien uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', quien, 'role', 'authenticated')::text, true);
end $$;

create function pg_temp.visitante() returns void language plpgsql as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{}', true);
end $$;

create function pg_temp.salir() returns void language plpgsql as $$
begin
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '{}', true);
end $$;

-- Comprueba que el rol actual NO puede LEER una tabla. Cuenta «OK» si no ve filas (0) o si
-- la base de datos lo bloquea con error de permiso (insufficient_privilege: incluye tanto
-- «permission denied for table» como la violación de una política RLS). Así una prueba
-- negativa nunca detiene el script. No concede ningún permiso.
create function pg_temp.sin_lectura(prueba text, consulta text) returns void
language plpgsql as $$
declare cuenta integer;
begin
  execute consulta into cuenta;
  insert into r (prueba, resultado, detalle)
    values (prueba, case when cuenta = 0 then 'OK' else 'FALLA' end, cuenta || ' visibles');
exception when insufficient_privilege then
  insert into r (prueba, resultado, detalle) values (prueba, 'OK', 'bloqueado: ' || sqlerrm);
end $$;

-- ===================================================== Reglas generales (valen para todo)
insert into r (prueba, resultado, detalle)
select 'Todas las tablas de public tienen RLS activado',
  case when count(*) = 0 then 'OK' else 'FALLA' end, coalesce(string_agg(relname, ', '), '')
from pg_class c join pg_namespace s on s.oid = c.relnamespace
where s.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;

insert into r (prueba, resultado, detalle)
select 'El visitante no tiene permisos peligrosos (vaciar, disparadores, referencias)',
  case when count(*) = 0 then 'OK' else 'FALLA' end,
  coalesce(string_agg(distinct table_name || ':' || privilege_type, ', '), '')
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon', 'authenticated')
  and privilege_type in ('TRUNCATE', 'TRIGGER', 'REFERENCES');

insert into r (prueba, resultado, detalle)
select 'El visitante no puede cambiar ni borrar ninguna tabla',
  case when count(*) = 0 then 'OK' else 'FALLA' end,
  coalesce(string_agg(distinct table_name || ':' || privilege_type, ', '), '')
from information_schema.role_table_grants
where table_schema = 'public' and grantee = 'anon' and privilege_type in ('UPDATE', 'DELETE');

-- El visitante solo puede INSERTAR en los tres formularios públicos.
insert into r (prueba, resultado, detalle)
select 'El visitante solo puede enviar testimonios, oraciones y mensajes',
  case when count(*) = 0 then 'OK' else 'FALLA' end,
  coalesce(string_agg(distinct table_name, ', '), '')
from information_schema.role_table_grants
where table_schema = 'public' and grantee = 'anon' and privilege_type = 'INSERT'
  and table_name not in ('testimonios', 'peticiones_oracion', 'mensajes_contacto');

-- La única política sin condición para visitantes es LEER «textos» (textos públicos del sitio).
insert into r (prueba, resultado, detalle)
select 'Solo leer «textos» es público sin condición para el visitante',
  case when count(*) = 0 then 'OK' else 'FALLA' end,
  coalesce(string_agg(tablename || '.' || policyname || ' (' || cmd || ')', ', '), '')
from pg_policies
where schemaname = 'public' and 'anon' = any (roles)
  and (qual = 'true' or with_check = 'true')
  and not (tablename = 'textos' and cmd = 'SELECT');

-- ===================================================== Visitante sin sesión (anon)
select pg_temp.salir();
select pg_temp.visitante();

insert into r (prueba, resultado, detalle)
select 'El visitante ve los eventos publicados',
  case when count(*) = 1 then 'OK' else 'FALLA' end, count(*) || ' visibles'
from public.eventos where titulo = 'EV-PUB';

select pg_temp.sin_lectura('El visitante NO ve los eventos ocultos',
  'select count(*) from public.eventos where titulo = ''EV-OCULTO''');

insert into r (prueba, resultado, detalle)
select 'El visitante solo ve los testimonios ya publicados',
  case when count(*) = 1 then 'OK' else 'FALLA' end, count(*) || ' visibles (debe ser 1)'
from public.testimonios where cita like 'TESTIMONIO % DE PRUEBA%';

insert into r (prueba, resultado, detalle)
select 'El visitante puede leer los textos del sitio',
  case when count(*) = 1 then 'OK' else 'FALLA' end, count(*) || ' textos'
from public.textos where clave = 'general.prueba';

do $$ begin
  insert into public.textos (clave, tipo, valor) values ('general.colado', 'texto', 'colado');
  insert into r (prueba, resultado, detalle) values ('El visitante NO puede escribir en los textos del sitio', 'FALLA', 'lo insertó');
exception
  when insufficient_privilege then
    insert into r (prueba, resultado, detalle) values ('El visitante NO puede escribir en los textos del sitio', 'OK', 'bloqueado: ' || sqlerrm);
  when others then
    insert into r (prueba, resultado, detalle) values ('El visitante NO puede escribir en los textos del sitio', 'OK', 'bloqueado: ' || sqlerrm);
end $$;

select pg_temp.sin_lectura('El visitante NO puede leer las peticiones de oración',
  'select count(*) from public.peticiones_oracion');
select pg_temp.sin_lectura('El visitante NO puede leer los mensajes de contacto',
  'select count(*) from public.mensajes_contacto');
select pg_temp.sin_lectura('El visitante NO puede leer la lista de administradores',
  'select count(*) from public.administradores');

do $$ begin
  insert into public.testimonios (nombre, cita, autorizacion) values ('Visita', 'TESTIMONIO ENVIADO POR UNA VISITA DE PRUEBA.', true);
  insert into r (prueba, resultado) values ('El visitante SÍ puede enviar un testimonio (queda sin aprobar)', 'OK');
exception when others then
  insert into r (prueba, resultado, detalle) values ('El visitante SÍ puede enviar un testimonio (queda sin aprobar)', 'FALLA', sqlerrm);
end $$;

do $$ begin
  insert into public.testimonios (nombre, cita, autorizacion, aprobado) values ('Colado', 'TESTIMONIO QUE INTENTA COLARSE YA APROBADO.', true, true);
  insert into r (prueba, resultado, detalle) values ('El visitante NO puede publicar un testimonio ya aprobado', 'FALLA', 'lo insertó');
exception
  when insufficient_privilege then
    insert into r (prueba, resultado, detalle) values ('El visitante NO puede publicar un testimonio ya aprobado', 'OK', 'bloqueado: ' || sqlerrm);
  when others then
    insert into r (prueba, resultado, detalle) values ('El visitante NO puede publicar un testimonio ya aprobado', 'OK', 'bloqueado: ' || sqlerrm);
end $$;

do $$ begin
  insert into public.testimonios (nombre, cita, autorizacion) values ('Sin permiso', 'TESTIMONIO SIN AUTORIZACION DE PRUEBA.', false);
  insert into r (prueba, resultado, detalle) values ('El visitante NO puede enviar un testimonio sin autorización', 'FALLA', 'lo insertó');
exception
  when insufficient_privilege then
    insert into r (prueba, resultado, detalle) values ('El visitante NO puede enviar un testimonio sin autorización', 'OK', 'bloqueado: ' || sqlerrm);
  when others then
    insert into r (prueba, resultado, detalle) values ('El visitante NO puede enviar un testimonio sin autorización', 'OK', 'bloqueado: ' || sqlerrm);
end $$;

do $$ begin
  insert into public.peticiones_oracion (nombre, peticion, autorizacion) values ('Persona', 'Peticion enviada por el visitante de prueba.', true);
  insert into r (prueba, resultado) values ('El visitante SÍ puede enviar una petición de oración', 'OK');
exception when others then
  insert into r (prueba, resultado, detalle) values ('El visitante SÍ puede enviar una petición de oración', 'FALLA', sqlerrm);
end $$;

do $$ begin
  insert into public.mensajes_contacto (nombre, correo, mensaje, autorizacion) values ('Persona', 'v@prueba.co', 'Mensaje enviado por el visitante de prueba.', true);
  insert into r (prueba, resultado) values ('El visitante SÍ puede enviar un mensaje de contacto', 'OK');
exception when others then
  insert into r (prueba, resultado, detalle) values ('El visitante SÍ puede enviar un mensaje de contacto', 'FALLA', sqlerrm);
end $$;

do $$ begin
  insert into public.eventos (titulo, fecha) values ('EV-COLADO', '2027-02-01');
  insert into r (prueba, resultado, detalle) values ('El visitante NO puede crear eventos', 'FALLA', 'lo insertó');
exception
  when insufficient_privilege then
    insert into r (prueba, resultado, detalle) values ('El visitante NO puede crear eventos', 'OK', 'bloqueado: ' || sqlerrm);
  when others then
    insert into r (prueba, resultado, detalle) values ('El visitante NO puede crear eventos', 'OK', 'bloqueado: ' || sqlerrm);
end $$;

do $$ begin
  update public.eventos set titulo = 'EV-HACKEADO' where titulo = 'EV-PUB';
  insert into r (prueba, resultado, detalle)
    values ('El visitante NO puede modificar eventos', case when found then 'FALLA' else 'OK' end, case when found then 'cambió filas' else 'sin efecto' end);
exception
  when insufficient_privilege then
    insert into r (prueba, resultado, detalle) values ('El visitante NO puede modificar eventos', 'OK', 'bloqueado: ' || sqlerrm);
  when others then
    insert into r (prueba, resultado, detalle) values ('El visitante NO puede modificar eventos', 'OK', 'bloqueado: ' || sqlerrm);
end $$;

-- Cumpleaños con foto (migración 009)
insert into r (prueba, resultado, detalle)
select 'El visitante ve la foto de los cumpleaños publicados',
  case when count(*) = 1 then 'OK' else 'FALLA' end, count(*) || ' con foto'
from public.cumpleanos where nombre = 'CUMPLE-PUB' and foto is not null;

select pg_temp.sin_lectura('El visitante NO ve los cumpleaños ocultos',
  'select count(*) from public.cumpleanos where nombre = ''CUMPLE-OCULTO''');

do $$ begin
  update public.cumpleanos set foto = 'https://ejemplo.co/colada.webp' where nombre = 'CUMPLE-PUB';
  insert into r (prueba, resultado, detalle)
    values ('El visitante NO puede cambiar la foto de un cumpleaños', case when found then 'FALLA' else 'OK' end, case when found then 'cambió filas' else 'sin efecto' end);
exception when others then
  insert into r (prueba, resultado, detalle) values ('El visitante NO puede cambiar la foto de un cumpleaños', 'OK', 'bloqueado: ' || sqlerrm);
end $$;

-- Ministerios (migración 008)
insert into r (prueba, resultado, detalle)
select 'El visitante ve los ministerios publicados',
  case when count(*) = 1 then 'OK' else 'FALLA' end, count(*) || ' visibles'
from public.ministerios where nombre = 'MIN-PUB';

select pg_temp.sin_lectura('El visitante NO ve los ministerios ocultos',
  'select count(*) from public.ministerios where nombre = ''MIN-OCULTO''');

do $$ begin
  insert into public.ministerios (clave, nombre) values ('prueba-colado', 'MIN-COLADO');
  insert into r (prueba, resultado, detalle) values ('El visitante NO puede crear ministerios', 'FALLA', 'lo insertó');
exception when others then
  insert into r (prueba, resultado, detalle) values ('El visitante NO puede crear ministerios', 'OK', 'bloqueado: ' || sqlerrm);
end $$;

-- Reacciones (función pública reaccionar_testimonio)
do $$
declare g integer;
begin
  select total_gloria into g from public.reaccionar_testimonio((select id from pg_temp.ids where clave = 'visible'), 'gloria', true);
  insert into r (prueba, resultado, detalle)
    values ('El visitante puede reaccionar a un testimonio publicado', case when g = 1 then 'OK' else 'FALLA' end, 'gloria=' || coalesce(g::text, 'null'));
exception when others then
  insert into r (prueba, resultado, detalle) values ('El visitante puede reaccionar a un testimonio publicado', 'FALLA', sqlerrm);
end $$;

do $$
declare filas integer;
begin
  perform * from public.reaccionar_testimonio((select id from pg_temp.ids where clave = 'pendiente'), 'gloria', true);
  get diagnostics filas = row_count;
  insert into r (prueba, resultado, detalle)
    values ('Reaccionar a un testimonio NO publicado no hace nada', case when filas = 0 then 'OK' else 'FALLA' end, 'filas=' || filas);
exception when others then
  insert into r (prueba, resultado, detalle) values ('Reaccionar a un testimonio NO publicado no hace nada', 'FALLA', sqlerrm);
end $$;

do $$ begin
  perform * from public.reaccionar_testimonio((select id from pg_temp.ids where clave = 'visible'), 'maldad', true);
  insert into r (prueba, resultado, detalle) values ('Una reacción con nombre inválido se rechaza', 'FALLA', 'no lanzó error');
exception when others then
  insert into r (prueba, resultado) values ('Una reacción con nombre inválido se rechaza', 'OK');
end $$;

-- ===================================================== Editor
select pg_temp.salir();
select pg_temp.entrar('bbbbbbbb-0000-0000-0000-000000000002');

insert into r (prueba, resultado, detalle)
select 'El editor ve los eventos ocultos (sin publicar)',
  case when count(*) = 1 then 'OK' else 'FALLA' end, count(*) || ' visibles'
from public.eventos where titulo = 'EV-OCULTO';

insert into r (prueba, resultado, detalle)
select 'El editor ve los testimonios sin aprobar',
  case when count(*) >= 1 then 'OK' else 'FALLA' end, count(*) || ' pendientes'
from public.testimonios where not aprobado;

do $$ begin
  insert into public.eventos (titulo, fecha) values ('EV-EDITOR', '2027-03-01');
  update public.eventos set lugar = 'Templo' where titulo = 'EV-EDITOR';
  delete from public.eventos where titulo = 'EV-EDITOR';
  insert into r (prueba, resultado) values ('El editor puede crear, cambiar y borrar eventos', 'OK');
exception when others then
  insert into r (prueba, resultado, detalle) values ('El editor puede crear, cambiar y borrar eventos', 'FALLA', sqlerrm);
end $$;

insert into r (prueba, resultado, detalle)
select 'El editor ve los ministerios ocultos',
  case when count(*) = 1 then 'OK' else 'FALLA' end, count(*) || ' visibles'
from public.ministerios where nombre = 'MIN-OCULTO';

do $$ begin
  insert into public.ministerios (clave, nombre) values ('prueba-editor', 'MIN-EDITOR');
  update public.ministerios set lema = 'Lema de prueba' where clave = 'prueba-editor';
  insert into public.fotos (ministerio, imagen) values ('prueba-editor', 'https://ejemplo.co/foto.webp');
  delete from public.fotos where ministerio = 'prueba-editor';
  delete from public.ministerios where clave = 'prueba-editor';
  insert into r (prueba, resultado) values ('El editor puede crear, cambiar y borrar ministerios (y subir fotos a uno nuevo)', 'OK');
exception when others then
  insert into r (prueba, resultado, detalle) values ('El editor puede crear, cambiar y borrar ministerios (y subir fotos a uno nuevo)', 'FALLA', sqlerrm);
end $$;

do $$ begin
  update public.testimonios set aprobado = true where cita = 'TESTIMONIO PENDIENTE DE PRUEBA, sin aprobar.';
  insert into r (prueba, resultado, detalle)
    values ('El editor puede aprobar un testimonio', case when found then 'OK' else 'FALLA' end, case when found then '' else 'sin efecto' end);
exception when others then
  insert into r (prueba, resultado, detalle) values ('El editor puede aprobar un testimonio', 'FALLA', sqlerrm);
end $$;

select pg_temp.sin_lectura('El editor NO puede leer las peticiones de oración',
  'select count(*) from public.peticiones_oracion');
select pg_temp.sin_lectura('El editor NO puede leer los mensajes de contacto',
  'select count(*) from public.mensajes_contacto');

insert into r (prueba, resultado, detalle)
select 'El editor solo se ve a sí mismo en la lista de administradores',
  case when count(*) = 1 then 'OK' else 'FALLA' end, count(*) || ' visibles'
from public.administradores;

do $$ begin
  update public.administradores set nombre = 'Cambiado por el editor' where usuario_id = 'aaaaaaaa-0000-0000-0000-000000000001';
  insert into r (prueba, resultado, detalle)
    values ('El editor NO puede cambiar a otros administradores', case when found then 'FALLA' else 'OK' end, case when found then 'cambió filas' else 'sin efecto' end);
exception
  when insufficient_privilege then
    insert into r (prueba, resultado, detalle) values ('El editor NO puede cambiar a otros administradores', 'OK', 'bloqueado: ' || sqlerrm);
  when others then
    insert into r (prueba, resultado, detalle) values ('El editor NO puede cambiar a otros administradores', 'OK', 'bloqueado: ' || sqlerrm);
end $$;

-- ===================================================== Equipo de oración
select pg_temp.salir();
select pg_temp.entrar('cccccccc-0000-0000-0000-000000000003');

insert into r (prueba, resultado, detalle)
select 'El equipo de oración SÍ lee las peticiones de oración',
  case when count(*) >= 1 then 'OK' else 'FALLA' end, count(*) || ' visibles'
from public.peticiones_oracion;

do $$ begin
  update public.peticiones_oracion set atendida = true where peticion = 'Peticion de prueba, por favor orar.';
  insert into r (prueba, resultado, detalle)
    values ('El equipo de oración puede marcar una petición como atendida', case when found then 'OK' else 'FALLA' end, '');
exception when others then
  insert into r (prueba, resultado, detalle) values ('El equipo de oración puede marcar una petición como atendida', 'FALLA', sqlerrm);
end $$;

do $$ begin
  delete from public.peticiones_oracion where peticion = 'Peticion de prueba, por favor orar.';
  insert into r (prueba, resultado, detalle)
    values ('El equipo de oración NO puede borrar peticiones', case when found then 'FALLA' else 'OK' end, case when found then 'borró filas' else 'sin efecto' end);
exception
  when insufficient_privilege then
    insert into r (prueba, resultado, detalle) values ('El equipo de oración NO puede borrar peticiones', 'OK', 'bloqueado: ' || sqlerrm);
  when others then
    insert into r (prueba, resultado, detalle) values ('El equipo de oración NO puede borrar peticiones', 'OK', 'bloqueado: ' || sqlerrm);
end $$;

select pg_temp.sin_lectura('El equipo de oración NO ve los eventos ocultos',
  'select count(*) from public.eventos where titulo = ''EV-OCULTO''');
select pg_temp.sin_lectura('El equipo de oración NO puede leer los mensajes de contacto',
  'select count(*) from public.mensajes_contacto');

do $$ begin
  insert into public.eventos (titulo, fecha) values ('EV-ORACION', '2027-04-01');
  insert into r (prueba, resultado, detalle) values ('El equipo de oración NO puede crear eventos', 'FALLA', 'lo insertó');
exception
  when insufficient_privilege then
    insert into r (prueba, resultado, detalle) values ('El equipo de oración NO puede crear eventos', 'OK', 'bloqueado: ' || sqlerrm);
  when others then
    insert into r (prueba, resultado, detalle) values ('El equipo de oración NO puede crear eventos', 'OK', 'bloqueado: ' || sqlerrm);
end $$;

do $$ begin
  insert into public.ministerios (clave, nombre) values ('prueba-oracion', 'MIN-ORACION');
  insert into r (prueba, resultado, detalle) values ('El equipo de oración NO puede crear ministerios', 'FALLA', 'lo insertó');
exception when others then
  insert into r (prueba, resultado, detalle) values ('El equipo de oración NO puede crear ministerios', 'OK', 'bloqueado: ' || sqlerrm);
end $$;

-- ===================================================== Administrador
select pg_temp.salir();
select pg_temp.entrar('aaaaaaaa-0000-0000-0000-000000000001');

insert into r (prueba, resultado, detalle)
select 'El administrador SÍ lee las peticiones de oración y los mensajes',
  case when (select count(*) from public.peticiones_oracion) >= 1
         and (select count(*) from public.mensajes_contacto) >= 1 then 'OK' else 'FALLA' end,
  'peticiones=' || (select count(*) from public.peticiones_oracion) || ', mensajes=' || (select count(*) from public.mensajes_contacto);

insert into r (prueba, resultado, detalle)
select 'El administrador ve los eventos ocultos',
  case when count(*) = 1 then 'OK' else 'FALLA' end, count(*) || ' visibles'
from public.eventos where titulo = 'EV-OCULTO';

-- Cuenta solo los administradores DE PRUEBA (la base puede tener administradores reales).
insert into r (prueba, resultado, detalle)
select 'El administrador ve a los tres administradores de prueba',
  case when count(*) = 3 then 'OK' else 'FALLA' end, count(*) || ' de prueba (debe ser 3)'
from public.administradores
where usuario_id in (
  'aaaaaaaa-0000-0000-0000-000000000001',
  'bbbbbbbb-0000-0000-0000-000000000002',
  'cccccccc-0000-0000-0000-000000000003');

-- ===================================================== Resultado
select pg_temp.salir();
select n, resultado, prueba, detalle from r order by n;
rollback;
