// Fotos del panel: se reducen en el navegador antes de subir (máximo 1600 px y formato WebP),
// así una foto de celular de 5 MB queda en unos 200 a 400 KB y la página carga rápido.
import { supabase } from '../supabase.js';

const LADO_MAXIMO = 1600;
const CARPETA = 'imagenes';

export async function reducirImagen(archivo) {
  if (!archivo.type.startsWith('image/')) throw new Error('El archivo no es una imagen.');
  const mapa = await createImageBitmap(archivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(mapa.width, mapa.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(mapa.width * escala);
  lienzo.height = Math.round(mapa.height * escala);
  lienzo.getContext('2d').drawImage(mapa, 0, 0, lienzo.width, lienzo.height);
  mapa.close?.();
  const comoBlob = (tipo, calidad) => new Promise((ok) => lienzo.toBlob(ok, tipo, calidad));
  let blob = await comoBlob('image/webp', 0.82);
  if (!blob || blob.type !== 'image/webp') blob = await comoBlob('image/jpeg', 0.85); // navegadores sin WebP
  return blob;
}

export async function subirImagen(archivo, subcarpeta) {
  const blob = await reducirImagen(archivo);
  const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const ruta = `${subcarpeta}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${extension}`;
  const { error } = await supabase.storage.from(CARPETA).upload(ruta, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from(CARPETA).getPublicUrl(ruta).data.publicUrl;
}

// Borra del almacenamiento una imagen subida por el panel (si la dirección es de nuestra carpeta)
export async function borrarImagen(urlPublica) {
  const marcador = `/storage/v1/object/public/${CARPETA}/`;
  const posicion = urlPublica?.indexOf(marcador) ?? -1;
  if (posicion < 0) return;
  const ruta = decodeURIComponent(urlPublica.slice(posicion + marcador.length));
  const { error } = await supabase.storage.from(CARPETA).remove([ruta]);
  if (error) console.error('No se pudo borrar la imagen anterior:', ruta, error);
}
