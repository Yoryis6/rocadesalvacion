// Formularios públicos: oración, contacto y testimonios.
// Se validan en el navegador y se guardan en la base de datos de la iglesia (Supabase).
// La base de datos vuelve a validar todo (longitudes, autorización obligatoria): ver supabase/migraciones.
import { supabase } from './supabase.js';

const destinos = {
  oracion: {
    tabla: 'peticiones_oracion',
    datos: (f) => ({ nombre: f.get('nombre'), contacto: f.get('contacto') || null, peticion: f.get('peticion'), privada: f.get('privada') === 'on', autorizacion: f.get('autorizacion') === 'on' }),
    gracias: 'Gracias. Recibimos tu petición y nuestro equipo orará por ti esta semana.',
  },
  contacto: {
    tabla: 'mensajes_contacto',
    datos: (f) => ({ nombre: f.get('nombre'), correo: f.get('correo'), mensaje: f.get('mensaje'), autorizacion: f.get('autorizacion') === 'on' }),
    gracias: 'Gracias por escribirnos. Te responderemos pronto.',
  },
  testimonio: {
    tabla: 'testimonios',
    datos: (f) => ({ nombre: f.get('nombre').trim(), ministerio: f.get('ministerio') || null, cita: f.get('cita').trim(), autorizacion: f.get('autorizacion') === 'on' }),
    gracias: '¡Gloria a Dios! Recibimos tu testimonio. Lo publicaremos después de revisarlo.',
  },
};

export function iniciarFormularios() {
  document.querySelectorAll('form[data-formulario]').forEach((formulario) => {
    const estado = formulario.querySelector('.formulario__estado');
    const boton = formulario.querySelector('[type="submit"]');
    formulario.addEventListener('submit', async (e) => {
      e.preventDefault();
      estado.className = 'formulario__estado';
      if (!formulario.checkValidity()) {
        formulario.reportValidity();
        estado.classList.add('error');
        estado.textContent = 'Revisa los campos marcados.';
        return;
      }
      const destino = destinos[formulario.dataset.formulario];
      if (!supabase || !destino) {
        estado.classList.add('ok');
        estado.textContent = 'Gracias. El envío se activará cuando el sitio esté publicado.';
        formulario.reset();
        return;
      }
      boton.disabled = true;
      estado.textContent = 'Enviando…';
      const { error } = await supabase.from(destino.tabla).insert(destino.datos(new FormData(formulario)));
      boton.disabled = false;
      if (error) {
        console.error('No se pudo enviar el formulario:', destino.tabla, error);
        estado.classList.add('error');
        estado.textContent = 'No se pudo enviar. Intenta de nuevo en unos minutos.';
        return;
      }
      estado.classList.add('ok');
      estado.textContent = destino.gracias;
      formulario.reset();
    });
  });
}
