// Fuente única de los datos del sitio: primero la base de datos (Supabase);
// si no está configurada o falla, los archivos de ejemplo de /public/data.
// Todas las listas salen con la misma forma que esos archivos, para no cambiar el diseño.
import { supabase } from './supabase.js';

const hoy = () => {
  const f = new Date();
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
};
const horaCorta = (h) => (h ? h.slice(0, 5) : '');

const consultas = {
  servicios: {
    pedir: () => supabase.from('servicios').select('nombre, dia, hora, duracion_minutos').eq('publicado', true).order('dia').order('hora'),
    ajustar: (s) => ({ nombre: s.nombre, dia: s.dia, hora: horaCorta(s.hora), duracionMinutos: s.duracion_minutos }),
  },
  eventos: {
    pedir: () => supabase.from('eventos').select('titulo, fecha, hora, lugar, descripcion, imagen').eq('publicado', true).gte('fecha', hoy()).order('fecha'),
    ajustar: (e) => ({ ...e, hora: horaCorta(e.hora), imagen: e.imagen ?? '' }),
  },
  predicas: {
    pedir: () => supabase.from('predicas').select('titulo, predicador, serie, fecha, enlace, imagen').eq('publicado', true).order('fecha', { ascending: false }).limit(20),
    ajustar: (p) => ({ ...p, imagen: p.imagen ?? '' }),
  },
  testimonios: {
    // Solo los que ya llegaron a su fecha de salida (fila de espera, migración 006), del más reciente al más viejo.
    // La vigencia de 8 días y el mínimo de 3 se aplican en datos.js.
    pedir: () => supabase.from('testimonios').select('id, nombre, ministerio, cita, publicar_desde, gloria, aleluya, cristo_vive')
      .eq('aprobado', true).lte('publicar_desde', new Date().toISOString())
      .order('publicar_desde', { ascending: false }).limit(30),
    ajustar: (t) => t,
  },
  cumpleanos: {
    // «*» y no la lista de columnas: así el sitio sigue funcionando aunque aún no se aplique la migración 009 (foto)
    pedir: () => supabase.from('cumpleanos').select('*').eq('publicado', true).order('mes').order('dia'),
    ajustar: (c) => ({ nombre: c.nombre, dia: c.dia, mes: c.mes, foto: c.foto ?? '' }),
  },
  ministerios: {
    pedir: () => supabase.from('ministerios').select('clave, nombre, lema, reuniones, lider, lugar, imagen').eq('publicado', true).order('orden').order('nombre'),
    ajustar: (m) => ({ ...m, lema: m.lema ?? '', reuniones: m.reuniones ?? '', lider: m.lider ?? '', lugar: m.lugar ?? '', imagen: m.imagen ?? '' }),
  },
  fotos: {
    pedir: () => supabase.from('fotos').select('ministerio, imagen, descripcion').eq('publicado', true).order('creado', { ascending: false }).limit(200),
    ajustar: (f) => ({ ...f, descripcion: f.descripcion ?? '' }),
  },
};

const memoria = {};

// Olvida lo cargado de un tipo para volver a pedirlo (cuando el panel avisa que cambió)
export function olvidar(tipo) {
  delete memoria[tipo];
}

export function obtener(tipo) {
  memoria[tipo] ??= cargar(tipo);
  return memoria[tipo];
}

async function cargar(tipo) {
  const consulta = consultas[tipo];
  if (supabase && consulta) {
    try {
      // Máximo 4 segundos: si la base de datos no responde, se usan los archivos de respaldo
      const { data, error } = await consulta.pedir().abortSignal(AbortSignal.timeout(4000));
      if (!error && Array.isArray(data)) return data.map(consulta.ajustar);
      console.error('La base de datos respondió con un error:', tipo, error);
    } catch (error) {
      console.error('No se pudo consultar la base de datos:', tipo, error);
    }
  }
  // Respaldo: archivos de ejemplo
  const respuesta = await fetch(`/data/${tipo}.json`);
  return (await respuesta.json())[tipo] ?? [];
}
