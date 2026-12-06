// Configuración de Vite para el sitio de la Iglesia Roca de Salvación.
// - Sitio de varias páginas: toma automáticamente todos los .html de la raíz y de /admin.
//   Desde el 6/12/2026 cada ministerio usa la página única ministerio.html?m=clave (ya no hay carpeta /ministerios).
// - Parciales: <!-- incluir:nombre --> se reemplaza por src/parciales/nombre.html
//   (encabezado, pie y barra móvil se escriben una sola vez).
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
  plugins: [parciales(), redirigirPanel()],
  build: {
    rollupOptions: { input: buscarPaginas() },
    assetsInlineLimit: 0, // nada en línea: compatible con la política de seguridad (CSP)
  },
  server: { port: 5173, open: true },
});
