// Validación de formularios (oración y contacto).
// TODAVÍA NO ENVÍA: en la etapa del panel administrativo se conectará con Supabase.
export function iniciarFormularios() {
  document.querySelectorAll('form[data-formulario]').forEach((formulario) => {
    const estado = formulario.querySelector('.formulario__estado');
    formulario.addEventListener('submit', (e) => {
      e.preventDefault();
      estado.className = 'formulario__estado';
      if (!formulario.checkValidity()) {
        formulario.reportValidity();
        estado.classList.add('error');
        estado.textContent = 'Revisa los campos marcados.';
        return;
      }
      // REEMPLAZAR: aquí se enviarán los datos a Supabase.
      estado.classList.add('ok');
      estado.textContent = 'Gracias. El envío se activará cuando el sitio esté publicado.';
      formulario.reset();
    });
  });
}
