# Plan de mantenimiento: Iglesia Roca de Salvación

## 1. Ficha del sitio

| Parte | Dónde está |
|---|---|
| Dominio | [dominio], registrador [proveedor], vence [fecha] |
| Código | https://github.com/Yoryis6/rocadesalvacion. Rama `main` = producción |
| Publicación | Vercel (carpeta compilada: `dist`) |
| Base de datos | Supabase (etapa del panel administrativo) |
| Responsable | [nombre y correo] |

## 2. Reglas

1. Cambios grandes nunca directo en `main`: rama → solicitud de cambio → revisión → unir.
2. Cada commit dice qué cambió y por qué.
3. Respaldo antes de cualquier cambio en la base de datos.
4. Claves solo en variables de entorno o secretos, nunca en el código.
5. Toda tabla lleva RLS (seguridad por filas).
6. Toda publicación debe poder revertirse a la anterior.

## 3. Proceso automático (`.github/workflows/mantenimiento.yml`)

- **En cada cambio:** HTML, enlaces rotos, que no se publiquen respaldos, claves ni documentos internos, seguridad del código (Semgrep), claves filtradas (Gitleaks), librerías vulnerables (Retire.js y npm).
- **Cada lunes o a mano:** rendimiento (mínimo 90 y 95 en `lighthouserc.json`), cabeceras de seguridad, HTTPS, security.txt, archivos privados descargables (respaldos, `.git`, `.env`), nota de Mozilla Observatory (rojo por debajo de A, aviso si no es A+), TLS, intrusión pasiva (OWASP ZAP), RLS de Supabase y respaldo cifrado.
- **Solo a mano:** intrusión activa (ataque simulado), mejor contra una **copia de pruebas** con `objetivo_activo` (si se deja vacía, ataca el sitio en vivo y avisa).
- **Auditoría:** resumen de todo. Si algo falla, se abre **una sola** incidencia en GitHub (etiqueta `auditoria`); las fallas siguientes se agregan como comentario y, cuando todo vuelve a pasar en `main`, se cierra sola.
- **Si faltan los secretos** `SUPABASE_DB_URL` o `RESPALDO_CLAVE`, la revisión de RLS y el respaldo **no se hacen** y el resumen lo avisa con ⚠️ (antes pasaban en verde sin hacer nada).

## 4. Configuración (una sola vez, PowerShell en la carpeta del proyecto)

```powershell
gh variable set SITIO_URL --body "https://rocadesalvacion.vercel.app"
gh variable set SITIO_PRIVADO --body "si"   # solo mientras los pastores revisan; al lanzar: gh variable delete SITIO_PRIVADO
gh secret set SUPABASE_DB_URL
gh secret set RESPALDO_CLAVE
gh workflow run "Mantenimiento automatico"
```

`SUPABASE_DB_URL` es la cadena **Session pooler** de Supabase (botón Connect). Si el sitio no tiene base de datos, omite los dos secretos.

## 5. Comandos del día a día

```powershell
gh workflow run "Mantenimiento automatico"
gh workflow run "Mantenimiento automatico" -f escaneo_activo=true -f objetivo_activo=https://direccion-de-la-copia
gh run list --workflow "Mantenimiento automatico" --limit 5
gh run view --web
gh issue list
gh run download --name respaldo-NUMERO
gpg -d respaldo.tar.gz.gpg > respaldo.tar.gz
```

## 6. Tareas manuales

| Frecuencia | Tarea |
|---|---|
| Semanal | Revisar y corregir las incidencias abiertas por la auditoría |
| Semanal | Revisar formularios, mensajes y registros nuevos |
| Mensual | Ataque simulado completo y limpieza de datos de prueba |
| Mensual | Unir las solicitudes de cambio de Dependabot |
| Mensual | Guardar un respaldo fuera de GitHub |
| Mensual | Autenticación en dos pasos activa en todas las cuentas |
| Trimestral | Pruebas manuales de intrusión (lista abajo) |
| Trimestral | Restaurar un respaldo en un proyecto de prueba |
| Trimestral | Revisar accesos y cambiar contraseñas críticas |
| Anual | Renovar dominio, fecha `Expires` de security.txt y textos legales |

### Pruebas manuales de intrusión

- [ ] Con la clave pública, desde la consola del navegador (F12), intentar leer datos de otro usuario.
- [ ] Escribir `<script>alert(1)</script>` en cada campo de formulario: debe verse como texto.
- [ ] Abrir páginas privadas sin iniciar sesión: no deben mostrar datos.
- [ ] Muchos intentos de inicio de sesión seguidos: deben bloquearse.
- [ ] Buscar en el código del navegador claves secretas (`service_role`, `sk_`, `secret`): no debe haber ninguna.
- [ ] Recuperar contraseña con un correo ajeno: no debe revelar si la cuenta existe.
- [ ] Cerrar sesión y pulsar «atrás»: no deben verse datos.
- [ ] Revisar Supabase → Advisors → Security y Performance.
- [ ] Pentesting manual paso a paso (control de acceso entre dos cuentas, manipulación de valores, sesión, CSRF, mensajes de error y archivos): `docs/pruebas-seguridad.md`, sección 5.

## 7. Bitácora

| Fecha | Tarea | Resultado | Acción tomada |
|---|---|---|---|
| 2026-12-09 | Revisión completa (GitHub y local) | Semgrep falló desde el 6/12 (3 ejecuciones y 3 incidencias): `Object.assign` sobre datos leídos con `JSON.parse` en `vite.config.js`. RLS y respaldo no corren: faltan los secretos. Lo demás bien: HTML, enlaces, claves filtradas, librerías (0 vulnerabilidades), 71 pruebas de regresión, Lighthouse 98–100 | Se arregló `vite.config.js` (objeto nuevo y dirección del sitio validada); el flujo avisa cuando faltan secretos y usa una sola incidencia que se cierra sola |
| 2026-12-09 | Secretos de Supabase creados; nueva revisión | Las 49 pruebas de permisos OK, todas las tablas con RLS, respaldo cifrado generado. Avisos: la herramienta de respaldo usaba una opción que desaparece en su versión 4; «textos.leer textos» salía como política abierta (es intencional) | Herramienta de Supabase fijada en 3.5.0 con `--remote`; la política de textos queda como excepción conocida |
| 2026-12-09 | Publicación de prueba en Vercel | https://rocadesalvacion.vercel.app en línea con datos de Supabase; cabeceras de seguridad bien; `noindex` activo. Consola: aviso de la CSP por `upgrade-insecure-requests` en modo informe; `security.txt` tenía TU_CORREO y TU_DOMINIO | Se quitó esa directiva del modo informe; `security.txt` se crea al compilar con la dirección real; Lighthouse semanal con reglas de revisión mientras el sitio es privado |
