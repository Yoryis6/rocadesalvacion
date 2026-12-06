// Panel administrativo de la Iglesia Roca de Salvación.
// Flujo: iniciar sesión → elegir «¿Qué deseas actualizar?» → llenar el formulario → Publicar.
// La seguridad real está en la base de datos (RLS): aunque alguien manipule esta página,
// solo puede hacer lo que su rol permite. Todo se escribe con textContent, nunca con innerHTML.
import '@fontsource-variable/sora';
import '@fontsource-variable/inter';
import '../../css/variables.css';
import '../../css/base.css';
import '../../css/componentes.css';
import '../../css/panel.css';

import { supabase } from '../supabase.js';
import { TIPOS } from './tipos.js';
import { subirImagen, borrarImagen } from './imagenes.js';
import { mostrarEditorTextos } from './textos-panel.js';
import { iniciarAvisos, actualizarAvisos, detenerAvisos } from './avisos.js';
import { avisarCambio } from '../cambios.js';
import { agregarOjos, enlace, vieneDeEnlaceDeClave, limpiarDireccion, mensajeErrorEnlace, pedirEnlace, guardarClave } from './cuenta.js';

const $ = (selector) => document.querySelector(selector);
const NOMBRES_ROL = { administrador: 'Administrador', editor: 'Editor', oracion: 'Equipo de oración' };

const estado = { usuario: null, rol: null, tipo: null, editando: null, registros: [], claveCreada: false };

// Muestra una sola pantalla: acceso, olvido, crear-clave o panel
function mostrarVista(nombre) {
  document.querySelectorAll('[data-vista]').forEach((v) => { v.hidden = v.dataset.vista !== nombre; });
}

// ======================= SESIÓN =======================
async function iniciar() {
  if (!supabase) {
    mensaje($('[data-estado-acceso]'), 'error', 'El panel aún no está conectado a la base de datos (falta el archivo .env).');
    $('[data-formulario-acceso] button').disabled = true;
    return;
  }
  agregarOjos();
  $('[data-formulario-acceso]').addEventListener('submit', entrar);
  $('[data-ir-olvido]').addEventListener('click', () => { mostrarVista('olvido'); $('#olvido-correo').value = $('#acceso-correo').value; });
  $('[data-ir-acceso]').addEventListener('click', () => mostrarVista('acceso'));
  $('[data-formulario-olvido]').addEventListener('submit', olvide);
  $('[data-formulario-clave]').addEventListener('submit', crearClave);
  if (enlace.error) {
    mensaje($('[data-estado-acceso]'), 'error', mensajeErrorEnlace());
    limpiarDireccion();
  }
  $('[data-cerrar-sesion]').addEventListener('click', () => supabase.auth.signOut());
  $('[data-selector-tipo]').addEventListener('change', (e) => elegirTipo(e.target.value));
  $('[data-formulario-panel]').addEventListener('submit', guardar);
  $('[data-cancelar]').addEventListener('click', () => prepararFormulario(null));

  supabase.auth.onAuthStateChange((evento, sesion) => {
    // Se difiere para no llamar a Supabase dentro del aviso de cambio de sesión
    setTimeout(() => {
      const debeCrearClave = evento === 'PASSWORD_RECOVERY' || (sesion && vieneDeEnlaceDeClave && !estado.claveCreada);
      if (debeCrearClave) mostrarCrearClave();
      else if (sesion) abrirPanel(sesion.user);
      else mostrarAcceso();
    }, 0);
  });
}

async function entrar(e) {
  e.preventDefault();
  const formulario = e.currentTarget;
  const aviso = $('[data-estado-acceso]');
  if (!formulario.checkValidity()) { formulario.reportValidity(); return; }
  const datos = new FormData(formulario);
  const boton = formulario.querySelector('button');
  boton.disabled = true;
  mensaje(aviso, '', 'Entrando…');
  const { error } = await supabase.auth.signInWithPassword({ email: datos.get('correo'), password: datos.get('clave') });
  boton.disabled = false;
  if (!error) { formulario.reset(); return; }
  console.error('No se pudo iniciar sesión:', error.code, error.status);
  const motivos = {
    invalid_credentials: 'Correo o contraseña incorrectos. Revisa mayúsculas y que el correo sea exactamente el registrado.',
    email_not_confirmed: 'Este usuario aún no está confirmado. En Supabase: Authentication → Users → abre el usuario → «Confirm user».',
    user_banned: 'Este usuario está bloqueado. Pídele al administrador que lo revise.',
    over_request_rate_limit: 'Demasiados intentos seguidos. Espera unos minutos e intenta de nuevo.',
  };
  const texto = motivos[error.code]
    ?? (error.status === 0 || !error.status ? 'No hay conexión con la base de datos. Revisa internet y el archivo .env.' : `No se pudo entrar (código: ${error.code ?? error.status}).`);
  mensaje(aviso, 'error', texto);
}

