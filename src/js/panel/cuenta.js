// Cuenta del panel: ojo para ver u ocultar contraseñas, «Olvidé mi contraseña»
// y crear contraseña desde un enlace de invitación o de recuperación.
import { supabase } from '../supabase.js';

// ---------- Ojo para mostrar u ocultar la contraseña ----------
const OJO_ABIERTO = 'M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z';
const OJO_CERRADO = 'M17.9 17.9A10.4 10.4 0 0 1 12 19c-7 0-11-7-11-7a18.5 18.5 0 0 1 5.1-5.9 M9.9 4.2A9.7 9.7 0 0 1 12 4c7 0 11 7 11 7a18.4 18.4 0 0 1-2.2 3.2 M14.1 14.1a3 3 0 1 1-4.2-4.2 M1 1l22 22';

function iconoOjo(ruta) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const trazo = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  trazo.setAttribute('d', ruta);
  svg.append(trazo);
  return svg;
}

export function agregarOjos(raiz = document) {
  raiz.querySelectorAll('input[type="password"]:not([data-con-ojo])').forEach((entrada) => {
    entrada.dataset.conOjo = 'si';
    const envoltura = document.createElement('div');
    envoltura.className = 'clave-con-ojo';
    entrada.replaceWith(envoltura);
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'clave-ojo';
    boton.setAttribute('aria-controls', entrada.id);
    const pintar = (visible) => {
      boton.setAttribute('aria-pressed', String(visible));
      boton.setAttribute('aria-label', visible ? 'Ocultar contraseña' : 'Mostrar contraseña');
      boton.title = visible ? 'Ocultar contraseña' : 'Mostrar contraseña';
      boton.replaceChildren(iconoOjo(visible ? OJO_CERRADO : OJO_ABIERTO));
    };
    boton.addEventListener('click', () => {
      const visible = entrada.type === 'password';
      entrada.type = visible ? 'text' : 'password';
      pintar(visible);
      entrada.focus();
    });
    // Al enviar el formulario la contraseña vuelve a ocultarse
    entrada.form?.addEventListener('submit', () => { entrada.type = 'password'; pintar(false); });
    pintar(false);
    envoltura.append(entrada, boton);
  });
}

// ---------- Enlaces que llegan por correo ----------
// Se lee al cargar, antes de que Supabase limpie la dirección.
const fragmento = new URLSearchParams(location.hash.slice(1));
const consulta = new URLSearchParams(location.search);
export const enlace = {
  tipo: fragmento.get('type') ?? consulta.get('type'),                     // invite | recovery | signup
  error: fragmento.get('error_code') ?? consulta.get('error_code'),         // otp_expired, etc.
};
export const vieneDeEnlaceDeClave = enlace.tipo === 'invite' || enlace.tipo === 'recovery';

export function limpiarDireccion() {
  history.replaceState(null, '', location.pathname);
}

export function mensajeErrorEnlace() {
  if (!enlace.error) return '';
  return enlace.error === 'otp_expired'
    ? 'El enlace del correo ya venció o ya se usó. Pide uno nuevo con «¿Olvidaste tu contraseña?».'
    : 'El enlace del correo no es válido. Pide uno nuevo con «¿Olvidaste tu contraseña?».';
}

// ---------- Olvidé mi contraseña ----------
export async function pedirEnlace(correo) {
  const { error } = await supabase.auth.resetPasswordForEmail(correo, { redirectTo: `${location.origin}/admin/` });
  if (error?.code === 'over_email_send_rate_limit' || error?.status === 429) {
    return { ok: false, texto: 'Ya se enviaron varios correos seguidos. Espera unos minutos e intenta de nuevo.' };
  }
  if (error) console.error('No se pudo pedir el enlace:', error.code, error.status);
  // Mismo mensaje exista o no el correo: así nadie puede averiguar quién tiene cuenta
  return { ok: true, texto: 'Si ese correo tiene acceso al panel, te llegará un enlace en unos minutos. Revisa también la carpeta de correo no deseado.' };
}

// ---------- Crear o cambiar la contraseña ----------
export async function guardarClave(clave, repetir) {
  if (clave.length < 8) return { ok: false, texto: 'La contraseña debe tener al menos 8 caracteres.' };
  if (clave !== repetir) return { ok: false, texto: 'Las dos contraseñas no coinciden.' };
  const { error } = await supabase.auth.updateUser({ password: clave });
  if (!error) return { ok: true, texto: 'Contraseña guardada.' };
  console.error('No se pudo guardar la contraseña:', error.code, error.status);
  const motivos = {
    same_password: 'La contraseña nueva debe ser distinta a la anterior.',
    weak_password: 'La contraseña es muy débil. Usa más caracteres, con letras y números.',
    session_not_found: 'El enlace ya no es válido. Pide uno nuevo con «¿Olvidaste tu contraseña?».',
  };
  return { ok: false, texto: motivos[error.code] ?? 'No se pudo guardar la contraseña. Intenta de nuevo.' };
}
