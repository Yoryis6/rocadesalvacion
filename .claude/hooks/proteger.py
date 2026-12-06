"""Impide que Claude Code lea o edite a mano archivos delicados o que se generan solos.

Claude Code ejecuta este script antes de cada lectura o cambio de archivo (ver
.claude/settings.json) y le pasa por la entrada estándar un JSON con el nombre de la
herramienta y la ruta del archivo. Si la acción está prohibida, el script responde con el
código 2 y el motivo: Claude Code la cancela y le muestra el motivo a Claude para que lo
haga por el camino correcto.

Dos niveles de protección:
  1. SECRETOS (CUENTAS*.md y .env): no se pueden ni LEER ni CAMBIAR.
  2. PROTEGIDOS (dist/, logos/, los .docx y las migraciones ya aplicadas): se pueden leer,
     pero no cambiar a mano. Las migraciones aplicadas no se tocan: se crea una nueva.

Para proteger más archivos de un vistazo, completa las dos listas ARCHIVOS y PATRONES.
Las reglas fijas valen para este proyecto (ver CLAUDE.md, secciones 2.4 y 3.2).
"""
import json
import os
import re
import sys

# Herramientas de solo lectura (las demás que disparan el hook escriben el archivo).
HERRAMIENTAS_LECTURA = {"Read"}

# Archivos sueltos que no se editan a mano. Ejemplo:
#   "index.html": "Se arma solo; los textos van en el panel.",
ARCHIVOS = {
    # [PENDIENTE DE CONFIGURAR] agregar aquí archivos concretos si hace falta.
}

# Grupos de archivos que no se editan a mano (expresión regular sobre la ruta en minúsculas).
# Ejemplo: (r"src/parciales/.*\.html", "Son parciales compartidos; cámbialos con cuidado."),
PATRONES = [
    # [PENDIENTE DE CONFIGURAR]
]


def motivo_secreto(base):
    """Archivos que Claude no puede ni leer ni cambiar (contraseñas y claves)."""
    if base.startswith("cuentas") and base.endswith(".md"):
        return ("CUENTAS*.md es el archivo personal del usuario con cuentas y contraseñas. "
                "Claude nunca lo abre, lo lee, lo copia ni lo cambia (CLAUDE.md, 5/12/2026).")
    if base == ".env" or (base.startswith(".env.") and base != ".env.example"):
        return "Los archivos .env guardan claves: no se leen ni se cambian desde Claude."
    return None


def motivo_proteccion(rel_path, project_dir):
    """Archivos que se pueden leer pero no cambiar a mano."""
    name = rel_path.lower()
    base = os.path.basename(name)

    if name.startswith("dist/"):
        return "dist/ se genera en cada compilacion (npm run build): cambia el archivo original en src/ o en la raiz."
    if name.startswith("logos/"):
        return ("logos/ guarda los archivos originales del logo y no se publican. "
                "Las versiones optimizadas estan en public/img/.")
    if name.endswith(".docx"):
        return ("Los .docx son documentos internos de la iglesia (la propuesta para los pastores). "
                "No se modifican sin pedido del usuario.")
    if name.startswith("supabase/migraciones/") and os.path.exists(os.path.join(project_dir, rel_path)):
        return (f"{rel_path} ya existe y probablemente ya se aplico en la base de datos. "
                "No se cambia: crea una migracion nueva y suma su prueba en supabase/tests/permisos.sql.")
    if name in ARCHIVOS:
        return f"{rel_path}: {ARCHIVOS[name]}"
    for patron, motivo in PATRONES:
        if re.fullmatch(patron, name):
            return f"{rel_path}: {motivo}"
    return None


def reason_for(rel_path, project_dir, es_lectura):
    base = os.path.basename(rel_path.lower())

    secreto = motivo_secreto(base)
    if secreto:
        return secreto

    # Los secretos ya se bloquearon arriba. Lo demas solo se bloquea al CAMBIARLO.
    if es_lectura:
        return None

    return motivo_proteccion(rel_path, project_dir)


def main():
    try:
        # Se quita un posible BOM al inicio (algunos shells de Windows lo agregan).
        data = json.loads(sys.stdin.read().lstrip("﻿"))
    except ValueError:
        return 0
    tool_input = data.get("tool_input") or {}
    path = tool_input.get("file_path") or tool_input.get("notebook_path")
    if not path:
        return 0

    es_lectura = (data.get("tool_name") or "") in HERRAMIENTAS_LECTURA

    project_dir = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd()
    full = os.path.normpath(os.path.join(project_dir, path))
    rel_path = os.path.relpath(full, os.path.normpath(project_dir)).replace("\\", "/")
    if rel_path.startswith("../"):
        return 0  # Fuera del proyecto: no es asunto de esta regla.

    reason = reason_for(rel_path, project_dir, es_lectura)
    if reason:
        print("BLOQUEADO: " + reason, file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
