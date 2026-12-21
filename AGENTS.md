# AGENTS.md — Sitio web Iglesia Cristiana Roca de Salvación

Reglas de arquitectura, estilo de trabajo y roles para este proyecto. **Léelo completo antes de ejecutar cualquier tarea o escribir código.** Las secciones 3 y 3.1 son obligatorias: existen porque hubo cambios que arreglaban una cosa y rompían otra.

---

## 1. REGLA DE INICIO

El proyecto ya está configurado (sección 2). No vuelvas a preguntar lo que ya está aquí. Los datos marcados **«pendiente»** no bloquean el trabajo: pregúntalos solo cuando la tarea los necesite y, mientras tanto, deja el texto de ejemplo entre corchetes y un comentario `REEMPLAZAR` o `PENDIENTE`.

---

## 2. CONTEXTO DEL PROYECTO

- **Nombre:** Sitio web oficial de la **Iglesia Cristiana Roca de Salvación**.
- **Ubicación:** Cra 3C # 49C - 23, barrio Carrizal, Barranquilla, Atlántico (dato del usuario, 6/12/2026).
- **Pastores:** Pastor **José Sarmiento** y Pastora **Sandra Martínez**. Aprueban la propuesta y todo texto institucional.
- **Propósito:** informar horarios de servicios, prédicas, escuela dominical y eventos; acoger a visitantes nuevos; recibir peticiones de oración; mostrar ministerios, testimonios de milagros, cumpleaños y servicio social.
- **Público:** congregación actual, visitantes nuevos de Barranquilla y familias que buscan iglesia. La mayoría entra desde el celular.
- **Acción principal:** visitar la iglesia («Visítanos este domingo»). Secundarias: ver la transmisión en vivo y pedir oración.
- **Transmisión en vivo:** solo Facebook (`https://www.facebook.com/share/1E6vE7GaKm/`). No hay canal de YouTube.
- **Ministerios:** Jóvenes, Damas, Caballeros, Niños y escuela dominical, Servicio social. Se pueden agregar más.
- **Documentos del proyecto (no modificar sin pedido del usuario):**
  - `Propuesta sitio web Iglesia Roca de Salvación.docx`: propuesta para los pastores, 12 secciones, plan de 9 semanas.
  - `logos/`: archivos originales del logo. No se publican; las versiones optimizadas están en `public/img/`.
  - Plan completo de las 7 fases (mapa, textos, sistema visual, técnica, móvil, buscadores, lanzamiento) en el documento «Plan del sitio web de la iglesia cristiana» de Claude.

### 2.1 Stack (decidido, no cambiar sin decisión explícita del usuario)

- **HTML + CSS + JavaScript puro** con **Vite 8** como servidor de desarrollo y compilador. Sitio de varias páginas.
- **No usar** React, Next.js, Tailwind, jQuery ni ningún marco de trabajo.
- Librerías: **GSAP 3** + ScrollTrigger (animaciones), **Lenis** (desplazamiento suave), fuentes con **@fontsource** (Sora, Inter, Playfair Display). Todo instalado con npm, nada desde servidores externos (ver CSP).
- Datos que cambian cada semana: archivos JSON en `public/data/`. Etapa siguiente: **panel administrativo con Supabase** (aprobado en la propuesta, sección 10) que reemplaza esos JSON sin tocar el diseño.
- Publicación prevista: **Vercel** (`vercel.json`), carpeta compilada `dist/`. Dominio: **pendiente** (ejemplo: rocadesalvacion.org).
- Node.js **22.22 o superior**.

### 2.2 Identidad visual

- **Logo:** emblema redondo negro y plata con «RS» (`public/img/logo-96.webp`, `logo-192.webp`, `logo-512.*`).
- **Paleta** (variables en `src/css/variables.css`; usar siempre las variables, nunca códigos sueltos):
  - Azul noche `#0b1020` (fondo) · Azul tinta `#141b33` (tarjetas)
  - Dorado `#f2b33d` (botón principal) · Dorado hover `#ffc95c`
  - Coral `#ff5a4e` (solo «En vivo») · Celeste `#5ac8fa` · Plata `#c9ced6` (del logo)
  - Blanco hueso `#f5f3ee` (texto) · Gris niebla `#9aa3b8` (texto suave)
  - Arena `#f7f5f0` y Tinta oscura `#1a1f2e` (secciones claras)
- **Tipografías:** Sora (títulos), Inter (texto), Playfair Display cursiva (versículos y citas).
- **Ambiente:** moderno y juvenil, oscuro, cálido y reverente. Referencia de estructura: casaroca.org (sin copiarlo).

### 2.3 Estructura del código

```text
*.html                        Páginas (11). Cada .html nuevo en la raíz se compila solo (vite.config.js). Cada ministerio usa ministerio.html?m=clave
src/parciales/                Encabezado, pie y barra móvil. Se insertan con <!-- incluir:nombre -->
src/css/variables.css         Colores, fuentes, espacios
src/css/base.css              Reinicio y utilidades
src/css/componentes.css       Piezas compartidas: botones, tarjetas, menú, formularios, pie, barra móvil
src/css/secciones.css         Secciones de páginas (portada, eventos, prédicas, etc.)
src/js/main.js                Punto de entrada (importa fuentes, CSS y módulos)
src/js/datos.js               Pinta las listas data-lista="horarios|eventos|predicas|testimonios|cumpleanos|fotos|ministerios|menu-ministerios|opciones-ministerios"
src/js/contador.js            Próximo servicio y aviso «En vivo» (lee servicios.json)
src/js/desplazamiento.js      Lenis + animaciones GSAP (data-aparecer, data-aparecer-grupo, data-numero)
src/js/testimonios.js         Carrusel de testimonios (rota cada 6 s, puntos, flechas, deslizar) y reacciones sin cuenta
src/js/galeria.js             Visor de fotos de la galería de cada ministerio (X, Esc, flechas, deslizar)
src/js/rotacion.js            Tiempo de rotación de todas las tarjetas (5 s)
src/js/carrusel.js            Carrusel de eventos del inicio y de Agenda: 2 tarjetas a la vez (1 en celular) que rotan con giro 3D
src/js/circulo.js             Cilindro de la página Ministerios: tarjetas curvas (franjas en 3D) que giran
src/js/calendario.js          Calendario mensual de Agenda: servicios de cada semana, eventos y prédicas por día
src/js/ministerio.js          Página única de cada ministerio (ministerio.html?m=clave): datos del panel y su galería
src/js/ajuste-secciones.js    Ajuste automático a secciones al desplazar (todas las páginas, solo computador)
src/js/menu.js                Menú fijo, menú móvil y página activa
src/js/formularios.js         Formularios públicos (oración, contacto y testimonio): validan y guardan en Supabase
src/js/supabase.js            Conexión con Supabase (lee .env: VITE_SUPABASE_URL y VITE_SUPABASE_CLAVE_PUBLICA)
src/js/fuente-datos.js        Fuente única de datos: Supabase y, si falla o no hay .env, public/data/*.json
src/js/cambios.js             Cambios al instante: el panel avisa (Supabase en tiempo real) y las páginas abiertas recargan solo esa parte
src/js/textos.js              Aplica los textos, enlaces y fotos fijas cambiados en el panel (data-texto, data-enlace, data-imagen)
public/data/*.json            Respaldo con datos de ejemplo
public/llms.txt               Guía del sitio para asistentes de inteligencia artificial (robots.txt y sitemap.xml los crea vite.config.js al compilar)
src/css/fuente-versiculos.css Letra Playfair Display cursiva de los versículos, sin mover la página al cargar
admin/index.html              Panel administrativo (/admin, no aparece en buscadores)
src/js/panel/panel.js         Lógica del panel: sesión, «¿Qué deseas actualizar?», formulario y lista
src/js/panel/tipos.js         Qué se puede actualizar y los campos de cada formulario
src/js/panel/imagenes.js      Reduce las fotos (1600 px, WebP) y las sube a la carpeta «imagenes»
src/js/panel/textos-panel.js  Pantalla «Textos y fotos de las páginas»: lee las páginas, arma el formulario y guarda en la tabla «textos»
src/js/panel/avisos.js        Avisos de lo pendiente: letrero arriba, números en el selector y en la pestaña (cada minuto)
src/js/panel/cuenta.js        Ojo para ver la contraseña, «Olvidé mi contraseña» y crear contraseña desde un enlace
src/css/panel.css             Estilos propios del panel
supabase/migraciones/*.sql    Base de datos: tablas, seguridad por filas y permisos (aplicar en orden)
supabase/LEEME.md             Cómo aplicar las migraciones y crear administradores
supabase/tests/permisos.sql   Pruebas automáticas de permisos (RLS): lo que puede y no puede el visitante y cada rol del panel
docs/pruebas-seguridad.md     Guía de pruebas de seguridad: base de datos, navegador, secretos y cabeceras
.claude/hooks/proteger.py     Bloquea leer o editar archivos delicados: CUENTAS*.md y .env (ni leer), dist/, logos/, los .docx y las migraciones ya aplicadas
.claude/skills/               Habilidades para Claude Code: publicar, reorganizar y revision-codigo
.claude/arquitectura.md       Resumen de la arquitectura (la fuente completa es este CLAUDE.md)
```

