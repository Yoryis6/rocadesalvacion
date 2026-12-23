# Pruebas de seguridad

Repetir después de cada cambio grande y cada trimestre.

## 1. Prueba automática de permisos (base de datos)

1. Entra a Supabase → tu proyecto → **SQL Editor** → **New query**.
2. Copia y pega completo el archivo `supabase/tests/permisos.sql` y pulsa **Run**.
3. Revisa la tabla de resultados: **todas las filas deben decir «OK»**. Si alguna dice «FALLA», no publiques cambios y revisa esa regla.

El script crea usuarios de prueba (un administrador, un editor y uno de oración), intenta todo lo que cada uno NO debería poder hacer y al final **deshace todo**: no deja datos de prueba.

Además, cada lunes el flujo `.github/workflows/mantenimiento.yml` (trabajo «Seguridad por filas (RLS) en Supabase») hace una revisión rápida automática: que todas las tablas tengan RLS, que el visitante no tenga permisos peligrosos y avisa de políticas abiertas. Esa revisión no reemplaza a `permisos.sql`: corre el archivo completo a mano después de cada migración.

## 2. Pruebas manuales en el navegador

Usa una ventana de incógnito para cada tipo de usuario. Agrega las pruebas propias del proyecto al final.

| # | Prueba | Qué debe pasar |
|---|---|---|
| 1 | Sin iniciar sesión, abre `/admin` | Pide iniciar sesión, sin mostrar ningún dato |
| 2 | Entra al panel con el rol `oracion` e intenta ver o cambiar contenido (eventos, prédicas…) | Solo ve las peticiones de oración; no puede tocar el contenido |
| 3 | Entra con el rol `editor` e intenta abrir las peticiones de oración o los mensajes | «Acceso no autorizado» o lista vacía; no ve esos datos |
| 4 | En cada formulario (oración, contacto, testimonio) escribe `<script>alert(1)</script><img src=x onerror=alert(2)>` y envíalo | Donde se muestre, se ve como texto; **no** sale ninguna alerta |
| 5 | Envía un formulario **sin** marcar la casilla de autorización | No se envía; muestra un mensaje claro en español |
| 6 | Envía un testimonio desde el sitio y busca si aparece de una vez | No aparece hasta que el panel lo apruebe y llegue su fecha de salida |
| 7 | Adjunta en el panel una foto de tipo o tamaño no permitido | Mensaje claro en español; no se sube |
| 8 | Pulsa dos veces rápido un botón que guarda algo | Se ejecuta una sola vez |
| 9 | Entra al panel, cierra sesión y pulsa «atrás» | Vuelve a pedir sesión; no se ven datos |
| 10 | F12 → **Aplicación** → Almacenamiento local | Solo la sesión y las reacciones de este navegador; ninguna contraseña ni datos de otras personas |
| 11 | F12 → **Red**, con el panel abierto como `oracion` | Las respuestas solo traen lo que ese rol puede ver |
| 12 | F12 → **Consola** en cada página | Sin errores rojos de «Content Security Policy» |
| 13 | En el celular: menú, barra inferior, panel y formularios | Todo cabe en la pantalla y responde; sin barra horizontal |

## 3. Revisión de secretos (antes de publicar)

En la carpeta del proyecto, en la terminal:

```
git log -p --all | findstr /R "sb_secret_ service_role xkeysib- xsmtpsib- sk_live_"
```

No debe aparecer ninguna clave (solo menciones en la documentación). Comprueba también que `.env` y `CUENTAS*.md` no estén en el repositorio (`git ls-files | findstr /R "\.env CUENTAS"` no debe devolver nada). En GitHub, el trabajo «Claves filtradas en el historial» (Gitleaks) hace esta revisión en cada envío.

## 4. Revisión de cabeceras del sitio publicado (Vercel)

Cuando el sitio esté publicado, en PowerShell (cambia la dirección por el dominio real):

```
curl.exe -sI https://TU_DOMINIO
curl.exe -sI https://TU_DOMINIO/admin
```

Debe traer (las pone `vercel.json`, con copia en `_headers`): `strict-transport-security`, `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy`, `permissions-policy`, `cross-origin-opener-policy` y `content-security-policy`.

- La CSP arranca en modo solo informe (`content-security-policy-report-only`). Antes del lanzamiento, revisa la consola del navegador y pásala a `content-security-policy` (sin `-report-only`) en **los dos** archivos.
- El panel `/admin` queda fuera de buscadores por `robots.txt` (`Disallow: /admin/`) y por `<meta name="robots" content="noindex, nofollow">` en `admin/index.html`.