async function olvide(e) {
  e.preventDefault();
  const formulario = e.currentTarget;
  const aviso = $('[data-estado-olvido]');
  if (!formulario.checkValidity()) { formulario.reportValidity(); return; }
  const boton = formulario.querySelector('[type="submit"]');
  boton.disabled = true;
  mensaje(aviso, '', 'Enviando…');
  const resultado = await pedirEnlace(new FormData(formulario).get('correo'));
  boton.disabled = false;
  mensaje(aviso, resultado.ok ? 'ok' : 'error', resultado.texto);
}

function mostrarCrearClave() {
  $('[data-titulo-clave]').textContent = enlace.tipo === 'invite' ? 'Bienvenido: crea tu contraseña' : 'Crea una contraseña nueva';
  mostrarVista('crear-clave');
}

async function crearClave(e) {
  e.preventDefault();
  const formulario = e.currentTarget;
  const aviso = $('[data-estado-clave]');
  const datos = new FormData(formulario);
  const boton = formulario.querySelector('[type="submit"]');
  boton.disabled = true;
  const resultado = await guardarClave(datos.get('clave'), datos.get('repetir'));
  boton.disabled = false;
  mensaje(aviso, resultado.ok ? 'ok' : 'error', resultado.texto);
  if (!resultado.ok) return;
  estado.claveCreada = true;
  formulario.reset();
  limpiarDireccion();
  const { data } = await supabase.auth.getUser();
  if (data?.user) abrirPanel(data.user);
}

async function abrirPanel(usuario) {
  if (estado.usuario?.id === usuario.id) return;
  const { data, error } = await supabase.from('administradores').select('nombre, rol').eq('usuario_id', usuario.id).maybeSingle();
  if (error || !data) {
    await supabase.auth.signOut();
    mostrarVista('acceso');
    mensaje($('[data-estado-acceso]'), 'error', 'Tu usuario no tiene permiso para el panel. Pídeselo al administrador.');
    return;
  }
  estado.usuario = usuario;
  estado.rol = data.rol;
  $('[data-usuario-nombre]').textContent = data.nombre;
  $('[data-usuario-rol]').textContent = NOMBRES_ROL[data.rol] ?? data.rol;

  const selector = $('[data-selector-tipo]');
  const permitidos = Object.entries(TIPOS).filter(([, t]) => t.roles.includes(data.rol));
  selector.replaceChildren(...permitidos.map(([clave, t]) => new Option(t.nombre, clave)));
  mostrarVista('panel');
  elegirTipo(permitidos[0]?.[0]);
  // Avisos de lo pendiente (testimonios, peticiones, mensajes): al tocar uno, se abre esa lista
  iniciarAvisos(permitidos.map(([clave]) => clave), Object.fromEntries(permitidos.map(([clave, t]) => [clave, t.nombre])), (clave) => {
    selector.value = clave;
    elegirTipo(clave);
  });
}

function mostrarAcceso() {
  detenerAvisos();
  estado.usuario = null;
  estado.rol = null;
  if ($('[data-vista="olvido"]').hidden) mostrarVista('acceso');
}

// ======================= TIPO ELEGIDO =======================
async function elegirTipo(clave) {
  if (!clave) return;
  estado.tipo = clave;
  const tipo = TIPOS[clave];
  // «Textos y fotos de las páginas» tiene su propia pantalla
  $('[data-columnas]').hidden = Boolean(tipo.especial);
  $('[data-zona-textos]').hidden = !tipo.especial;
  if (tipo.especial) { await mostrarEditorTextos($('[data-zona-textos]')); return; }
  if (tipo.preparar) await tipo.preparar(supabase); // por ejemplo, la lista de ministerios de «Fotos de ministerios»
  $('[data-zona-formulario]').hidden = Boolean(tipo.soloLectura);
  $('[data-titulo-lista]').textContent = tipo.soloLectura ? tipo.nombre : `${tipo.nombre} guardados`;
  prepararFormulario(null);
  await cargarLista();
}

