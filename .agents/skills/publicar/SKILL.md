---
name: publicar
description: Lista de verificación antes de enviar cambios a main, que Vercel publica solo.
---

# Antes de publicar

Cada envío a `main` lo publica Vercel solo, así que revisa esto antes:

1. **Al día con el repositorio:** `git pull --rebase` (el asistente también sube cambios).
2. **Compilación y HTML:** `npm run verificar` sin errores ni avisos nuevos (hace `npm run build` y valida el HTML de `dist/`).
3. **Base de datos (si hubo migración):** respaldo previo, migración nueva aplicada en Supabase, pruebas en `supabase/tests/permisos.sql` todas en «OK» y sin avisos nuevos en el asesor de seguridad.
4. **Pruebas a mano en el sitio** (`npm run preview`, en computador y en celular): enviar un formulario (oración, contacto o testimonio) con y sin la casilla de autorización; entrar al panel `/admin`; ver que un cambio del panel aparece al instante en una pestaña abierta. Recorre además la lista de regresión (AGENTS.md, sección 3.1).
5. **Después de publicar:** en GitHub, que `mantenimiento.yml` terminó en verde; y en Vercel, que el despliegue de producción quedó «Ready».
6. **Volver a la versión anterior (Vercel):** si algo salió mal, en Vercel → el proyecto → **Deployments** → el despliegue bueno anterior → **⋯ → Promote to Production** (restauración instantánea, sin recompilar). Luego arregla el código y vuelve a publicar con un nuevo envío a `main`.
7. **Nunca** subir `.env`, `CUENTAS*.md`, claves ni contraseñas (Gitleaks las detecta y falla la revisión).

Publicar en Vercel está pendiente hasta que el usuario apruebe el sitio (AGENTS.md, sección 5).