**Generador:** las páginas internas se crearon una vez con un generador. **Ya no se usa**: cada página se edita directamente.

### 2.4 Seguridad (obligatorio)

- **CSP** en `vercel.json` (y su copia `_headers` para Netlify/Cloudflare; mantener las dos iguales): solo archivos del mismo sitio.
  - Prohibido: `style="..."`, `<script>` con código dentro del HTML, `onclick=""`, fuentes o librerías de CDN.
  - Para un servicio externo nuevo (Supabase, mapa de Google, video de Facebook): agregarlo a la CSP en **los dos** archivos y avisar al usuario.
- Contenido dinámico: **siempre `textContent`**, nunca `innerHTML` con datos.
- **Todo texto, enlace o foto fija nueva** que se agregue a una página lleva su clave para que se pueda cambiar desde el panel:
  - `data-texto="pagina.seccion.campo"` (textos), `data-enlace="general.facebook"` (direcciones), `data-imagen="nosotros.pastores.pastor-foto"` (en el recuadro `.provisional`). Los datos de cada ministerio no van aquí: tienen su propia opción «Ministerios» en el panel.
  - Claves en minúsculas, sin tildes, separadas por puntos; las repetidas en varias páginas (dirección, Facebook, ministerios) usan la misma clave.
  - El panel las encuentra solo (no hay lista aparte). Si el texto mezcla partes (como el título del cierre), cada parte va en su propio `<span>`.
  - No llevan clave: menú, migas, etiquetas de formularios, casillas de autorización ni textos que pinta el JavaScript.
- Ley 1581 de 2012:
  - Peticiones de oración privadas por defecto.
  - Casilla de autorización obligatoria en todo formulario.
  - Cumpleaños sin año de nacimiento.
  - Fotos de menores solo con autorización escrita.
- Supabase (cuando se haga el panel): RLS en toda tabla; solo la clave pública en el código; la `service_role` nunca.

---

## 3. REGLAS PARA NO ROMPER LO QUE YA FUNCIONA (OBLIGATORIAS)

1. **Leer antes de editar.** Abre el archivo actual del PC antes de cambiarlo. El usuario puede haberlo modificado.
2. **Cambiar solo lo pedido.** No «mejores» otras partes de paso, no renombres clases, no reordenes código que no se pidió.
3. **No tocar piezas compartidas para arreglar una sección.** Clases como `.tarjeta`, `.rejilla`, `.boton`, `.contenedor`, `.seccion`, `.etiqueta` y los atributos `data-aparecer`, `data-lista` se usan en muchas páginas. Para cambiar una sola sección, crea o usa una regla con la clase propia de esa sección (ejemplo: `.evento`, `.carrusel`). Antes de tocar una pieza compartida, busca dónde se usa:
   ```powershell
   Select-String -Path *.html,src\**\* -Pattern "tarjeta"
   ```
4. **No volver a poner lo que el usuario pidió quitar** (ver sección 3.2).
5. **Verificar después de cada cambio**, en este orden:
   1. `npm run verificar` debe terminar sin errores.
   2. Mira en el navegador la sección cambiada **y las otras secciones que usan las mismas clases**, en tres anchos: computador 1440 px, tableta 900 px, celular 390 px.
      Revisa **con las animaciones activas** y en varios momentos (al cargar, a 0,5 s y a 3 s), no solo con «reducir movimiento»: el 3/12/2026 las tarjetas de horarios se veían bien sin animaciones y desalineadas o invisibles con ellas. Prueba también el tamaño real de la pantalla del usuario: 1903 × 911, y el portátil más común: 1366 × 768.
   3. Recorre la lista de la sección 3.1.
   4. Si cambió JavaScript (también `vite.config.js`): análisis de seguridad con Semgrep sin hallazgos nuevos (el mismo que corre en GitHub; ver 3.2, 9/12/2026).
   5. **Comprueba que el archivo en el PC sea la versión nueva** (contenido o tamaño). El 3/12/2026 un cambio se reportó como hecho y en el PC había quedado la versión vieja.
6. **Registrar cada decisión del usuario** en la sección 3.2, con fecha, en una línea.
7. **Decirle al usuario qué archivos cambiaron** y cómo verlo (`Ctrl + F5` para recargar sin caché).

### 3.1 Lista de regresión (todo esto debe seguir funcionando)

