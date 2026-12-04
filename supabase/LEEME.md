# Base de datos del panel (Supabase)

Proyecto de la iglesia: `https://xefwfgbrnambwvjowtcu.supabase.co` (cuenta de Supabase de la iglesia).

## Migraciones (aplicar en orden)

1. `migraciones/001_panel_administrativo.sql`: tablas, seguridad por filas, permisos y carpeta de fotos.
2. `migraciones/002_datos_de_ejemplo.sql`: datos de ejemplo (opcional; se pueden borrar desde el panel).

Se aplican en el proyecto: menú «SQL Editor» → pegar el contenido → «Run».

## Crear el primer administrador

Los registros públicos están apagados: nadie puede crear su propia cuenta.

1. En Supabase: «Authentication» → «Users» → «Add user» → **«Create new user»** (no «Send invitation»). Correo y contraseña de la persona, marcar «Auto Confirm User».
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
