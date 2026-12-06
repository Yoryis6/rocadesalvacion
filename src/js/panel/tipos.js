// Qué se puede actualizar desde el panel y cómo es el formulario de cada cosa.
// Para agregar un campo nuevo: primero la columna en Supabase (migración), luego aquí.
//
// Tipos de campo: texto, area (texto largo), fecha, hora, numero, lista (opciones),
// casilla (sí/no), enlace (dirección web) e imagen (se reduce y se sube a la carpeta de fotos).

export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
// Opciones de «Fotos de ministerios». Al abrir esa opción se reemplazan por los ministerios de la base
// de datos (también los ocultos), así los ministerios nuevos aparecen solos (6/12/2026).
const GENERAL = ['general', 'General de la iglesia'];
const MINISTERIOS = [
  ['jovenes', 'Jóvenes'], ['damas', 'Damas'], ['caballeros', 'Caballeros'],
  ['ninos', 'Niños y escuela dominical'], ['servicio-social', 'Servicio social'], GENERAL,
];

// «Alabanza y adoración» → «alabanza-y-adoracion» (para la dirección /ministerio.html?m=…)
export function claveDesdeNombre(nombre) {
  return (nombre ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
}
const CONTENIDO = ['administrador', 'editor'];

const fechaLarga = (iso) => {
  if (!iso) return '';
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
};
const hora = (h) => (h ? h.slice(0, 5) : '');

// Testimonios: fila de espera (uno nuevo cada 2 días, migración 006) y 8 días publicado.
// Si quedan menos de 3 vigentes, en el sitio siguen los 3 más recientes.
const DIA = 24 * 60 * 60 * 1000;
const fechaCorta = (f) => f.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
function enEspera(f) {
  return f.aprobado && f.publicar_desde && new Date(f.publicar_desde) > new Date();
}
function vigenciaTestimonio(f) {
  if (!f.aprobado || !f.publicar_desde) return '';
  const sale = new Date(f.publicar_desde);
  const vence = new Date(sale.getTime() + 8 * DIA);
  const reacciones = `🙌 ${f.gloria ?? 0} · 🕊️ ${f.aleluya ?? 0} · ✝️ ${f.cristo_vive ?? 0}`;
  if (enEspera(f)) return `⏳ En espera · sale el ${fechaCorta(sale)}`;
  if (vence > new Date()) return `Publicado · vigente hasta el ${fechaCorta(vence)} · ${reacciones}`;
  return `Vencido el ${fechaCorta(vence)} (se ve solo si hay menos de 3 vigentes) · ${reacciones}`;
}

export const TIPOS = {
  eventos: {
    nombre: 'Eventos',
    roles: CONTENIDO,
    orden: { columna: 'fecha', ascendente: false },
    visible: 'publicado',
    campos: [
      { nombre: 'titulo', etiqueta: 'Título del evento', tipo: 'texto', requerido: true, maximo: 120 },
      { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'fecha', requerido: true },
      { nombre: 'hora', etiqueta: 'Hora', tipo: 'hora' },
      { nombre: 'lugar', etiqueta: 'Lugar', tipo: 'texto', maximo: 120 },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'area', maximo: 600 },
      { nombre: 'imagen', etiqueta: 'Imagen del evento', tipo: 'imagen', carpeta: 'eventos',
        ayuda: 'Sube la misma imagen que publican en Facebook o Instagram. Se ve mejor vertical (4:5, por ejemplo 1080 × 1350); si es cuadrada, también se ve completa.' },
      { nombre: 'publicado', etiqueta: 'Mostrar en el sitio', tipo: 'casilla', inicial: true },
    ],
    resumen: (f) => [f.titulo, `${fechaLarga(f.fecha)}${f.hora ? ' · ' + hora(f.hora) : ''}${f.lugar ? ' · ' + f.lugar : ''}`],
  },

  predicas: {
    nombre: 'Prédicas',
    roles: CONTENIDO,
    orden: { columna: 'fecha', ascendente: false },
    visible: 'publicado',
    campos: [
      { nombre: 'titulo', etiqueta: 'Título de la prédica', tipo: 'texto', requerido: true, maximo: 120 },
      { nombre: 'predicador', etiqueta: 'Predicador', tipo: 'texto', requerido: true, maximo: 80, inicial: 'Pastor José Sarmiento' },
      { nombre: 'serie', etiqueta: 'Serie (opcional)', tipo: 'texto', maximo: 80 },
      { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'fecha', requerido: true },
      { nombre: 'enlace', etiqueta: 'Enlace del video en Facebook', tipo: 'enlace', requerido: true,
        patron: '^https://(www\\.|m\\.|web\\.)?(facebook\\.com|fb\\.watch)/.+', ayuda: 'Copia el enlace del video desde Facebook (botón Compartir → Copiar enlace).' },
      { nombre: 'imagen', etiqueta: 'Miniatura (opcional)', tipo: 'imagen', carpeta: 'predicas' },
      { nombre: 'publicado', etiqueta: 'Mostrar en el sitio', tipo: 'casilla', inicial: true },
    ],
    resumen: (f) => [f.titulo, `${f.predicador} · ${fechaLarga(f.fecha)}`],
  },

  servicios: {
    nombre: 'Horarios de servicios',
    roles: CONTENIDO,
    orden: { columna: 'dia', ascendente: true },
    visible: 'publicado',
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre del servicio', tipo: 'texto', requerido: true, maximo: 80, ayuda: 'Ejemplo: Servicio dominical, Escuela dominical, Reunión de jóvenes.' },
      { nombre: 'dia', etiqueta: 'Día', tipo: 'lista', requerido: true, opciones: DIAS.map((d, i) => [String(i), d]), numero: true },
      { nombre: 'hora', etiqueta: 'Hora de inicio', tipo: 'hora', requerido: true },
      { nombre: 'duracion_minutos', etiqueta: 'Duración en minutos', tipo: 'numero', requerido: true, minimo: 15, maximoNumero: 600, inicial: 120,
        ayuda: 'Se usa para mostrar «En vivo ahora» mientras dura el servicio.' },
      { nombre: 'publicado', etiqueta: 'Mostrar en el sitio', tipo: 'casilla', inicial: true },
    ],
    resumen: (f) => [f.nombre, `${DIAS[f.dia]} · ${hora(f.hora)} · ${f.duracion_minutos} min`],
  },

  testimonios: {
    nombre: 'Testimonios',
    roles: CONTENIDO,
    orden: { columna: 'creado', ascendente: false },
    visible: 'aprobado',
    textoVisible: ['Aprobar', 'Quitar aprobación'],
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre (como se mostrará)', tipo: 'texto', requerido: true, maximo: 80, ayuda: 'Puede ser solo el nombre o «Hermana María».' },
      { nombre: 'ministerio', etiqueta: 'Ministerio (opcional)', tipo: 'texto', maximo: 80 },
      { nombre: 'cita', etiqueta: 'Testimonio', tipo: 'area', requerido: true, minimoTexto: 10, maximo: 600 },
      { nombre: 'aprobado', etiqueta: 'Aprobado: mostrar en el sitio', tipo: 'casilla', inicial: true },
    ],
    resumen: (f) => [
      `${f.nombre}${f.autorizacion ? ' · enviado desde el sitio' : ''}${f.aprobado ? '' : ' · PENDIENTE DE APROBAR'}`,
      `${f.cita.slice(0, 90)}${f.cita.length > 90 ? '…' : ''}`,
      vigenciaTestimonio(f),
    ],
    // Botón extra en la lista: adelantar un testimonio que está en la fila de espera
    accionExtra: { texto: 'Publicar ahora', mostrar: enEspera, cambios: () => ({ publicar_desde: new Date().toISOString() }) },
  },

  cumpleanos: {
    nombre: 'Cumpleaños',
    roles: CONTENIDO,
    orden: { columna: 'mes', ascendente: true },
    visible: 'publicado',
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true, maximo: 80 },
      { nombre: 'dia', etiqueta: 'Día', tipo: 'numero', requerido: true, minimo: 1, maximoNumero: 31 },
      { nombre: 'mes', etiqueta: 'Mes', tipo: 'lista', requerido: true, opciones: MESES.map((m, i) => [String(i + 1), m]), numero: true },
      { nombre: 'foto', etiqueta: 'Foto de la persona (opcional)', tipo: 'imagen', carpeta: 'cumpleanos',
        ayuda: 'Se ve mejor vertical (4:5). Solo con su autorización; de menores de edad, con autorización escrita de sus padres. Sin foto, se ve la inicial del nombre.' },
      { nombre: 'consentimiento', etiqueta: 'La persona autorizó publicar su cumpleaños y su foto (obligatorio)', tipo: 'casilla', requerido: true },
      { nombre: 'publicado', etiqueta: 'Mostrar en el sitio', tipo: 'casilla', inicial: true },
    ],
    resumen: (f) => [f.nombre, `${f.dia} de ${MESES[f.mes - 1]?.toLowerCase() ?? ''}`],
    miniatura: 'foto',
  },

  ministerios: {
    nombre: 'Ministerios',
    roles: CONTENIDO,
    orden: { columna: 'orden', ascendente: true },
    visible: 'publicado',
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre del ministerio', tipo: 'texto', requerido: true, maximo: 60, ayuda: 'Ejemplo: Alabanza, Matrimonios, Intercesión.' },
      { nombre: 'clave', etiqueta: 'Dirección corta (opcional: se arma sola con el nombre)', tipo: 'texto', maximo: 40, patron: '[a-z0-9]+(-[a-z0-9]+)*', soloAlCrear: true,
        ayuda: 'Solo minúsculas, números y guiones. Va en la dirección de su página: /ministerio.html?m=alabanza. No se puede cambiar después, porque une las fotos de la galería.' },
      { nombre: 'lema', etiqueta: 'Frase corta', tipo: 'texto', maximo: 160, ayuda: 'Ejemplo: Una generación apasionada por Jesús.' },
      { nombre: 'reuniones', etiqueta: 'Día y hora de reunión', tipo: 'texto', maximo: 120, ayuda: 'Ejemplo: Sábados 5:00 p. m.' },
      { nombre: 'lider', etiqueta: 'Líder', tipo: 'texto', maximo: 80 },
      { nombre: 'lugar', etiqueta: 'Lugar de reunión', tipo: 'texto', maximo: 120 },
      { nombre: 'imagen', etiqueta: 'Foto de la tarjeta', tipo: 'imagen', carpeta: 'ministerios',
        ayuda: 'Se ve mejor vertical (4:5, por ejemplo 1080 × 1350). Solo fotos con autorización; de niños, con autorización escrita de sus padres.' },
      { nombre: 'orden', etiqueta: 'Orden en la lista (1 sale primero)', tipo: 'numero', requerido: true, minimo: 1, maximoNumero: 99, inicial: 10 },
      { nombre: 'publicado', etiqueta: 'Mostrar en el sitio', tipo: 'casilla', inicial: true },
    ],
    resumen: (f) => [f.nombre, f.lema ?? '', `Página: /ministerio.html?m=${f.clave} · orden ${f.orden}`],
    miniatura: 'imagen',
    // Si no se escribió la dirección corta, se arma con el nombre
    antesDeGuardar: (datos, editando) => { if (!editando && !datos.clave) datos.clave = claveDesdeNombre(datos.nombre); },
  },

  fotos: {
    nombre: 'Fotos de ministerios',
    roles: CONTENIDO,
    orden: { columna: 'creado', ascendente: false },
    visible: 'publicado',
    campos: [
      { nombre: 'ministerio', etiqueta: 'Ministerio', tipo: 'lista', requerido: true, opciones: MINISTERIOS },
      { nombre: 'imagen', etiqueta: 'Foto', tipo: 'imagen', requerido: true, carpeta: 'fotos',
        ayuda: 'Solo fotos con autorización. Fotos de niños: con autorización escrita de sus padres.' },
      { nombre: 'descripcion', etiqueta: 'Descripción corta', tipo: 'texto', maximo: 200 },
      { nombre: 'publicado', etiqueta: 'Mostrar en el sitio', tipo: 'casilla', inicial: true },
    ],
    resumen: (f) => [MINISTERIOS.find(([v]) => v === f.ministerio)?.[1] ?? f.ministerio, f.descripcion || 'Sin descripción'],
    miniatura: 'imagen',
    // Antes de mostrar el formulario: la lista de ministerios sale de la base de datos
    preparar: async (supabase) => {
      const { data, error } = await supabase.from('ministerios').select('clave, nombre').order('orden').order('nombre');
      if (error || !data?.length) return; // si falla, quedan los cinco de siempre
      MINISTERIOS.splice(0, MINISTERIOS.length, ...data.map((m) => [m.clave, m.nombre]), GENERAL);
    },
  },

  // Pantalla especial (textos-panel.js): todos los textos, enlaces y fotos fijas de las páginas
  textos: {
    nombre: 'Textos y fotos de las páginas',
    roles: CONTENIDO,
    especial: true,
  },

  peticiones_oracion: {
    nombre: 'Peticiones de oración',
    roles: ['administrador', 'oracion'],
    soloLectura: true,
    orden: { columna: 'creado', ascendente: false },
    marca: { columna: 'atendida', textos: ['Marcar como atendida', 'Marcar sin atender'], etiqueta: 'Atendida' },
    borrarRoles: ['administrador'],
    resumen: (f) => [`${f.nombre}${f.privada ? ' · privada' : ''}`, f.peticion, `${fechaLarga(f.creado)}${f.contacto ? ' · ' + f.contacto : ''}`],
  },

  mensajes_contacto: {
    nombre: 'Mensajes de contacto',
    roles: ['administrador'],
    soloLectura: true,
    orden: { columna: 'creado', ascendente: false },
    marca: { columna: 'leido', textos: ['Marcar como leído', 'Marcar sin leer'], etiqueta: 'Leído' },
    borrarRoles: ['administrador'],
    resumen: (f) => [`${f.nombre} · ${f.correo}`, f.mensaje, fechaLarga(f.creado)],
  },
};