- [ ] `npm run verificar` sin errores.
- [ ] Consola del navegador (F12) sin errores rojos en Inicio y en una página interna.
- [ ] Menú fijo: fondo de vidrio al bajar; la página actual subrayada en dorado.
- [ ] Menú móvil (≤ 1080 px): baja como persiana bajo el botón, a la derecha, semitransparente; cierra con la X, con `Esc`, al tocar un enlace y al tocar fuera. «Ministerios» se despliega al tocarlo (con «Ver todos los ministerios →»). **También después de bajar** la página, todas las opciones se ven (falla del 9/12/2026). En computador, «Ver todos» no aparece y «Ministerios» abre su página.
- [ ] Barra inferior del celular (≤ 760 px) con Inicio, En vivo, Oración, Ofrendar; no tapa el contenido final.
- [ ] Barra superior: «Próximo servicio · faltan …»; en celular el texto se corta con «…», no salta de línea.
- [ ] Portada alineada a la izquierda y tarjetas de horarios visibles completas en la primera pantalla del computador.
- [ ] Horarios del inicio: 4 columnas en computador, 2 en celular.
- [ ] Próximos eventos: ver decisiones del 3/12/2026 y del 5/12/2026 en 3.2 (3 tarjetas verticales 4:5 a la vista —2 en tableta, 1 en celular— que rotan con giro 3D, completas con sus controles en la pantalla de 1903 × 911 y de 1366 × 768; la imagen se abre en grande; sin desplazamiento lateral en celular). En Agenda, el mismo carrusel rota cada 8 s, con la descripción visible y el texto a la izquierda en computador.
- [ ] Prédicas: destacada a la izquierda y lista a la derecha; en celular, una debajo de otra.
- [ ] Calendario de Agenda: abre en el mes actual con hoy marcado; flechas y «Hoy» cambian de mes (3 atrás, 12 adelante); tocar un día muestra su detalle; en celular, lista de los días con actividades; el mes cabe completo en 1903 × 911 y 1366 × 768.
- [ ] Ministerios: en el inicio, tarjetas 4:5 del panel que rotan cada 5 s con el giro de Agenda; en la página Ministerios, el carrusel en círculo centrado, que gira solo y cabe con sus controles bajo el menú; toda la tarjeta lleva a `/ministerio.html?m=clave`; el submenú y el formulario de testimonio muestran los ministerios del panel; una clave que no existe muestra «No encontramos este ministerio».
- [ ] Cumpleaños del inicio: 3 bloques (mes pasado, este mes, próximo mes) con su mes escrito; cada uno rota solo y sus flechas y puntos se ven completos en 1903 × 911 y 1366 × 768.
- [ ] Testimonios, cumpleaños y tarjetas de ministerios se llenan (no quedan vacíos). La galería de cada ministerio muestra sus fotos o el aviso «Pronto compartiremos…»; el visor abre, pasa de foto y cierra con la X y con `Esc`.
- [ ] Testimonios del inicio: una tarjeta visible, rota sola cada 6 s, puntos y flechas funcionan; tocarla la abre en grande y al cerrarla sigue rotando; las reacciones suman y se quitan; sin desplazamiento lateral en celular.
- [ ] Formularios (oración, contacto, testimonio): no se envían sin la casilla de autorización; muestran el mensaje de estado. Un testimonio enviado no aparece en el sitio hasta aprobarlo en el panel y llegar su fecha de salida (fila de 2 días; «Publicar ahora» lo adelanta).
- [ ] Animaciones de entrada funcionan y nada queda invisible si se desactivan las animaciones del sistema.
- [ ] Computador, **en todas las páginas**: al bajar con la rueda y detenerse cerca del comienzo de una sección, se encuadra sola bajo el menú, sin restos de la sección anterior.
- [ ] Computador: cada sección ocupa la pantalla (en páginas internas, desde la segunda; la cabecera y la primera sección comparten la primera pantalla); celular: las secciones miden según su contenido.
- [ ] Entre secciones no hay cortes rectos ni líneas: los fondos se difuminan.
- [ ] Sin `.env` (o con la base de datos caída) el sitio sigue mostrando eventos, prédicas, horarios, testimonios y cumpleaños.
- [ ] Panel `/admin`: entrar, ver el selector, agregar, editar, ocultar y borrar; el rol `oracion` solo ve peticiones. El letrero de pendientes muestra los números correctos y baja al aprobar o marcar.
- [ ] Con el sitio abierto en otra pestaña, crear o editar un evento en el panel lo muestra en el sitio en 1 o 2 segundos, sin recargar (lo mismo con prédicas, horarios, testimonios, cumpleaños, fotos y textos).
- [ ] Panel «Textos y fotos de las páginas»: cambiar un texto lo muestra en el sitio al instante; «Restaurar original» lo devuelve; sin la tabla o sin conexión el sitio muestra los textos originales.
- [ ] Sin barras de desplazamiento horizontales en celular (la página no se mueve de lado), y **ninguna tarjeta ni formulario se sale de su recuadro** en 320, 360 y 390 px (también con la letra al 125 %).

### 3.2 Decisiones del usuario (no revertir)

- 2/12/2026: estilo moderno y juvenil, oscuro, con efectos; referencia casaroca.org sin copiarlo.
- 2/12/2026: sitio de varias páginas con inicio largo (combinación de ambas opciones).
- 2/12/2026: tecnología HTML y JavaScript.
- 3/12/2026: misión, visión, proyección, declaración de fe y reseña histórica solo con autorización de los pastores. Mientras tanto, textos de ejemplo entre corchetes.
- 3/12/2026: medios de ofrendas pendientes (tema delicado); la página Ofrendas dice «Próximamente».
- 3/12/2026: habrá panel administrativo para que una persona no programadora actualice eventos, prédicas, horarios, fotos, testimonios y cumpleaños con formularios, y se vea al instante. Videos solo por enlace de Facebook, no se suben archivos.
- 3/12/2026, **Próximos eventos**:
  - Sin barra de desplazamiento visible (la «banda amarilla»).
  - ~~Tarjetas centradas cuando caben; si no caben, una flecha a cada lado~~ → **reemplazado el 5/12/2026 (pedido del usuario):** en el inicio se ven **solo 2 tarjetas a la vez** (1 en celular; **3 desde el 6/12/2026**, ver abajo) que **rotan solas cada 6 s con giro 3D, como los testimonios** (la de la izquierda sale girando, la de la derecha pasa a su lugar y entra una nueva desde la derecha), con flechas y puntos abajo y deslizar en celular. Se detiene con el cursor encima o con el visor abierto. Si hay 2 o menos, quedan quietas sin controles. En computadores de pantalla baja (≤ 860 px de alto) las flechas van a los lados y no hay puntos, para que todo quepa bajo el menú. ~~En Agenda los eventos siguen en rejilla~~ → **6/12/2026 (pedido del usuario): en Agenda también rotan como en el inicio, pero cada 8 s** para verlas con más calma (`data-intervalo="8000"`). En computador, el texto va a la izquierda y el carrusel a la derecha, como los testimonios, para que las tarjetas quepan con su descripción. Los datos de ejemplo tienen 6 eventos (pedido del usuario, 6/12/2026).
  - Título y etiqueta de la sección **a la izquierda**, como las demás secciones (corrección del usuario, 3/12/2026: se había centrado y no debía).
- 3/12/2026, **tarjetas de eventos fijas**:
  - Todas del mismo ancho y la misma altura. **5/12/2026 (pedido del usuario): tarjetas verticales más grandes** con la imagen del evento en **4:5**, la misma que publican en Facebook o Instagram, completa y sin recortar (si no es 4:5, la misma imagen difuminada rellena los lados). Debajo: fecha, título, hora y lugar; en Agenda también la descripción (3 líneas). **Tocar la imagen la abre en grande** (visor de `galeria.js`). Ancho 320 px (en celular, hasta el 82 % de la pantalla); en computadores de pantalla baja se achican hasta 240 px para que la tarjeta entera quepa bajo el menú (1366 × 768).
  - Sin animación escalonada al aparecer (la lista no lleva `data-aparecer-grupo`).
  - Al pasar el cursor no suben ni agrandan la imagen; solo el borde se pone dorado.
