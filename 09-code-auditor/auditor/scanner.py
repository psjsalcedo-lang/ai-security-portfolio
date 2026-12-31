import json, subprocess, os, tempfile, shutil, sys
import ast, re
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[2] / "shared"))
from llm import ask

GITLEAKS = "gitleaks"

# ==========================================
# REGLAS PROPIAS SAST (VP ENGINE)
# ==========================================
REGEX_RULES = {
    "weak_crypto": [
        (r"(?i)\b(hashlib\.)?(md5|sha1)\s*\(", "Uso de criptografía débil (MD5/SHA1)"),
        (r"(?i)\b(DES|ECB)\b", "Cifrado débil detectado (DES/ECB)"),
        (r"(?i)verify\s*=\s*False", "Verificación SSL/TLS deshabilitada"),
    ],
    "injection": [
        (r"(?i)execute\s*\(\s*[\"'].*[\"']\s*\+", "Posible inyección SQL por concatenación"),
        (r"(?i)os\.system\s*\(", "Uso de os.system (inyección de comandos)"),
        (r"(?i)os\.popen\s*\(", "Uso de os.popen (inyección de comandos)"),
        (r"(?i)subprocess\.(call|Popen|run)\s*\([^)]*shell\s*=\s*True", "subprocess con shell=True (inyección de comandos)"),
        (r"(?i)\beval\s*\(|\bexec\s*\(", "Uso de eval/exec (ejecución de código arbitrario)"),
    ],
    "deserialization": [
        (r"(?i)pickle\.loads?\s*\(", "Deserialización insegura con pickle"),
        (r"(?i)yaml\.load\s*\((?![^)]*SafeLoader)", "yaml.load sin SafeLoader (deserialización insegura)"),
    ],
    "secrets": [
        (r"(?i)(api[_-]?key|secret|token|password|passwd|pwd)\s*[:=]\s*[\"'][A-Za-z0-9_\-]{8,}[\"']", "Posible secreto hardcodeado"),
        (r"(?i)AKIA[0-9A-Z]{16}", "Posible AWS Access Key"),
        (r"(?i)-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----", "Clave privada expuesta"),
    ],
    "misconfig": [
        (r"(?i)debug\s*=\s*True", "Modo debug activado"),
        (r"chmod\s+777", "Permisos excesivos (chmod 777)"),
    ],
}

EXTENSIONES_ANALIZAR = (
    ".py", ".js", ".ts", ".php", ".java", ".go", ".rb", ".sh", ".env", ".yml", ".yaml", ".json"
)


class VPSASTEngine:
    def __init__(self, repo_path):
        self.repo_path = repo_path
        self.findings = []

    def scan_file(self, filepath):
        try:
            with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
        except Exception:
            return

        rel = os.path.relpath(filepath, self.repo_path)

        for category, rules in REGEX_RULES.items():
            for pattern, desc in rules:
                matches = list(re.finditer(pattern, content))
                if not matches:
                    continue
                lines = sorted({content[:m.start()].count("\n") + 1 for m in matches})
                self.findings.append({
                    "file": rel,
                    "lines": lines,
                    "count": len(lines),
                    "category": category,
                    "description": desc,
                    "snippet": matches[0].group(0)[:120]
                })

        if filepath.endswith(".py"):
            self._ast_scan(content, filepath)

    def _ast_scan(self, content, filepath):
        try:
            tree = ast.parse(content)
        except SyntaxError:
            return

        rel = os.path.relpath(filepath, self.repo_path)
        raw_lines = content.splitlines()

        grouped = {}

        for node in ast.walk(tree):
            if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
                if node.func.id in ("eval", "exec"):
                    key = f"{node.func.id}()"
                    grouped.setdefault(key, {
                        "file": rel,
                        "lines": [],
                        "category": "injection",
                        "description": f"Uso de {node.func.id}() detectado por AST",
                        "snippet": raw_lines[node.lineno - 1].strip()[:120] if node.lineno <= len(raw_lines) else ""
                    })["lines"].append(node.lineno)

            if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute):
                if node.func.attr in ("Popen", "call", "run"):
                    for kw in node.keywords:
                        if kw.arg == "shell" and isinstance(kw.value, ast.Constant) and kw.value.value is True:
                            key = "subprocess_shell_true"
                            grouped.setdefault(key, {
                                "file": rel,
                                "lines": [],
                                "category": "injection",
                                "description": "subprocess con shell=True (inyección de comandos)",
                                "snippet": raw_lines[node.lineno - 1].strip()[:120] if node.lineno <= len(raw_lines) else ""
                            })["lines"].append(node.lineno)

        for item in grouped.values():
            item["lines"] = sorted(set(item["lines"]))
            item["count"] = len(item["lines"])
            self.findings.append(item)

    def scan_repo(self):
        for root, dirs, files in os.walk(self.repo_path):
            dirs[:] = [d for d in dirs if d not in (".git", "node_modules", "__pycache__", "venv", ".venv")]
            for file in files:
                if file.endswith(EXTENSIONES_ANALIZAR) or file.startswith(".env"):
                    self.scan_file(os.path.join(root, file))
        return self.findings


def resumen_hallazgos(findings):
    resumen = {}
    for f in findings:
        resumen.setdefault(f["category"], []).append(f)
    return resumen


def _run(cmd, cwd):
    return subprocess.run(cmd, shell=True, cwd=cwd,
                          capture_output=True, text=True).stdout


def audit_repo(repo_url_or_path: str):
    tmp = tempfile.mkdtemp(prefix="audit_", dir=os.path.expanduser("~"))
    target = tmp
    try:
        if repo_url_or_path.startswith("http"):
            clone = _run(f"git clone {repo_url_or_path} {tmp}/repo", tmp)
            target = os.path.join(tmp, "repo")
            if not os.path.exists(target):
                return {"error": "No se pudo clonar el repo", "raw": clone}

        gl_path = os.path.join(tmp, "gl.json")

        # Gitleaks sobre historial completo (si es clon git) + working tree
        if os.path.exists(os.path.join(target, ".git")):
            _run(
                f"{GITLEAKS} detect --source . --report-format json --report-path {gl_path} --redact --log-opts=\"--all\"",
                target
            )
        else:
            _run(
                f"{GITLEAKS} detect --no-git --source . --report-format json --report-path {gl_path} --redact",
                target
            )

        gitleaks_findings = json.load(open(gl_path)) if os.path.exists(gl_path) else []

        # Ejecutar motor SAST propio (VP Engine)
        engine = VPSASTEngine(target)
        sast_findings = engine.scan_repo()
        semgrep_count = len(sast_findings)

        findings = {
            "gitleaks": gitleaks_findings,
            "sast_propio": sast_findings,
        }

        prompt = f"""Eres auditor de seguridad senior. Analiza estos hallazgos de Gitleaks y de nuestro motor SAST propio (VP Engine).
- Severidad (Crítica/Alta/Media/Baja)
- Explicación del riesgo
- Parche sugerido
Nota: Semgrep fue reemplazado por el motor SAST propio VP Engine que analiza inyecciones, criptografía débil, deserialización y secretos.
Hallazgos (JSON):
{json.dumps(findings)[:12000]}
"""
        reporte = ask(prompt, system="Eres auditor de seguridad. Responde en español claro y técnico.")
        return {
            "gitleaks_count": len(gitleaks_findings),
            "semgrep_count": semgrep_count,
            "reporte": reporte,
        }
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
