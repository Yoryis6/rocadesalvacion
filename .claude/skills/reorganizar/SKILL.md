---
name: reorganizar
description: Guía para reorganizar o limpiar código sin romper el sitio, las cuentas ni la publicación.
---

# Reorganizar código sin romper nada

Antes de nada, lee CLAUDE.md, sección 3 (reglas para no romper lo que ya funciona).

1. **Antes de tocar código**
   - Busca quién usa la función, clase o archivo antes de cambiarla. En PowerShell:
     ```powershell
     cd H:\PROYECTOS\rocadesalvacion
     Select-String -Path *.html,ministerios\*.html,src\**\*,admin\**\* -Pattern "nombre"
     ```
     Revisa páginas, `src/js/`, `src/css/`, `src/parciales/`, `admin/` y `supabase/`.
   - No toques piezas compartidas (`.tarjeta`, `.rejilla`, `.boton`, `.contenedor`, `.seccion`, `data-aparecer`, `data-lista`) para arreglar una sola sección: usa la clase propia de esa sección (CLAUDE.md, sección 3, regla 3).
   - No cambies nombres de columnas o tablas de Supabase ni claves públicas (`data-texto`, `data-enlace`, `data-imagen`) sin actualizar todas sus referencias.
   - No cambies las migraciones ya aplicadas de `supabase/migraciones/`: crea una nueva (el hook `.claude/hooks/proteger.py` bloquea editarlas).
2. **Durante el cambio**
   - Cambios pequeños y verificables, uno a la vez.
   - No agregues dependencias ni cambies el stack sin permiso del usuario (CLAUDE.md, 2.1).
   - Conserva las clases CSS, la paleta y el diseño. Nada de `style=""`, `<script>` con código dentro del HTML ni `onclick=""` (CSP).
3. **Verificación**
   - `npm run verificar` termina sin errores.
   - Abre las páginas afectadas con `npm run dev` en computador (1440 px), tableta (900 px) y celular (390 px), con las animaciones activas, y revisa la consola del navegador (F12) sin errores rojos.
   - Recorre la lista de regresión (CLAUDE.md, sección 3.1).
4. **Entrega**
   - Indica la ruta exacta de cada archivo, si es nuevo o modificado y qué bloque cambió, y entrega el código completo (CLAUDE.md, sección 4). Comprueba que el archivo en el PC quedó con la versión nueva.