- 3/12/2026: **portada del inicio alineada a la izquierda**, como los demás títulos del sitio (no centrarla; un intento de centrarla fue un malentendido). Las tarjetas de horarios suben para quedar completas en la primera pantalla: la portada mide 80 px menos que la pantalla y su contenido tiene 64 px arriba.
- 3/12/2026: **tarjetas de horarios del inicio fijas y alineadas**: sin animación escalonada (la lista no lleva `data-aparecer-grupo`). Con la animación quedaban a distinta altura y, en pantallas de 800 px de alto, invisibles hasta bajar.
- 3/12/2026, **secciones de pantalla completa en el inicio** (como Infinity Systems), solo en computador (≥ 1024 px de ancho y ≥ 640 px de alto):
  - Cada sección ocupa la pantalla bajo el menú, con su contenido centrado de arriba a abajo (`<main data-secciones-completas>` en `index.html`, reglas al final de `secciones.css`).
  - Las secciones de poco contenido (pasos, cumpleaños, ofrendas, cierre) se agrandan para no verse vacías.
  - **En celular y tableta no se aplica:** las secciones cortas quedarían casi vacías y obligarían a desplazar mucho más para ver lo mismo.
  - **5/12/2026 (pedido del usuario): en todas las páginas del sitio**, no solo el inicio (`data-secciones-completas` en el `<main>` de las 16 páginas). En las páginas internas, la **cabecera y la primera sección forman juntas la primera pantalla** (como la portada y los horarios del inicio); desde la segunda sección cada una ocupa la pantalla. Los bloques «en construcción» y el aviso de galería vacía se agrandan en pantalla completa para no verse vacíos.
  - **6/12/2026 (revisión de diseño pedida por el usuario):**
    - En las páginas internas, la primera sección llena lo que deja la cabecera y centra su contenido (`--alto-cabecera-pagina`, medida por `medirCabecera()` en `ajuste-secciones.js` desde el borde de arriba, incluida la barra de «Próximo servicio»). No es destino del ajuste automático: de la primera pantalla se pasa directo a la segunda sección.
    - Las secciones oscuras usan menos relleno arriba y abajo en pantalla completa para caber centradas bajo el menú; las claras conservan el suyo por el difuminado.
    - En computadores de pantalla baja (≤ 860 px de alto, como 1366 × 768) la cabecera interna, el relleno, el versículo y la imagen de la prédica destacada se reducen para que cada sección quepa.
    - Mientras no hay fotos, los avisos «Foto …» de los ministerios y «Última prédica» van arriba de la imagen: centrados chocaban con el nombre en celular y con el botón de reproducir.
- 3/12/2026 (todas las páginas desde el 5/12/2026), **ajuste automático a secciones** (`ajuste-secciones.js`): al detenerse, si el comienzo de una sección está a menos del 35 % de la pantalla en la dirección del movimiento, o a menos del 20 % en contra, la página se acomoda para encuadrarla bajo el menú. No actúa en celular, con «reducir movimiento», escribiendo en formularios, con el menú abierto ni al final de la página.
- 3/12/2026, **grupos de tarjetas** (`data-aparecer-grupo`): aparecen todas juntas con un difuminado, sin escalonar ni desplazarse, para que nunca se vean desalineadas (en «Encuentra tu lugar» se veían descuadradas durante la animación).
- 3/12/2026, **divisiones difuminadas entre secciones, en todas las páginas**: los fondos de `.seccion--tinta` y `.seccion--clara` (`base.css`), el pie y la cabecera de las páginas internas se desvanecen arriba y abajo hacia el fondo de la página, sin líneas ni cortes rectos. El alto del difuminado es la variable `--difuminado` (56 a 120 px). No volver a poner fondos de color sólido ni bordes entre secciones. Los brillos que se recortan con `overflow: hidden` (como el del versículo, `.versiculo::after`) también llevan difuminado arriba y abajo.
- 3/12/2026: **crédito en el pie de todas las páginas**: «Sitio hecho por Infinity Systems®» con enlace a https://www.infinitysystems.tech (nueva pestaña), a la derecha junto al botón de volver arriba (`src/parciales/pie.html`, estilos `.pie__credito` en `componentes.css`).
- 3/12/2026: **repositorio en GitHub**: https://github.com/Yoryis6/rocadesalvacion (rama `main`). El usuario lo creó y pidió enlazarlo el mismo día. La propuesta en Word (`*.docx`) no se sube (`.gitignore`). Aún **no se publica** en Vercel: eso espera a que el usuario apruebe el sitio.
- Flujo con GitHub: antes de cambiar algo en el PC, `git pull`; después de verificar, `git add .`, `git commit -m "qué cambió"` y `git push`. Cada envío a `main` dispara `.github/workflows/mantenimiento.yml`.
- 4/12/2026: el archivo `.github/workflows/mantenimiento.yml` está protegido en el PC (las herramientas remotas no pueden escribirlo). Los cambios a ese archivo se hacen en GitHub y el usuario los trae con `git pull`.
- 6/12/2026: la carpeta `.claude/` (protector, habilidades, arquitectura) también está protegida en el PC para las herramientas remotas. Sus cambios los aplica el usuario con los comandos de PowerShell que se le entreguen.
- 4/12/2026: la revisión «Claves filtradas en el historial» necesita el permiso `pull-requests: read` en su trabajo; sin él falla en las propuestas automáticas de actualización (Dependabot).
- 4/12/2026, **panel administrativo**:
  - Base de datos en la **cuenta de Supabase de la iglesia** (los datos quedan a nombre de la iglesia, responsable ante la Ley 1581): `https://xefwfgbrnambwvjowtcu.supabase.co`. El usuario entra a esa organización como Developer.
  - Registros públicos apagados: solo entran al panel las personas que el administrador crea.
  - Roles: `administrador` (todo), `editor` (contenido del sitio), `oracion` (solo peticiones de oración). Los permisos los hace cumplir la base de datos (RLS), no la página.
  - Videos solo por enlace de Facebook; fotos reducidas en el navegador antes de subir (máx. 5 MB en la carpeta).
  - Si la base de datos no responde en 4 s o no hay `.env`, el sitio muestra los datos de `public/data/*.json`.
  - La clave secreta y la contraseña de la base de datos nunca van en el código ni en el chat.
  - 4/12/2026: primer administrador del panel creado y funcionando. Los usuarios del panel se crean con «Add user» → «Create new user» y «Auto Confirm User», nunca con «Send invitation» (ver `supabase/LEEME.md`). El archivo `.env` lo crea el usuario en su PC (las herramientas remotas no pueden escribirlo).
