# Base de datos del panel (Supabase)

Proyecto de la iglesia: `https://xefwfgbrnambwvjowtcu.supabase.co` (cuenta de Supabase de la iglesia).

## Migraciones (aplicar en orden)

1. `migraciones/001_panel_administrativo.sql`: tablas, seguridad por filas, permisos y carpeta de fotos.
2. `migraciones/002_datos_de_ejemplo.sql`: datos de ejemplo (opcional; se pueden borrar desde el panel).
3. `migraciones/003_textos_del_sitio.sql`: tabla `textos` para cambiar desde el panel los textos, enlaces y fotos fijas de todas las páginas. Se puede ejecutar más de una vez.
4. `migraciones/004_comparte_tu_testimonio.sql`: formulario «Comparte tu testimonio» (el público envía sin aprobar y con autorización) y permiso para que el panel agregue testimonios ya aprobados.
5. `migraciones/005_testimonios_vigencia_y_reacciones.sql`: fecha de aprobación (vigencia de 8 días en el sitio) y reacciones «Gloria a Dios», «Aleluya» y «Cristo Vive».
6. `migraciones/006_testimonios_fila_de_publicacion.sql`: fila de espera; cada testimonio aprobado sale solo, uno cada 2 días (para cambiar el intervalo, edita `interval '2 days'` y vuelve a ejecutarla).
7. `migraciones/007_permisos_textos_y_limpieza.sql`: el visitante solo puede leer `textos` y nadie que entre por la API puede vaciar tablas, crear disparadores ni referencias. Se puede ejecutar más de una vez.
8. `migraciones/008_ministerios.sql`: tabla `ministerios` para crear y cambiar ministerios desde el panel; carga los 5 de siempre y deja que las fotos usen cualquier ministerio. Se puede ejecutar más de una vez.
9. `migraciones/009_cumpleanos_foto.sql`: columna `foto` en los cumpleaños, para las tarjetas de cumpleaños con foto del inicio. Se puede ejecutar más de una vez.

Se aplican en el proyecto: menú «SQL Editor» → pegar el contenido → «Run».

Las migraciones ya aplicadas no se cambian: cada cambio va en una migración nueva (008, 009…) y suma sus pruebas en `tests/permisos.sql`.

## Pruebas de permisos

Después de cada migración: «SQL Editor» → pegar completo `tests/permisos.sql` → «Run». Todas las filas deben decir «OK» (hoy son 40). El archivo deshace todo al final: no deja datos de prueba. Guía completa en `docs/pruebas-seguridad.md`.

## Crear el primer administrador

Los registros públicos están apagados: nadie puede crear su propia cuenta.

1. En Supabase: «Authentication» → «Users» → «Add user» → **«Create new user»** (o «Send invitation» solo cuando estén configurados los enlaces y el correo: ver más abajo). Correo y contraseña de la persona, marcar «Auto Confirm User».
   - «Send invitation» deja al usuario sin contraseña y su enlace abre `localhost:3000`, que no existe (pasó el 4/12/2026).
   - El usuario del panel es distinto de la cuenta para entrar a supabase.com, aunque use el mismo correo; tiene su propia contraseña.
   - Revisar el correo letra por letra: un correo mal escrito da «Correo o contraseña incorrectos».
2. En «SQL Editor», con el correo de esa persona:

```sql
insert into public.administradores (usuario_id, nombre, rol)
select id, 'Nombre de la persona', 'administrador'
from auth.users where email = 'correo@ejemplo.com';
```

Roles: `administrador` (todo), `editor` (contenido del sitio), `oracion` (solo peticiones de oración).

## Claves

- En el sitio solo va la clave pública (`sb_publishable_...`), en el archivo `.env` (no se sube a GitHub) y en las variables del proyecto en Vercel.
- La clave secreta (`sb_secret_...` o `service_role`) y la contraseña de la base de datos **nunca** van en el código.

## Invitaciones y «Olvidé mi contraseña»

El panel tiene pantallas para crear contraseña desde una invitación y para recuperarla («¿Olvidaste tu contraseña?»). Para que los enlaces del correo abran el panel:

1. «Authentication» → «URL Configuration»:
   - **Site URL**: la dirección del panel. En desarrollo `http://localhost:5173/admin/`; al publicar, `https://DOMINIO/admin/`.
   - **Redirect URLs**: agregar `http://localhost:5173/admin/` y, al publicar, `https://DOMINIO/admin/`.
2. Para invitar: «Users» → «Add user» → «Send invitation». La persona recibe el correo, abre el enlace y crea su contraseña en el panel. Después hay que darle su rol con la instrucción de arriba.

**Decisión del 4/12/2026:** solo el administrador tiene cuenta; los miembros de la iglesia no se registran. Como el correo del administrador es miembro del equipo de Supabase, «¿Olvidaste tu contraseña?» funciona con el correo gratuito.

**Límite del correo gratuito de Supabase:** sin un servidor de correo propio (SMTP), Supabase solo envía correos a los miembros del equipo de la organización y muy pocos por hora. Para invitar o recuperar contraseñas de personas de la iglesia hay que configurar un servicio de correo (por ejemplo, Resend, que tiene plan gratuito) en «Authentication» → «Emails» → «SMTP Settings». Mientras tanto, crear los usuarios con «Create new user» y entregar la contraseña en persona.