async function cargarLista() {
  const tipo = TIPOS[estado.tipo];
  const lista = $('[data-lista-panel]');
  lista.replaceChildren(elemento('li', 'panel-vacio', 'Cargando…'));
  const { data, error } = await supabase.from(estado.tipo).select('*')
    .order(tipo.orden.columna, { ascending: tipo.orden.ascendente }).limit(200);
  if (error) {
    console.error('No se pudo cargar la lista:', estado.tipo, error);
    lista.replaceChildren(elemento('li', 'panel-vacio', 'No se pudo cargar. Revisa tu conexión.'));
    return;
  }
  estado.registros = data;
  actualizarAvisos(); // después de aprobar, marcar o borrar, los números se ponen al día
  if (!data.length) { lista.replaceChildren(elemento('li', 'panel-vacio', 'Todavía no hay nada aquí.')); return; }
  lista.replaceChildren(...data.map((registro) => filaLista(registro, tipo)));
}

function filaLista(registro, tipo) {
  const fila = elemento('li', 'panel-item');
  if (tipo.miniatura && registro[tipo.miniatura]) {
    const img = elemento('img', 'panel-item__miniatura');
    img.src = registro[tipo.miniatura]; img.alt = ''; img.loading = 'lazy';
    fila.append(img);
  }
  const texto = elemento('div', 'panel-item__texto');
  const [titulo, ...lineas] = tipo.resumen(registro);
  texto.append(elemento('strong', '', titulo), ...lineas.filter(Boolean).map((l) => elemento('span', '', l)));

  const oculto = tipo.visible && !registro[tipo.visible];
  const marcado = tipo.marca && registro[tipo.marca.columna];
  if (oculto) texto.prepend(elemento('span', 'panel-chip', tipo.visible === 'aprobado' ? 'Sin aprobar' : 'Oculto'));
  if (marcado) texto.prepend(elemento('span', 'panel-chip panel-chip--ok', tipo.marca.etiqueta));
  if (oculto || marcado) fila.classList.add('panel-item--apagado');

  const acciones = elemento('div', 'panel-item__acciones');
  if (!tipo.soloLectura) acciones.append(boton('Editar', () => prepararFormulario(registro)));
  if (tipo.visible) {
    const [mostrar, ocultar] = tipo.textoVisible ?? ['Mostrar', 'Ocultar'];
    acciones.append(boton(registro[tipo.visible] ? ocultar : mostrar, () => cambiar(registro, { [tipo.visible]: !registro[tipo.visible] })));
  }
  if (tipo.marca) {
    const [marcar, desmarcar] = tipo.marca.textos;
    acciones.append(boton(marcado ? desmarcar : marcar, () => cambiar(registro, { [tipo.marca.columna]: !marcado })));
  }
  if (tipo.accionExtra?.mostrar(registro)) {
    acciones.append(boton(tipo.accionExtra.texto, () => cambiar(registro, tipo.accionExtra.cambios(registro))));
  }
  if (!tipo.borrarRoles || tipo.borrarRoles.includes(estado.rol)) acciones.append(botonBorrar(registro));
  fila.append(texto, acciones);
  return fila;
}