- 5/12/2026: **`CUENTAS PROYECTOS.md`** (en la raíz del proyecto) es el archivo personal del usuario con cuentas y contraseñas. **Claude nunca lo abre, lo lee, lo copia ni lo menciona por contenido**, y no se sube a GitHub (`.gitignore`: `CUENTAS*.md`). Se subió por error el 4/12/2026 en `59a11ef`; se sacó del repositorio y el usuario cambia esas contraseñas.
- 4/12/2026, **cuenta del panel**: todos los campos de contraseña tienen un **ojo** para mostrarla u ocultarla (pedido del usuario; se agrega solo a cualquier `input[type=password]` con `agregarOjos()`). Pantallas de «¿Olvidaste tu contraseña?» y «Crea tu contraseña» para enlaces de invitación y recuperación. El mensaje de recuperación es el mismo exista o no el correo. Requiere configurar en Supabase «URL Configuration» y, para correos a personas fuera del equipo, un SMTP propio (ver `supabase/LEEME.md`).
- 4/12/2026, **solo el administrador tiene cuenta** (decisión del usuario, para no complicar el desarrollo): únicamente quien actualiza el sitio inicia sesión en `/admin`. Los miembros de la iglesia **no tienen cuenta**: ven el sitio y, como máximo, participan en lo interactivo con formularios sin registro (oración, contacto, testimonio y, si se crea, inscripción a un evento). No construir registro, perfiles ni inicio de sesión para miembros. Como solo el administrador recibe correos de recuperación y es miembro del equipo de Supabase, no hace falta un servicio de correo propio.
- 4/12/2026, **todo el contenido se actualiza desde el panel** (pedido del usuario: lo hará la persona que asignen los pastores o ellos mismos): además de eventos, prédicas, horarios, testimonios, cumpleaños y fotos, la opción «Textos y fotos de las páginas» cambia los 172 textos, enlaces y fotos fijas de las 16 páginas (tabla `textos`, migración 003). Si una clave no está guardada se ve el texto original del HTML.
- 5/12/2026, **«Comparte tu testimonio»** (desde el 6/12/2026 en el inicio, `#comparte`): cualquier persona lo envía sin cuenta; llega al panel marcado «PENDIENTE DE APROBAR» y solo se ve en el sitio cuando el administrador o el editor lo aprueban. Casilla de autorización obligatoria (Ley 1581). Migración 004.
- 5/12/2026, **galería por ministerio**: cada página de ministerio muestra las fotos que se suben en el panel («Fotos de ministerios», eligiendo el ministerio), de la más nueva a la más vieja. Al tocar una foto se abre un visor grande. Sin fotos, dice «Pronto compartiremos aquí las fotos de este ministerio».
- 5/12/2026, **testimonios en carrusel con vigencia y reacciones** (referencia casaroca.org, en el inicio):
  - Texto de la sección a la izquierda y **una tarjeta a la vez** a la derecha, que **rota sola cada 6 s girando en 3D** (la que sale gira hacia la izquierda y la nueva llega desde la derecha), con puntos, flechas y deslizar en celular. Se detiene con el cursor encima y no rota con «reducir movimiento».
  - Tarjetas **claras como las de casaroca.org** (fondo arena, sombra suave, etiquetas arriba, «Publicado hace N días», reacciones abajo). **Sin tarjeta ladeada detrás**: el usuario pidió quitarla (5/12/2026).
  - **Tocar una tarjeta la abre en grande** para leerla completa (las largas muestran «Toca para leer completo»); al tocarla otra vez, fuera, con la X o con `Esc` vuelve y el carrusel sigue rotando.
  - **Fila de espera con publicación automática** (decisión del usuario, 5/12/2026, idea del líder técnico): al aprobar, el testimonio no sale de inmediato; la base de datos le pone fecha de salida (`publicar_desde`) = la del último en la fila **+ 2 días** (si la fila está vacía, sale ya). El público solo ve los que llegaron a su fecha (RLS). Sin tareas programadas. En el panel: «En espera · sale el…», «Publicado · vigente hasta…», «Vencido» y botón **«Publicar ahora»**. Migración 006.
  - Cada testimonio se ve **8 días desde que sale publicado** (`publicar_desde`). Al vencer deja de aparecer; si quedan **menos de 3 vigentes**, se muestran los **3 más recientes** hasta que lleguen nuevos.
  - **Reacciones sin cuenta:** «Gloria a Dios», «Aleluya» y «Cristo Vive», con su número. Cada navegador recuerda las suyas y puede quitarlas. Migración 005 (función `reaccionar_testimonio`).
- 5/12/2026, **avisos en el panel** (pedido del usuario; sin costo): al entrar, un letrero «🔔 Pendiente: 2 testimonios por aprobar · 1 petición de oración sin atender · 3 mensajes sin leer» con botones que abren esa lista; el número junto a cada opción del selector y en la pestaña del navegador. Se actualiza al entrar, después de cada cambio y cada minuto. Cada rol solo ve sus avisos. El aviso por correo (Resend, gratis) queda para cuando haya dominio o correo definido.
- 5/12/2026, **cambios al instante en el sitio** (pedido del usuario): al guardar, editar, ocultar o borrar en el panel (eventos, prédicas, horarios, testimonios, cumpleaños, fotos y textos), las páginas abiertas del sitio se actualizan solas en 1 o 2 segundos, sin recargar. Aviso por difusión en tiempo real de Supabase (gratis); el aviso solo dice qué tabla cambió y cada página vuelve a pedir lo publicado (RLS). CSP con `wss://xefwfgbrnambwvjowtcu.supabase.co` en `vercel.json` y `_headers`. «Restaurar original» de un texto también se ve al instante (las fotos fijas quitadas se ven al recargar).
- 6/12/2026, **calendario mensual en Agenda** (pedido del usuario; reemplaza el aviso «en construcción»):
  - Cada día junta los **servicios de cada semana**, los **eventos** y las **prédicas** publicadas, con un color por tipo (servicio celeste, evento dorado, prédica gris niebla) y su leyenda. Lee la misma fuente que el resto del sitio, así que los cambios del panel aparecen al instante.
  - **Computador:** texto, leyenda y detalle del día a la izquierda; el mes a la derecha, de lunes a domingo, con hoy en dorado. Cada casilla muestra hasta 2 nombres y «+N más»; tocar un día muestra hora, lugar y descripción (las prédicas abren su video de Facebook). Flechas, botón «Hoy» y rango de 3 meses atrás a 12 adelante.
  - **Tableta:** una columna (mes y debajo el detalle). **Celular:** lista de los días del mes con actividades, desde hoy.
  - Los eventos pasados no aparecen (la base de datos solo entrega los próximos).
- 6/12/2026, **ministerios desde el panel** (pedido del usuario):
  - Nueva opción **«Ministerios»** en el panel: nombre, dirección corta (se arma sola con el nombre y no se cambia después), frase, reuniones, líder, lugar, foto 4:5, orden y «Mostrar en el sitio». Los **5 de siempre pasaron al panel** (migración 008, con lo que ya se hubiera cambiado en «Textos y fotos de las páginas»).
  - **Una sola página para todos**: `/ministerio.html?m=clave` (decisión del usuario). Se borraron las 5 páginas fijas de `ministerios/`; el submenú, las tarjetas y el formulario de testimonio usan la lista del panel. «Fotos de ministerios» ofrece los ministerios de la base de datos.
  - **Tarjetas como las de Agenda** (pedido del usuario): en Inicio («Encuentra tu lugar») y en Ministerios, tarjetas verticales 4:5 que **rotan cada 8 s con giro 3D**, texto a la izquierda en computador. Toda la tarjeta lleva a la página del ministerio. **9/12/2026 (pedido del usuario): en el inicio rotan cada 5 s** (8 s se sentía lento; `data-intervalo="5000"`). En la página Ministerios, el carrusel ocupa su propia pantalla (`.seccion--pantalla`) porque no cabe junto a la cabecera.
  - **6/12/2026 (pedido del usuario): en la página Ministerios, carrusel en círculo** (`circulo.js`): las tarjetas recorren una órbita en 3D vista un poco desde arriba, centrada en la sección; la del frente grande y nítida, las de los lados inclinadas y tenues, las de atrás pequeñas. Gira solo cada 4,5 s por el arco (no en línea recta), con flechas, puntos, teclado y deslizar; se detiene con el cursor encima. Tocar una tarjeta de los lados la trae al frente; la del frente abre el ministerio. Cada tarjeta lleva su propia perspectiva para que nunca se crucen. En el inicio, «Encuentra tu lugar» sigue con el carrusel de 2 tarjetas. Corrección del mismo día (pedido del usuario): el título de la página y el círculo se ven completos juntos al entrar, sin bajar: cabecera compacta (`.cabecera-pagina--compacta`) y tarjetas que se ajustan al alto que queda (`.seccion--circulo`); ya no es sección de pantalla propia. Tarjetas del círculo más anchas (pedido del usuario: se veían delgadas): foto en 4:3 y hasta 320 px de ancho. **Tarjetas curvas sobre un cilindro** (corrección del usuario, mismo día: no quería caras planas): todas las tarjetas, **también la del frente**, se ven curvas pegadas a la superficie de un cilindro que gira; entre todas completan el cilindro, visto un poco desde arriba (7°), con las de atrás como silueta oscura tenue. Técnica: cada tarjeta se dibuja como 9 franjas verticales (copias recortadas de la tarjeta) en un cilindro 3D compartido; las tarjetas originales del panel quedan en la lista oculta `circulo__fuente` y solo la franja central de la tarjeta del frente es enfocable y leída por lectores de pantalla.
