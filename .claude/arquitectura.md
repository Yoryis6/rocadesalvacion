# Arquitectura del sistema — Iglesia Cristiana Roca de Salvación

Resumen corto para orientarse. La fuente completa y obligatoria es `CLAUDE.md` (y su copia `AGENTS.md`, si existe); si algo de aquí no coincide, manda `CLAUDE.md`.

## Qué es
Sitio web oficial de la Iglesia Cristiana Roca de Salvación (Barranquilla). Informa horarios, prédicas y eventos, acoge a visitantes nuevos, recibe peticiones de oración y muestra ministerios, testimonios y cumpleaños. La mayoría entra desde el celular.

## Cómo está hecho
- Stack: HTML + CSS + JavaScript puro con **Vite 8** (servidor y compilador). Sitio de varias páginas. Librerías instaladas por npm: GSAP 3 + ScrollTrigger, Lenis y fuentes con @fontsource. Sin React, Tailwind ni CDN (ver CSP). Node.js 22.22 o superior.
- Páginas: 12 páginas públicas (`*.html`; cada ministerio usa `ministerio.html?m=clave`); el panel administrativo `admin/index.html` (`/admin`) es privado (fuera de buscadores: `robots.txt` lo excluye y lleva `<meta name="robots" content="noindex, nofollow">`).
- Código propio: `src/js/` · Estilos: `src/css/` · Parciales: `src/parciales/` · Datos públicos de respaldo: `public/data/` · Imágenes: `public/img/`.
- Archivos que no se editan a mano: los que lista `.claude/hooks/proteger.py` — `CUENTAS*.md` y `.env` (ni se leen), `dist/`, `logos/`, los `.docx` y las migraciones ya aplicadas de `supabase/migraciones/`.

## Publicación
`npm run build` arma `dist/`; `npm run verificar` compila y valida el HTML. **Vercel** publica (`vercel.json`); cada envío a `main` dispara `.github/workflows/mantenimiento.yml` (revisiones de HTML, seguridad del código, claves filtradas, librerías y, los lunes, el sitio en vivo y la base de datos). Para volver a una versión anterior se usa la restauración instantánea de Vercel (ver la habilidad `publicar`).

## Datos (Supabase)
- Cuenta de la iglesia: `https://xefwfgbrnambwvjowtcu.supabase.co`. En el navegador solo la clave pública (lee `.env`: `VITE_SUPABASE_URL` y `VITE_SUPABASE_CLAVE_PUBLICA`); la `service_role` nunca.
- Tablas principales (esquema `public`): `administradores`, `servicios`, `eventos`, `predicas`, `testimonios`, `cumpleanos`, `fotos`, `peticiones_oracion`, `mensajes_contacto`, `textos`. Fotos en el bucket `imagenes`.
- Roles del panel (columna `rol` de `administradores`): `administrador` (todo), `editor` (contenido del sitio) y `oracion` (solo peticiones de oración). El público no tiene cuenta: solo lee lo publicado y envía oración, contacto y testimonios (quedan sin aprobar).
- Seguridad: RLS en todas las tablas; los permisos los hace cumplir la base de datos, no la página. Pruebas en `supabase/tests/permisos.sql` y guía completa en `docs/pruebas-seguridad.md`.
- Migraciones en `supabase/migraciones/` (en orden, 001 a 008; cómo aplicarlas en `supabase/LEEME.md`). Una nueva por cada cambio; las aplicadas no se tocan.