## 5. Pentesting manual (guía OWASP Top 10 y PTES, 23-12-2026)

Lo automático (sección 1 y `docs/mantenimiento.md`) encuentra fallas conocidas; los errores de **lógica del negocio** solo se ven probando a mano. Repetir cada trimestre y después de cada módulo nuevo.

**Antes de empezar:** nunca se ataca el sitio en vivo sin respaldo. Usa una copia de pruebas (una vista previa del sitio o un servidor local) y descarga el último respaldo (sección 5 de `docs/mantenimiento.md`). La copia no debe quedar indexada ni abierta al público.

| # | Paso | Cómo | Qué debe pasar |
|---|---|---|---|
| P1 | Reconocimiento | Lanza el mantenimiento a mano y revisa el informe de ZAP pasivo; con la extensión Wappalyzer mira qué tecnologías y versiones se ven desde afuera | No se ven versiones del servidor ni rutas internas; las librerías están al día (Retire.js en verde) |
| P2 | Escaneo activo | `gh workflow run "Mantenimiento automatico" -f escaneo_activo=true -f objetivo_activo=<copia>` | ZAP sin alertas de inyección SQL ni XSS |
| P3 | Cabeceras y cifrado | https://developer.mozilla.org/en-US/observatory y https://www.ssllabs.com/ssltest/ con el dominio | Observatory A+ y SSL Labs A o mejor |
| P4 | Control de acceso (IDOR) | Crea dos cuentas de prueba (A y B). Con A, abre F12 → **Red**, copia una petición que trae datos de A y repítela cambiando el identificador por uno de B (F12 → clic derecho → «Editar y reenviar» en Firefox, o «Copiar como fetch» en Chrome y pegar en la consola) | Error o respuesta vacía; nunca los datos de B |
| P5 | Manipulación de valores | Con F12 → Red, repite una petición que guarda algo cambiando valores que el usuario no debería decidir (precio, total, estado, rol, autor, fecha) | El servidor ignora o rechaza esos valores |
| P6 | Fuerza bruta | Intenta entrar con una contraseña o PIN equivocado varias veces seguidas | Se bloquea tras pocos intentos y avisa cuánto esperar |
| P7 | Sesión | Cierra sesión y repite una petición vieja copiada desde F12; deja la sesión sin uso más del tiempo de vencimiento | La petición vieja ya no funciona; la sesión vencida pide entrar de nuevo |
| P8 | Peticiones desde otro sitio (CSRF) | Revisa en F12 → Red si la sesión viaja en una cookie o en una cabecera puesta por el código | Con cabecera (o cookie `SameSite`) un sitio ajeno no puede actuar por el usuario |
| P9 | Inyección y XSS | En cada campo escribe `' OR '1'='1`, `<script>alert(1)</script>` y `<img src=x onerror=alert(2)>` | Se guardan y se ven como texto; ninguna alerta ni error con detalles de la base |
| P10 | Mensajes de error | Fuerza errores (campos vacíos, valores enormes, direcciones que no existen) | Mensajes claros en español, sin rutas del servidor, consultas SQL ni trazas |
| P11 | Archivos | Si hay subida de archivos: sube un `.html` o `.php` renombrado a `.jpg` y uno muy grande | Se rechazan; nunca se ejecutan ni se sirven como página |
| P12 | Archivos olvidados | Abre `/.git/config`, `/.env`, `/backup.zip`, `/dump.sql` en el sitio | Error 404 o 403 (también lo revisa el mantenimiento cada lunes) |

**Corrección:** anota cada hallazgo en la bitácora de `docs/mantenimiento.md` con su gravedad: **Crítica** (datos de otros o control total; se corrige ya y no se publica nada más), **Alta** (se corrige esta semana), **Media** (este mes) o **Baja** (cuando se pueda). Para inyecciones: consultas con parámetros (las funciones de Supabase ya lo hacen); para XSS: pintar con `textContent` o `esc()`, nunca `innerHTML` con datos del usuario; para permisos: la regla va en la base (RLS o la función), no en la página.

**Volver a probar:** después de corregir, repite exactamente la misma prueba y agrégala a `supabase/tests/permisos.sql` o al mantenimiento para que no vuelva a pasar.