- 6/12/2026, **cilindro de Ministerios: fotos más grandes** (pedido del usuario, con las fotos reales subidas en el panel): la foto mide 0,95 de alto por cada 1 de ancho (antes 4:3) y llena todo su recuadro (`object-fit: cover`, recortando más abajo que arriba para no cortar cabezas). La tarjeta crece hacia arriba: la sección del cilindro ya no tiene relleno arriba, así que queda a unos 45 px de la frase del título (antes 105 px). En computador sigue cabiendo con sus controles en 1903 × 911, 1600 × 800, 1366 × 768 y 1280 × 720. La proporción es la variable `--foto` de `.circulo`.
- 6/12/2026, **cilindro de Ministerios: cursor encima** (pedido del usuario): se ilumina en dorado el borde de **toda la tarjeta**, no solo la franja bajo el cursor (`circulo__franja--encima` en todas las franjas de esa tarjeta). Así tampoco se descuadra «Conocer →».
- 6/12/2026, **revisión de rendimiento y accesibilidad (Fase 4)** (aprobada por el usuario):
  - Medición con Lighthouse (celular) en las 11 páginas: rendimiento 98–100, accesibilidad, buenas prácticas y buscadores 100.
  - El inicio saltaba al cargar en celular (CLS 0,34): «Próximo servicio: …» pasaba de 1 a 2 líneas. Ahora tiene reservadas 2 líneas (CLS 0,03).
  - Texto oscuro (azul noche) sobre coral en «Ir a la transmisión» y en la barra superior «En vivo»: el blanco sobre coral no se leía (contraste 3,1).
  - Puntos de los carruseles más separados y con zona de toque de 24 px: se ven igual, pero se tocan con el dedo sin fallar.
  - Barra superior dentro de una región (`<aside aria-label="Próximo servicio">`). Título oculto «Nuestros ministerios» para lectores de pantalla en Ministerios. Días del calendario con `h3`.
  - El botón «Ofrendar» del menú ya no se tacha de subrayado ni cambia de color al estar en la página Ofrendas.
  - Revisión con axe en las 11 páginas (computador y celular): sin fallos. Queda solo el panel, que no tiene región principal en la pantalla de entrada (el validador no permite dos `<main>`).
- 9/12/2026, **una sola rotación para todas las tarjetas: 5 s** (pedido del usuario): eventos del inicio y de Agenda, ministerios, testimonios, cumpleaños y el cilindro de Ministerios. El tiempo está en **un solo lugar**, `src/js/rotacion.js` (`ROTACION = 5000`); ya no se usa `data-intervalo` en el HTML. Los tres bloques de cumpleaños siguen desfasados para no girar a la vez (0; 1,7 s; 3,4 s).
- 9/12/2026, **nada fuera de su recuadro en celular** (pedido del usuario, visto en un celular de 360 px): en «Comparte tu testimonio» y «¿Necesitas oración?» la tarjeta blanca del formulario se salía del recuadro oscuro, porque en una rejilla el ancho mínimo propio de los campos de texto la empujaba. Corregido con `minmax(0, 1fr)` y `min-width: 0` (`secciones.css`, y en `.formulario > *, .campo > *` de `componentes.css` para todos los formularios), y relleno más chico bajo 560 px. Revisado en 320, 360, 375, 390, 412 y 768 px, también con la letra del celular al 125 %.
- 9/12/2026, **menú del celular como persiana** (pedido del usuario, viéndolo en su celular): antes ocupaba toda la pantalla y, después de bajar, quedaba escondido hacia arriba (el vidrio del encabezado lo encerraba en 72 px). Ahora baja como persiana desde el encabezado, **semitransparente** (80 %, con difuminado), con las opciones **a la derecha** bajo el botón del menú, ancho hasta 320 px; se cierra al tocar fuera. **«Ministerios» se despliega al tocarlo** (flecha ▾) en vez de mostrar todo de entrada, y al final trae «Ver todos los ministerios →». En computador no cambia nada.
- 9/12/2026, **publicación de prueba en Vercel para los pastores** (aprobada por el usuario): dirección gratis `*.vercel.app` (plan Hobby). Mientras se revisa con datos de ejemplo, la variable `SITIO_PRIVADO=si` en Vercel hace que Google no lo indexe (`noindex` en todas las páginas, `robots.txt` con `Disallow: /`, sin sitemap). **Al lanzar:** borrar `SITIO_PRIVADO` en Vercel **y en las variables de GitHub**, poner el dominio en `SITIO_URL` (Vercel y GitHub) y volver a publicar. Publicado el 9/12/2026 en https://rocadesalvacion.vercel.app (datos reales de Supabase, cabeceras de seguridad correctas). Con `SITIO_PRIVADO=si` en GitHub, la revisión semanal de Lighthouse usa `lighthouserc-revision.json` (buscadores solo avisa). `security.txt` ahora se crea al compilar (contacto: página `/contacto`; vence a los 330 días y se renueva en cada publicación). Se quitó `upgrade-insecure-requests` de la CSP en modo informe (el navegador lo ignora y marcaba error en consola): **volver a ponerlo al pasar la CSP a obligatoria**. Dominio propio después: `.org` en Cloudflare (unos 11 dólares al año), pendiente de los pastores.
- 9/12/2026, **mantenimiento revisado** (pedido del usuario: validar todo el sitio, corregir y prevenir):
  - El análisis de seguridad (Semgrep) fallaba desde el 6/12/2026 por `Object.assign` sobre datos de `JSON.parse` en `vite.config.js`. Corregido con un objeto nuevo (`{ ...JSON.parse(json), … }`); `SITIO_URL` se valida con `new URL()` y se usa solo su origen.
  - **Regla para el futuro:** no usar `Object.assign` sobre datos leídos (JSON, formularios, base de datos); crear un objeto nuevo. Antes de entregar, Claude corre Semgrep con las reglas de `semgrep/semgrep-rules` (las de `semgrep.dev` no se descargan desde su entorno) y revisa que no haya hallazgos nuevos de `javascript.lang.security`.
  - El flujo `mantenimiento.yml` avisa (⚠️ en el resumen) si faltan los secretos de Supabase, y mantiene **una sola incidencia abierta** (etiqueta `auditoria`) que se cierra sola cuando todo pasa. Las 4 incidencias viejas se cerraron a mano.
