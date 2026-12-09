// Configuración de Vite para el sitio de la Iglesia Roca de Salvación.
// - Sitio de varias páginas: toma automáticamente todos los .html de la raíz y de /admin.
//   Desde el 6/12/2026 cada ministerio usa la página única ministerio.html?m=clave (ya no hay carpeta /ministerios).
// - Parciales: <!-- incluir:nombre --> se reemplaza por src/parciales/nombre.html
//   (encabezado, pie y barra móvil se escriben una sola vez).
// - Buscadores (6/12/2026): al compilar agrega a cada página la dirección canónica, la imagen para compartir
//   con dirección completa y los datos de Google, y crea robots.txt y sitemap.xml (ver buscadores() abajo).
import { defineConfig } from 'vite';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = dirname(fileURLToPath(import.meta.url));
const carpetaParciales = resolve(raiz, 'src/parciales');

// Busca las páginas .html en la raíz y en las subcarpetas indicadas
function buscarPaginas() {
  const entradas = {};
  const carpetas = ['.', 'admin'];
  for (const carpeta of carpetas) {
    for (const archivo of readdirSync(resolve(raiz, carpeta))) {
      if (!archivo.endsWith('.html')) continue;
      const nombre = carpeta === '.' ? archivo.replace('.html', '') : `${carpeta}/${archivo.replace('.html', '')}`;
      entradas[nombre] = resolve(raiz, carpeta, archivo);
    }
  }
  return entradas;
}

// Inserta los parciales en cada página
function parciales() {
  return {
    name: 'parciales-iglesia',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(/<!--\s*incluir:([a-z0-9-]+)\s*-->/g, (_, nombre) =>
          readFileSync(resolve(carpetaParciales, `${nombre}.html`), 'utf-8')
        );
      },
    },
    // Recarga el navegador cuando se edita un parcial
    handleHotUpdate({ file, server }) {
      if (file.startsWith(carpetaParciales)) {
        server.ws.send({ type: 'full-reload' });
        return [];
      }
    },
  };
}

// ---------- Buscadores y redes sociales (Fase 5, 6/12/2026) ----------
// La dirección del sitio se escribe en UN solo lugar. PENDIENTE: cuando haya dominio, ponerlo en Vercel como
// variable SITIO_URL (ejemplo: https://rocadesalvacion.org). Mientras tanto, en Vercel se usa sola la dirección
// de producción que Vercel asigna (VERCEL_PROJECT_PRODUCTION_URL). En el PC no hay dirección: no se agregan
// direcciones canónicas ni sitemap, para no anunciar en Google una dirección que no es de la iglesia.
// Se valida como dirección web y se deja solo su origen (https://dominio): así nunca puede colar comillas
// ni otro texto dentro de las etiquetas que se escriben en las páginas (revisión de seguridad, 9/12/2026).
function origenDelSitio(texto) {
  if (!texto) return '';
  try {
    const direccionWeb = new URL(texto);
    if (direccionWeb.protocol !== 'https:' && direccionWeb.protocol !== 'http:') throw new Error('protocolo');
    return direccionWeb.origin;
  } catch {
    console.warn('SITIO_URL no es una dirección web válida; se compila sin dirección del sitio.');
    return '';
  }
}
const SITIO = origenDelSitio(process.env.SITIO_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : ''));

// Sitio en revisión (9/12/2026): con SITIO_PRIVADO=si (variable en Vercel) Google no lo indexa mientras
// los pastores lo revisan con datos de ejemplo. Al lanzarlo, borrar la variable en Vercel y volver a publicar.
const PRIVADO = process.env.SITIO_PRIVADO === 'si';

// Páginas que no van en el sitemap ni llevan dirección canónica fija
const SIN_SITEMAP = new Set(['404', 'admin/index', 'ministerio']);

// Dirección limpia de cada página (Vercel usa cleanUrls: /agenda en vez de /agenda.html)
const direccion = (nombre) => (nombre === 'index' ? '/' : `/${nombre}`);

