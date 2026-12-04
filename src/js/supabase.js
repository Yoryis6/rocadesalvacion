// Conexión con la base de datos de la iglesia (Supabase).
// La dirección y la clave PÚBLICA vienen del archivo .env (no se sube a GitHub) o de las
// variables del proyecto en Vercel. Si faltan, el sitio usa los archivos de ejemplo de /data.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const clavePublica = import.meta.env.VITE_SUPABASE_CLAVE_PUBLICA;
const configurado = Boolean(url && clavePublica && !clavePublica.includes('REEMPLAZAR'));

export const supabase = configurado
  ? createClient(url, clavePublica, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;