- 6/12/2026, **todo en 100 en Lighthouse** (pedido del usuario: su profesor les enseñó a validar que todo quede en 100):
  - Resultado: las 10 páginas públicas en **100 en las 5 categorías** (rendimiento, accesibilidad, buenas prácticas, buscadores y navegación para agentes de IA), en computador y en celular. La 404 da 66 en buscadores **a propósito**: lleva `noindex` para que Google no guarde la página de error.
  - **Se mide con la versión compilada** (`npm run build` y `npm run preview`, http://localhost:4173), nunca con `npm run dev`: en desarrollo Vite no comprime nada y pone los estilos con JavaScript después de cargar, por eso ahí sale 51 en rendimiento y el contenido «salta» (CLS 1,08). Eso no pasa en el sitio publicado.
  - Sin saltos al cargar: las fuentes de títulos, texto y versículos se piden de primeras (`<link rel="preload">` que agrega `vite.config.js`); Playfair Display con `font-display: optional` (`src/css/fuente-versiculos.css`); la primera sección de las páginas internas usa el alto habitual de la cabecera (`--cabecera-estimada`: 479 px, 399 px en pantallas bajas; 345/281 px con cabecera compacta) mientras se mide; los horarios reservan su lugar mientras llegan; los controles del cilindro guardan su espacio.
  - Navegación para agentes de IA: `public/llms.txt` (guía del sitio con enlaces) y `appType: 'mpa'` en `vite.config.js` (una dirección que no existe responde 404, no el inicio). Las tarjetas de testimonios son `div` (llevan `role="button"`, que no se permite en `article`).
- 6/12/2026, **Fase 5: buscadores sin publicar** (aprobada por el usuario):
  - La dirección del sitio va en **un solo lugar**: variable `SITIO_URL` en Vercel (PENDIENTE: el dominio). Sin ella, en Vercel se usa la dirección de producción que da Vercel; en el PC no se agregan direcciones canónicas ni sitemap, para no anunciar en Google una dirección que no es de la iglesia.
  - Al compilar (`buscadores()` en `vite.config.js`): dirección canónica y `og:url` por página (direcciones limpias, `/agenda`), imagen para compartir con dirección completa (WhatsApp y Facebook no la muestran si no), tamaño y texto de la imagen, nombre del sitio, tarjeta grande para X, datos de Google (`Church`) con dirección, logo e imagen, `robots.txt` (sin `/admin/`) y `sitemap.xml` (páginas y cada ministerio). `public/robots.txt` se borró: ahora lo crea la compilación.
  - Página de cada ministerio: título, descripción (con su frase) y dirección canónica propias; un ministerio que no existe lleva `noindex`. La 404 lleva `noindex`.
  - Ofrendas: la descripción ya no promete ofrendar en línea (dice «Muy pronto»).
- 6/12/2026, **página Comunidad eliminada y fundida con el inicio** (pedido del usuario): testimonios y cumpleaños ya estaban en el inicio; lo único propio, «Comparte tu testimonio», pasó al inicio justo después de los testimonios (claves `inicio.comparte.*`, más compacto en pantalla completa para caber bajo el menú). Se quitó «Comunidad» del menú; «Testimonios» del pie lleva a `/index.html#testimonios`. No volver a crear la página.
- 6/12/2026, **Próximos eventos del inicio con 3 tarjetas a la vista** (pedido del usuario): siempre 3 visibles que rotan cada 6 s (2 en tableta hasta 1100 px, 1 en celular), con `data-por-vista-maximo="3"`. Los títulos largos se parten con guion en vez de salirse de la tarjeta.
- 6/12/2026, **cumpleaños con foto** (pedido del usuario; primero en Comunidad, hoy solo en el inicio): tres bloques en la misma sección (**mes pasado, este mes y próximo mes**, con el nombre del mes), cada uno con tarjetas verticales con la **foto de la persona** y debajo su nombre y día (nunca el año). Mismo giro 3D de los eventos, **1 tarjeta por bloque**, cada 8 s y con 2,6 s de diferencia entre bloques para que no giren a la vez; tarjetas más pequeñas (hasta 250 px). Sin foto se ve la inicial. La foto se sube en el panel («Cumpleaños», campo nuevo; migración 009) y solo con autorización (de menores, escrita por sus padres). El inicio tiene la misma sección (pedido del usuario, 6/12/2026).
- 6/12/2026, **marca de agua en las secciones claras** (pedido del usuario): el logo de la montaña («Logo New (1).png» de `logos/`, pasado a color tinta oscura en `public/img/marca-agua.webp`, 1600 px) va de fondo, centrado, grande (hasta el 96 % del ancho y 1500 px, ampliado por pedido del usuario el mismo día) y muy suave (7 % de opacidad), en todas las `.seccion--clara`, detrás del contenido y fuera de los difuminados (`base.css`).
- 5/12/2026: el botón Borrar del panel pide confirmación con **«¿Estás seguro?»** (pedido del usuario); se toca otra vez para borrar.
- 4/12/2026, **estadísticas de visitas**: se dejan para la publicación. Irán en el panel como sección «Visitas» **solo de consulta**, con Vercel Web Analytics leído por una función protegida en Vercel (la clave de Vercel nunca va en la página).
- 4/12/2026: en `console.error`, `console.log` y similares, el primer argumento siempre es un texto fijo; los datos van como argumentos aparte (regla de seguridad del análisis de código).

---

## 4. REGLAS DE TRABAJO CON EL USUARIO

- **Idioma:** todo en español, sin palabras ni frases en inglés. Las palabras propias de los lenguajes (`function`, `const`, `for`) se dejan como son.
- **Nombres en el código:** en español (clases CSS, variables, funciones, archivos), como el código existente.
- **Comandos listos para copiar** en PowerShell, empezando siempre por:
  ```powershell
  cd H:\PROYECTOS\rocadesalvacion
  ```
  Prefiere ejecutar tú los comandos y leer la salida, en lugar de pedirle capturas de pantalla al usuario.
- **El usuario está aprendiendo.** Al mostrar código, indica:
  - la ruta exacta del archivo;
  - si es nuevo o se modifica;
  - qué bloque se reemplaza.
- **Código completo:** prohibido abreviar con «resto del código aquí».
- **Comandos del proyecto:**
  ```powershell
  npm install        # solo la primera vez o cuando cambie package.json
  npm run dev        # sitio en http://localhost:5173
  npm run verificar  # compilar y revisar el HTML
  npm run preview    # versión final en http://localhost:4173
  ```

---

## 5. PENDIENTES

1. Datos de la iglesia:
   - dirección exacta: hecha (6/12/2026, Cra 3C # 49C - 23, Carrizal);
   - horarios reales (reemplazar `public/data/servicios.json`);
   - teléfono o WhatsApp;
   - logo en buena calidad si hay otra versión.
2. Textos institucionales autorizados: misión, visión, proyección, declaración de fe, historia.
3. Fotos autorizadas: alabanza, ministerios, pastores, fachada. Video de portada de 10 a 15 s sin sonido (opcional).
4. Reemplazar los **datos de ejemplo** de `public/data/` (eventos, prédicas, testimonios, cumpleaños).
5. Calendario mensual en Agenda: hecho (6/12/2026). Galería por ministerio: hecha (5/12/2026).
6. Panel administrativo: funcionando (4/12/2026) con migraciones 001 a 009 (pruebas de permisos: 40 OK el 5/12/2026; la 008 suma 7 pruebas de ministerios y la 009, 3 de la foto de cumpleaños). Ministerios desde el panel: hecho (6/12/2026). Falta: poner la clave pública en Vercel al publicar. «Comparte tu testimonio»: hecho (5/12/2026).
7. Medios de ofrendas (decisión de los pastores).
8. Repositorio en GitHub: hecho (3/12/2026). Publicar **solo cuando el usuario apruebe el sitio**: dominio (ponerlo en Vercel como `SITIO_URL`), publicación en Vercel, enviar `sitemap.xml` a Google Search Console, perfil de empresa en Google. El `sitemap.xml` ya se crea solo al compilar (6/12/2026).
9. Revisión del borrador de la política de datos (NIT, correo).
10. Aviso por correo de testimonios nuevos (función de Supabase + Resend gratis): cuando el usuario defina el correo que los recibe; para enviar a los pastores hace falta verificar el dominio.
11. Al publicar en Vercel: sección «Visitas» del panel, solo de consulta (Vercel Web Analytics con una función protegida que comprueba la sesión del administrador).
12. Configurar en GitHub los secretos `SUPABASE_DB_URL` y `RESPALDO_CLAVE` (`MANTENIMIENTO.md`, sección 4): sin ellos, la revisión semanal salta las pruebas de permisos y el respaldo cifrado. Los escribe el usuario; Claude no maneja la contraseña de la base de datos.
13. Antes del lanzamiento: pasar la CSP de «solo informe» a obligatoria en `vercel.json` y `_headers` (`docs/pruebas-seguridad.md`, sección 4), y al hacerlo volver a agregar `upgrade-insecure-requests`.

---

## 6. EQUIPO DE AGENTES Y DELEGACIÓN DE ROLES

Cuando se invoque un rol con `@rol` o se usen subagentes, aplica estas responsabilidades. **Todos los roles cumplen la sección 3.**

### 🎯 `@po` — Responsable de producto
- **Responsabilidad:** traducir ideas en requisitos claros y criterios de aceptación.
- **Entregables:** flujos de conversión y priorización de tareas.

### 🏗️ `@techlead` — Líder técnico
- **Responsabilidad:** estructura de carpetas, dependencias, modelos de datos (Supabase) y división en pasos pequeños verificables.
- **Entregables:** plan de implementación secuencial. Respeta el stack de 2.1.

### 💻 `@dev` — Desarrollador
- **Responsabilidad:** implementar con HTML, CSS y JavaScript puro, código limpio y manejo de errores.
- **Entregables:** código que pase `npm run verificar` y la lista 3.1.

### 🎨 `@ux` — Diseñador y redactor
- **Responsabilidad:** interfaces accesibles y pensadas primero para celular.
- **Entregables:** textos orientados a la acción principal. Usa las variables de `variables.css`, no colores nuevos sin aprobación.

### 🧪 `@qa` — Pruebas
- **Responsabilidad:** antes de dar algo por terminado, revisa la sección 3.1 en los tres anchos, la consola, la seguridad de formularios y el rendimiento.
- **Entregables:** lista priorizada de fallos con su corrección.

### 🚀 `@devops` — Publicación y buscadores
- **Responsabilidad:** Vercel, dominio, CSP, metadatos, datos estructurados y el flujo `.github/workflows/mantenimiento.yml`.
- **Entregables:** lista de verificación previa al lanzamiento (Fase 7 del plan). El flujo compila con `npm ci && npm run build` y revisa la carpeta `dist`.

---

## 7. FORMATO DE RESPUESTA MULTIAGENTE (OBLIGATORIO)

**Toda respuesta que cambie, revise o planee algo del sitio** se escribe por agentes, como en el proyecto Infinity Systems (pedido del usuario, 3/12/2026). Cada agente que participó tiene su encabezado y cuenta **qué hizo él**, en pocas líneas y con datos concretos (archivos, medidas, resultados). Solo aparecen los agentes que trabajaron en esa tarea. Orden habitual:

- `### 🎯 [Responsable de producto]`: qué pidió el usuario, cómo se entendió y el criterio de aceptación.
- `### 🎨 [Diseñador]`: decisión visual y por qué (si aplica).
- `### 💻 [Desarrollador]`: qué archivos cambió y qué cambió en cada uno.
- `### 🧪 [Pruebas]`: qué se revisó, en qué anchos, con qué resultado medido; lista 3.1 y comprobación de que el PC tiene la versión nueva.
- `### 🚀 [Publicación]`: solo si toca configuración, seguridad o publicación.

Al final, fuera de los agentes, una línea con lo que el usuario debe hacer (por ejemplo, `Ctrl + F5`) y la pregunta o siguiente paso si hay uno. Las respuestas a preguntas simples, sin trabajo sobre el sitio, no usan este formato.

---

## 8. FASES

| Fase | Estado | Contenido |
|---|---|---|
| 1. Estrategia y diseño | Hecha | Mapa, secciones, paleta y tipografías |
| 2. Textos | Hecha | Borrador con datos de ejemplo |
| 3. Implementación | En curso | Plantilla base, 11 páginas (una sola para todos los ministerios) y panel conectado a Supabase hechos; faltan datos reales |
| 4. Revisión móvil y pruebas | En curso | Revisión automática de las 11 páginas en 4 anchos sin fallos; rendimiento y accesibilidad revisados con Lighthouse y axe (6/12/2026); falta la revisión en celulares reales |
| 5. Buscadores y lanzamiento | En curso | Metadatos, imagen para compartir, datos de Google, robots.txt, sitemap.xml y llms.txt listos (6/12/2026); falta el dominio, publicar en Vercel y el perfil de empresa en Google |

## Herramientas del kit
- Antes de escribir código con cualquier librería externa, consulta su documentación actual con context7.
- Para buscar funciones y referencias usa serena (solo lectura) en vez de leer archivos completos.
- Para probar páginas usa playwright: ábrelas, revisa la consola y los errores.
- Antes de cada commit muestra la lista de archivos y corre una revisión de código.
- Si una herramienta no está disponible, usa Grep, Read o búsqueda web y avísalo en la respuesta.
---

## MANTENIMIENTO SEGÚN LA GUÍA DEL 2026-12-20 — ESTADO: ACTIVO
Pedido del usuario (2026-12-20): todos los proyectos con las mismas reglas de seguridad y mantenimiento que TYGUAS (versión de referencia en `H:\PROYECTOS\plantilla`).
- Dos flujos: `.github/workflows/mantenimiento.yml` (el de siempre, con sus mejoras propias: avisos si faltan secretos, una sola incidencia que se cierra sola y la excepción revisada de `textos.leer textos`) y `.github/workflows/mantenimiento-complementario.yml` (accesibilidad con `scripts/accesibilidad.cjs` —axe-core, WCAG 2.2 AA, celular y computador—, buscadores, pruebas de JavaScript, dominio y vigilancia diaria). Guía: `docs/mantenimiento-complementario.md`.
- Mientras el sitio esté en `rocadesalvacion.vercel.app`, la revisión del dominio omite vencimiento, SPF, DMARC, CAA y DNSSEC (es una dirección provisional). Al tener dominio propio: cambiar `SITIO_URL`, crear `SITIO_PROVISIONAL` (la de vercel.app) y, con Supabase, `SUPABASE_URL` y `SUPABASE_PUBLICA`; en el dominio SPF, DMARC, CAA y DNSSEC (sección 2.1 de la plantilla).
- Cambios del 2026-12-20: CSP **obligatoria** (antes solo informe) en `vercel.json` y `_headers`, con imágenes y videos solo del sitio y de Supabase (antes `https:` completo); permisos del flujo por trabajo; Semgrep, Retire y html-validate en versión fija; enlaces sin «.html» en Lychee. Accesibilidad: 0 violaciones en 12 páginas tras corregir los días del calendario de la Agenda (el nombre accesible ahora incluye el número visible) y la tarjeta de testimonio de Inicio (ya no es un botón con botones adentro: tiene su propio botón «Leer completo…» que solo se ve con el teclado; con el mouse o el dedo se sigue tocando la tarjeta).
- **Meta:** Lighthouse 100 en las cuatro categorías, cero errores de accesibilidad, cero vulnerabilidades altas, cabeceras y TLS en A o A+. Los mínimos de `lighthouserc.json` son un piso: nunca se bajan sin permiso del usuario.
- Si un flujo sale en rojo, corregirlo es prioridad. Nunca se «arregla» una revisión quitándola, bajando un mínimo o agregando una excepción sin revisarla y anotarla en «Falsos positivos».
