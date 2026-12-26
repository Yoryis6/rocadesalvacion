# Ficha de posicionamiento: Iglesia Cristiana Roca de Salvación

Resumen de `CLAUDE.md` para la skill `seo`. Si algo no coincide, manda `CLAUDE.md`; corrige esta ficha.

- **Etapa:** sin lanzar; versión de prueba en `rocadesalvacion.vercel.app`, fuera de Google a propósito
- **Dirección oficial:** pendiente (variable `SITIO_URL`)
- **Público:** congregación, visitantes nuevos de Barranquilla y familias que buscan iglesia, casi todos desde el celular
- **Acción principal:** «Visítanos este domingo»; secundarias, ver la transmisión y pedir oración
- **Zona e idioma:** barrio Carrizal, Barranquilla; español. `hreflang` no aplica
- **Páginas privadas (nunca en buscadores):** `/admin`
- **Compilar y revisar:** `npm run build` y `npm run preview`; nunca medir con `npm run dev`. `robots.txt` y `sitemap.xml` los crea `vite.config.js`
- **Datos disponibles:** ninguno de visitas (sin publicar).

## Límites propios de este proyecto
- No quitar `SITIO_PRIVADO=si` ni su `noindex`: se borra solo al lanzar, con permiso del usuario.
- Los pastores aprueban todo texto institucional.
- Peticiones de oración, testimonios y cumpleaños son datos de personas: no se usan para posicionar.
- Ya existe `public/llms.txt`: actualizarlo, no crear otro.

## Por dónde empezar
- `/seo tecnico` sobre la versión compilada.
- Al lanzar: `/seo perfil-google` y `/seo datos-iguales` con la dirección que está en `CLAUDE.md`.
