# Sitio web · Iglesia Cristiana Roca de Salvación

Sitio oficial de la iglesia en el barrio Carrizal, Barranquilla. HTML, CSS y JavaScript con Vite.

## Comandos (PowerShell, dentro de la carpeta del proyecto)

```powershell
cd H:\PROYECTOS\rocadesalvacion
npm install          # solo la primera vez
npm run dev          # abre el sitio en http://localhost:5173 y recarga solo al guardar
npm run build        # genera la versión final en la carpeta dist
npm run preview      # muestra la versión final en http://localhost:4173
npm run verificar    # compila y revisa el HTML: debe terminar sin errores antes de publicar
```

Requiere Node.js 22.22 o superior (`node -v` para revisar).

## Estructura

```text
index.html, nosotros.html, ...   Páginas (cada .html nuevo en la raíz se publica solo)
ministerio.html                  Página única de cada ministerio (?m=clave, datos del panel)
src/parciales/                   Encabezado, pie y barra móvil (se escriben una sola vez)
src/css/variables.css            Colores, fuentes y espacios: cambiar aquí cambia todo el sitio
src/css/base.css                 Reinicio y utilidades
src/css/componentes.css          Botones, tarjetas, menú, formularios, pie
src/css/secciones.css            Portada y secciones de las páginas
src/js/main.js                   Punto de entrada
src/js/datos.js                  Pinta eventos, prédicas, testimonios, cumpleaños y horarios
src/js/contador.js               Contador al próximo servicio y aviso "En vivo"
src/js/desplazamiento.js         Desplazamiento suave y animaciones (Lenis + GSAP)
public/data/*.json               Contenido que cambia cada semana (DE EJEMPLO por ahora)
public/img/                      Logo, íconos e imágenes
logos/                           Archivos originales del logo (no se publican)
```

## Cómo se usa

- **Parciales:** en una página, `<!-- incluir:encabezado -->` inserta `src/parciales/encabezado.html`.
- **Contenido dinámico:** un contenedor con `data-lista="eventos"` (o `predicas`, `testimonios`, `cumpleanos`, `horarios`) se llena con el archivo JSON correspondiente. `data-limite="3"` limita la cantidad.
- **Animaciones:** `data-aparecer` hace que un elemento aparezca al desplazar; `data-aparecer-grupo` anima los hijos uno tras otro.
- **Pendientes:** buscar `REEMPLAZAR` y `PENDIENTE` en el código para ver lo que falta.

## Seguridad

La política de contenido (CSP) solo permite archivos del mismo sitio: por eso las fuentes y librerías se instalan con npm y no se cargan de otros servidores, y no se usan estilos ni scripts dentro del HTML. Todo el contenido dinámico se escribe con `textContent`.

## Próximas etapas

1. Datos reales: dirección, horarios, fotos, textos de misión y visión autorizados.
2. Calendario mensual (Agenda) y galería por ministerio.
3. Panel administrativo con Supabase y formularios conectados.
4. Publicación en Vercel con dominio propio.