// ======================= FORMULARIO =======================
function prepararFormulario(registro) {
  const tipo = TIPOS[estado.tipo];
  estado.editando = registro;
  $('[data-titulo-formulario]').textContent = registro ? `Editar · ${tipo.nombre}` : `Agregar · ${tipo.nombre}`;
  $('[data-boton-guardar]').textContent = registro ? 'Guardar cambios' : 'Publicar';
  $('[data-cancelar]').hidden = !registro;
  mensaje($('[data-estado-panel]'), '', '');
  if (tipo.soloLectura) { $('[data-campos]').replaceChildren(); return; }
  $('[data-campos]').replaceChildren(...tipo.campos.map((c) => crearCampo(c, registro ? registro[c.nombre] : c.inicial)));
  if (registro) $('[data-zona-formulario]').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function crearCampo(campo, valor) {
  const id = `campo-${campo.nombre}`;
  const caja = elemento('div', campo.tipo === 'casilla' ? 'campo campo--casilla' : 'campo');
  const etiqueta = elemento('label', '', campo.etiqueta);
  etiqueta.htmlFor = id;
  let control;

  if (campo.tipo === 'area') {
    control = elemento('textarea');
  } else if (campo.tipo === 'lista') {
    control = elemento('select');
    control.append(new Option('Elige una opción', ''), ...campo.opciones.map(([v, t]) => new Option(t, v)));
  } else if (campo.tipo === 'imagen') {
    return campoImagen(campo, valor, caja, etiqueta, id);
  } else {
    control = elemento('input');
    control.type = { texto: 'text', fecha: 'date', hora: 'time', numero: 'number', casilla: 'checkbox', enlace: 'url' }[campo.tipo];
  }
  control.id = id;
  control.name = campo.nombre;
  if (campo.requerido) control.required = true;
  if (campo.maximo) control.maxLength = campo.maximo;
  if (campo.minimoTexto) control.minLength = campo.minimoTexto;
  if (campo.minimo !== undefined) control.min = campo.minimo;
  if (campo.maximoNumero !== undefined) control.max = campo.maximoNumero;
  if (campo.patron) control.pattern = campo.patron;
  if (campo.soloAlCrear && estado.editando) control.disabled = true; // no se cambia después de crearlo

  if (campo.tipo === 'casilla') control.checked = Boolean(valor);
  else if (valor !== undefined && valor !== null) control.value = campo.tipo === 'hora' ? String(valor).slice(0, 5) : String(valor);

  if (campo.tipo === 'casilla') caja.append(control, etiqueta);
  else caja.append(etiqueta, control);
  if (campo.ayuda) caja.append(elemento('small', 'panel-ayuda', campo.ayuda));
  return caja;
}

function campoImagen(campo, valor, caja, etiqueta, id) {
  caja.classList.add('campo-imagen');
  caja.dataset.imagenActual = valor ?? '';
  const vista = elemento('img', 'campo-imagen__vista');
  vista.alt = 'Vista previa';
  vista.hidden = !valor;
  if (valor) vista.src = valor;
  const entrada = elemento('input');
  entrada.type = 'file'; entrada.accept = 'image/*'; entrada.id = id; entrada.name = campo.nombre;
  if (campo.requerido && !valor) entrada.required = true;
  const quitar = boton('Quitar imagen', () => {
    caja.dataset.imagenActual = ''; entrada.value = ''; vista.hidden = true; quitar.hidden = true;
    if (campo.requerido) entrada.required = true;
  });
  quitar.hidden = !valor;
  entrada.addEventListener('change', () => {
    const archivo = entrada.files[0];
    if (!archivo) return;
    vista.src = URL.createObjectURL(archivo);
    vista.hidden = false;
    quitar.hidden = false;
  });
  caja.append(etiqueta, vista, entrada, quitar);
  caja.append(elemento('small', 'panel-ayuda', campo.ayuda ?? 'La foto se reduce sola antes de subirla.'));
  return caja;
}

async function guardar(e) {
  e.preventDefault();
  const formulario = e.currentTarget;
  const aviso = $('[data-estado-panel]');
  if (!formulario.checkValidity()) {
    formulario.reportValidity();
    mensaje(aviso, 'error', 'Revisa los campos marcados.');
    return;
  }
  const tipo = TIPOS[estado.tipo];
  const botonGuardar = $('[data-boton-guardar]');
  botonGuardar.disabled = true;
  try {
    const datos = {};
    const imagenesAnteriores = [];
    for (const campo of tipo.campos) {
      if (campo.soloAlCrear && estado.editando) continue;
      const control = formulario.elements[campo.nombre];
      if (campo.tipo === 'casilla') datos[campo.nombre] = control.checked;
      else if (campo.tipo === 'imagen') {
        const caja = control.closest('.campo-imagen');
        const anterior = estado.editando?.[campo.nombre] ?? null;
        if (control.files[0]) {
          mensaje(aviso, '', 'Subiendo la foto…');
          datos[campo.nombre] = await subirImagen(control.files[0], campo.carpeta);
        } else {
          datos[campo.nombre] = caja.dataset.imagenActual || null;
        }
        if (anterior && anterior !== datos[campo.nombre]) imagenesAnteriores.push(anterior);
      } else {
        const texto = control.value.trim();
        datos[campo.nombre] = texto === '' ? null : (campo.tipo === 'numero' || campo.numero ? Number(texto) : texto);
      }
    }
    if (tipo.antesDeGuardar) tipo.antesDeGuardar(datos, Boolean(estado.editando));
    mensaje(aviso, '', 'Guardando…');
    const consulta = estado.editando
      ? supabase.from(estado.tipo).update(datos).eq('id', estado.editando.id)
      : supabase.from(estado.tipo).insert(datos);
    const { error } = await consulta;
    if (error) throw error;
    await Promise.all(imagenesAnteriores.map(borrarImagen));
    const editado = Boolean(estado.editando);
    prepararFormulario(null);
    mensaje(aviso, 'ok', editado ? 'Cambios guardados. Ya se ven en el sitio.' : '¡Publicado! Ya se ve en el sitio.');
    avisarCambio(estado.tipo); // las páginas abiertas del sitio se actualizan solas
    await cargarLista();
  } catch (error) {
    console.error('No se pudo guardar:', estado.tipo, error);
    mensaje(aviso, 'error', explicarError(error));
  } finally {
    botonGuardar.disabled = false;
  }
}

async function cambiar(registro, cambios) {
  const { error } = await supabase.from(estado.tipo).update(cambios).eq('id', registro.id);
  if (error) { console.error('No se pudo cambiar:', estado.tipo, error); alertaLista(explicarError(error)); return; }
  avisarCambio(estado.tipo);
  await cargarLista();
}

function botonBorrar(registro) {
  // Doble confirmación sin ventanas emergentes: el primer toque pide confirmar
  const b = boton('Borrar', async () => {
    if (!b.dataset.confirmar) {
      b.dataset.confirmar = 'si';
      b.textContent = '¿Estás seguro?';
      b.classList.add('panel-boton--peligro');
      setTimeout(() => { delete b.dataset.confirmar; b.textContent = 'Borrar'; b.classList.remove('panel-boton--peligro'); }, 4000);
      return;
    }
    const { error } = await supabase.from(estado.tipo).delete().eq('id', registro.id);
    if (error) { console.error('No se pudo borrar:', estado.tipo, error); alertaLista(explicarError(error)); return; }
    const tipo = TIPOS[estado.tipo];
    const imagenes = (tipo.campos ?? []).filter((c) => c.tipo === 'imagen').map((c) => registro[c.nombre]).filter(Boolean);
    await Promise.all(imagenes.map(borrarImagen));
    if (estado.editando?.id === registro.id) prepararFormulario(null);
    avisarCambio(estado.tipo);
    await cargarLista();
  });
  return b;
}

// ======================= UTILIDADES =======================
function elemento(etiqueta, clase, texto) {
  const n = document.createElement(etiqueta);
  if (clase) n.className = clase;
  if (texto !== undefined) n.textContent = texto;
  return n;
}
function boton(texto, accion) {
  const b = elemento('button', 'panel-boton', texto);
  b.type = 'button';
  b.addEventListener('click', accion);
  return b;
}
function mensaje(nodo, clase, texto) {
  nodo.className = `formulario__estado ${clase}`.trim();
  nodo.textContent = texto;
}
function alertaLista(texto) {
  $('[data-lista-panel]').prepend(elemento('li', 'panel-vacio formulario__estado error', texto));
}
function explicarError(error) {
  const codigo = error?.code ?? '';
  if (codigo === '42501' || /row-level security/i.test(error?.message ?? '')) return 'Tu rol no tiene permiso para hacer esto.';
  if (codigo === '23505') return 'Ya existe uno con esa dirección corta. Escribe otra distinta.';
  if (codigo === '23514') return 'Algún dato no cumple las reglas (revisa largos, fechas y casillas obligatorias).';
  if (/payload too large|exceeded the maximum/i.test(error?.message ?? '')) return 'La foto es demasiado grande.';
  return 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.';
}

iniciar();
