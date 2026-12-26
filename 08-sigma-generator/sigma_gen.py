import sys, os
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parents[1] / "shared"))
from llm import ask

def generate_sigma(technique: str, description: str = ""):
    prompt = f"""Eres experto en detección y reglas Sigma (formato YAML estándar).
Genera una regla Sigma válida para la técnica MITRE ATT&CK {technique}.
Descripción adicional: {description or 'N/A'}

Requisitos:
- YAML válido, sin markdown.
- Campos: title, id (UUID), status (experimental), description, references, author, date, tags, logsource, detection (selection + condition), falsepositives, level.
- Nivel: critical/high/medium/low según impacto.
- Devuelve primero la regla YAML y luego una explicación breve en español.

Formato de salida exacto:
---YAML---
<regla>
---EXPLICACION---
<explicación en español>
"""
    raw = ask(prompt, system="Eres un ingeniero de detección senior. Responde en español.", max_tokens=2000)
    yaml_part = ""
    expl_part = ""
    if "---EXPLICACION---" in raw:
        yaml_part, expl_part = raw.split("---EXPLICACION---", 1)
        yaml_part = yaml_part.replace("---YAML---", "").strip()
        expl_part = expl_part.strip()
    else:
        yaml_part = raw.strip()
    return {"technique": technique, "yaml": yaml_part, "explicacion": expl_part}
