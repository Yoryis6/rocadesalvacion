---
name: revision-codigo
description: Revisión de seguridad, reglas del proyecto y calidad antes de aprobar o publicar cambios.
---

# Revisión de código

Revisa los archivos nuevos o cambiados (`git diff` y `git status`) en este orden:

1. **Archivos que no se tocan a mano**
   - Ningún cambio directo en los que lista `.claude/hooks/proteger.py`: `CUENTAS*.md`, `.env`, `dist/`, `logos/`, los `.docx` ni las migraciones ya aplicadas de `supabase/migraciones/`.
   - Los ajustes de diseño van en el CSS propio de la sección, con un comentario que explique el porqué.
2. **Seguridad** (CLAUDE.md, sección 2.4)
   - En el navegador solo la clave pública de Supabase; nunca `service_role` ni claves de otros servicios.
   - Toda tabla nueva tiene RLS y suma su prueba en `supabase/tests/permisos.sql`. Las migraciones aplicadas no se cambian: se crea una nueva.
   - El texto que viene de usuarios o de la base de datos se pinta con `textContent`, nunca con `innerHTML`.
   - Sin `style=""`, sin `<script>` con código dentro del HTML, sin `onclick=""` ni fuentes o librerías de CDN.
   - Si se agrega un servicio externo, está en la CSP de **los dos** archivos iguales (`vercel.json` y `_headers`).
   - Todo texto, enlace o foto fija nueva lleva su clave (`data-texto`, `data-enlace`, `data-imagen`) para editarse desde el panel.
   - Ley 1581: casilla de autorización en todo formulario; peticiones de oración privadas; cumpleaños sin año; fotos de menores solo con autorización.
   - El panel `/admin` sigue fuera de buscadores (`robots.txt` y `<meta name="robots" content="noindex, nofollow">`).
3. **Reglas de negocio y de regresión**
   - Se respetan las decisiones del usuario (CLAUDE.md, sección 3.2) y la lista de regresión (sección 3.1).
   - Los formularios validan antes de enviar, muestran el mensaje de estado y evitan el doble envío.
4. **Interfaz**
   - Todos los textos visibles en español, sin palabras en inglés.
   - Se respetan la paleta y las tipografías de `variables.css` (CLAUDE.md, 2.2); nada de colores sueltos.
   - Se ve bien en computador (1440 px), tableta (900 px) y celular (390 px), sin barra horizontal en celular.
5. **Documentación**
   - `CLAUDE.md` describe el cambio. Si existe `AGENTS.md`, quedó sincronizado con `CLAUDE.md` (hoy no existe: no se crea).
6. **Reporte final**
   - Primero los errores graves, luego las mejoras, cada uno con ruta del archivo y número de línea, en español sencillo.
