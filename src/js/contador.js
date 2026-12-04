// Contador al próximo servicio e indicador "En vivo".
// Lee los horarios de /data/servicios.json (día 0 = domingo ... 6 = sábado, hora en formato 24 h).
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export async function iniciarContador() {
  const contador = document.querySelector('[data-contador]');
  if (!contador) return;
  let servicios = [];
  try {
    const r = await fetch('/data/servicios.json');
    servicios = (await r.json()).servicios ?? [];
  } catch { /* sin datos: se deja el texto por defecto */ }
  if (!servicios.length) { contador.textContent = 'Horarios por confirmar'; return; }

  const actualizar = () => mostrar(servicios, new Date());
  actualizar();
  setInterval(actualizar, 30_000);
}

function mostrar(servicios, ahora) {
  const barra = document.querySelector('.barra-superior');
  const texto = document.querySelector('[data-proximo-texto]');
  const contador = document.querySelector('[data-contador]');
  const punto = document.querySelector('[data-en-vivo]');
  const datoPortada = document.querySelector('[data-proximo-portada]');

  const enCurso = servicios.find((s) => estaEnCurso(s, ahora));
  if (enCurso) {
    barra?.classList.add('en-vivo');
    if (punto) punto.hidden = false;
    texto.textContent = `En vivo ahora: ${enCurso.nombre}`;
    contador.textContent = '· Míralo en Facebook';
    return;
  }
  barra?.classList.remove('en-vivo');
  if (punto) punto.hidden = true;

  const proximo = servicios
    .map((s) => ({ ...s, fecha: siguienteFecha(s, ahora) }))
    .sort((a, b) => a.fecha - b.fecha)[0];
  texto.textContent = `${proximo.nombre} · ${DIAS[proximo.dia]} ${formatoHora(proximo.hora)} ·`;
  contador.textContent = faltante(proximo.fecha - ahora);
  if (datoPortada) datoPortada.textContent = `Próximo servicio: ${proximo.nombre}, ${DIAS[proximo.dia]} ${formatoHora(proximo.hora)}`;
}

function siguienteFecha({ dia, hora }, ahora) {
  const [h, m] = hora.split(':').map(Number);
  const f = new Date(ahora);
  f.setHours(h, m, 0, 0);
  let diferencia = (dia - ahora.getDay() + 7) % 7;
  if (diferencia === 0 && f <= ahora) diferencia = 7;
  f.setDate(f.getDate() + diferencia);
  return f;
}

function estaEnCurso({ dia, hora, duracionMinutos = 120 }, ahora) {
  if (ahora.getDay() !== dia) return false;
  const [h, m] = hora.split(':').map(Number);
  const inicio = new Date(ahora); inicio.setHours(h, m, 0, 0);
  return ahora >= inicio && ahora - inicio < duracionMinutos * 60_000;
}

function faltante(ms) {
  const min = Math.floor(ms / 60_000);
  const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  return d ? `faltan ${d} d ${h} h` : h ? `faltan ${h} h ${m} min` : `faltan ${m} min`;
}

export function formatoHora(hora) {
  const [h, m] = hora.split(':').map(Number);
  const sufijo = h < 12 ? 'a. m.' : 'p. m.';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${sufijo}`;
}

export { DIAS };