function buscadores() {
  return {
    name: 'buscadores-iglesia',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const nombre = ctx.path.replace(/^\//, '').replace(/\.html$/, '').replace(/\/$/, '/index') || 'index';
        if (nombre.startsWith('admin')) return html;
        const etiquetas = [
          '<meta property="og:site_name" content="Iglesia Cristiana Roca de Salvación">',
          '<meta name="twitter:card" content="summary_large_image">',
          '<meta property="og:image:width" content="1200">',
          '<meta property="og:image:height" content="630">',
          '<meta property="og:image:alt" content="Iglesia Cristiana Roca de Salvación, Barranquilla">',
        ];
        if (PRIVADO && !html.includes('name="robots"')) etiquetas.push('<meta name="robots" content="noindex, nofollow">');
        if (SITIO) {
          // WhatsApp y Facebook solo muestran la imagen si su dirección es completa
          html = html.replace('content="/img/compartir.jpg"', `content="${SITIO}/img/compartir.jpg"`);
          if (!SIN_SITEMAP.has(nombre)) {
            etiquetas.unshift(`<link rel="canonical" href="${SITIO}${direccion(nombre)}">`, `<meta property="og:url" content="${SITIO}${direccion(nombre)}">`);
          }
          // Datos para Google del inicio: se completan con la dirección del sitio, el logo y la imagen
          html = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (todo, abre, json, cierra) => {
            try {
              // Objeto nuevo en vez de Object.assign sobre lo leído (regla insecure-object-assign del análisis
              // de seguridad: el 6/12/2026 hizo fallar el mantenimiento automático)
              const completos = { ...JSON.parse(json), url: `${SITIO}/`, logo: `${SITIO}/img/logo-512.png`, image: `${SITIO}/img/compartir.jpg` };
              return `${abre}\n  ${JSON.stringify(completos)}\n  ${cierra}`;
            } catch { return todo; }
          });
        }
        // Las fuentes de títulos, texto y versículos se piden de primeras: así la letra no cambia (ni mueve la página) al cargar
        for (const archivo of Object.keys(ctx.bundle ?? {})) {
          if (/^assets\/(sora-latin-wght-normal|inter-latin-wght-normal|playfair-display-latin-500-italic)-.*\.woff2$/.test(archivo)) {
            etiquetas.push(`<link rel="preload" href="/${archivo}" as="font" type="font/woff2" crossorigin>`);
          }
        }
        return html.replace('</head>', `  ${etiquetas.join('\n  ')}\n</head>`);
      },
    },
    // robots.txt y sitemap.xml se crean al compilar
    generateBundle() {
      const robots = PRIVADO
        ? ['# Creado al compilar (vite.config.js, buscadores). Sitio en revisión: SITIO_PRIVADO=si', 'User-agent: *', 'Disallow: /']
        : ['# Creado al compilar (vite.config.js, buscadores)', 'User-agent: *', 'Allow: /', 'Disallow: /admin/'];
      if (SITIO && !PRIVADO) robots.push('', `Sitemap: ${SITIO}/sitemap.xml`);
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `${robots.join('\n')}\n` });
      // security.txt (RFC 9116): a quién avisar de un problema de seguridad. Se crea al compilar para que la
      // dirección sea la real y la fecha de vencimiento (máximo un año) se renueve sola en cada publicación.
      if (SITIO) {
        const vence = new Date(Date.now() + 330 * 24 * 60 * 60 * 1000).toISOString();
        const seguridad = [`Contact: ${SITIO}/contacto`, `Expires: ${vence}`, 'Preferred-Languages: es, en', `Canonical: ${SITIO}/.well-known/security.txt`];
        this.emitFile({ type: 'asset', fileName: '.well-known/security.txt', source: `${seguridad.join('\n')}\n` });
      }
      if (!SITIO || PRIVADO) return;
      const hoy = new Date().toISOString().slice(0, 10);
      const paginas = Object.keys(buscarPaginas()).filter((n) => !SIN_SITEMAP.has(n) && !n.startsWith('admin'))
        .sort((a, b) => (a === 'index' ? -1 : b === 'index' ? 1 : a.localeCompare(b)));
      // Cada ministerio tiene su dirección (respaldo de ejemplo; los nuevos del panel los encuentra Google por los enlaces)
      let ministerios = [];
      try {
        ministerios = JSON.parse(readFileSync(resolve(raiz, 'public/data/ministerios.json'), 'utf-8')).ministerios.map((m) => m.clave);
      } catch { ministerios = []; }
      const direcciones = [
        ...paginas.map((n) => ({ loc: `${SITIO}${direccion(n)}`, prioridad: n === 'index' ? '1.0' : '0.7' })),
        ...ministerios.map((c) => ({ loc: `${SITIO}/ministerio?m=${encodeURIComponent(c)}`, prioridad: '0.6' })),
      ];
      const xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...direcciones.map((d) => `  <url><loc>${d.loc.replace(/&/g, '&amp;')}</loc><lastmod>${hoy}</lastmod><priority>${d.prioridad}</priority></url>`),
        '</urlset>', ''].join('\n');
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: xml });
    },
  };
}

// En desarrollo, «/admin» (sin barra final) mostraba el inicio: se redirige a «/admin/».
// En Vercel lo resuelve cleanUrls.
function redirigirPanel() {
  const redirigir = (req, res, siguiente) => {
    if (req.url === '/admin' || req.url === '/admin.html') { res.statusCode = 301; res.setHeader('Location', '/admin/'); res.end(); return; }
    siguiente();
  };
  return {
    name: 'redirigir-panel',
    configureServer(servidor) { servidor.middlewares.use(redirigir); },
    configurePreviewServer(servidor) { servidor.middlewares.use(redirigir); },
  };
}

export default defineConfig({
  // Sitio de varias páginas: una dirección que no existe responde 404 (sin esto, Vite devolvía el inicio
  // y Lighthouse leía esa página como si fuera /llms.txt o /.well-known/ard.json)
  appType: 'mpa',
  plugins: [parciales(), buscadores(), redirigirPanel()],
  build: {
    rollupOptions: { input: buscarPaginas() },
    assetsInlineLimit: 0, // nada en línea: compatible con la política de seguridad (CSP)
  },
  server: { port: 5173, open: true },
});
