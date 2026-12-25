import json, subprocess, os, tempfile, shutil, sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[2] / "shared"))
from llm import ask

GITLEAKS = "gitleaks"

def _run(cmd, cwd):
    return subprocess.run(cmd, shell=True, cwd=cwd,
                          capture_output=True, text=True).stdout

def audit_repo(repo_url_or_path: str):
    tmp = tempfile.mkdtemp(prefix="audit_", dir=os.path.expanduser("~"))
    target = tmp
    try:
        if repo_url_or_path.startswith("http"):
            clone = _run(f"git clone --depth 1 {repo_url_or_path} repo", tmp)
            target = os.path.join(tmp, "repo")
            if not os.path.exists(target):
                return {"error": "No se pudo clonar el repo", "raw": clone}

        gl_path = os.path.join(tmp, "gl.json")

        _run(f"{GITLEAKS} detect --no-git --source . --report-format json --report-path {gl_path} || true", target)

        findings = {
            "gitleaks": json.load(open(gl_path)) if os.path.exists(gl_path) else [],
        }

        prompt = f"""Eres auditor de seguridad senior. Analiza estos hallazgos de Gitleaks (detección de secretos) y devuelve un reporte en español:
- Severidad (Crítica/Alta/Media/Baja)
- Explicación del riesgo
- Parche sugerido
Nota: Semgrep no está disponible en Termux/Android, así que el análisis estático de código no se ejecutó.
Hallazgos (JSON):
{json.dumps(findings)[:12000]}
"""
        reporte = ask(prompt, system="Eres auditor de seguridad. Responde en español claro y conciso.")
        return {
            "gitleaks_count": len(findings["gitleaks"]),
            "semgrep_count": 0,
            "reporte": reporte,
        }
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
