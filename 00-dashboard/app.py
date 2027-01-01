from flask import Flask, render_template, jsonify, request
import socket
import os
import json
from datetime import datetime

app = Flask(__name__)

PROJECTS = [
    {"name": "VP Repo Secrets", "desc": "Detección de secretos con Gitleaks + DeepSeek", "url": "http://127.0.0.1:5000", "port": 5000},
    {"name": "VP Sigma Generator", "desc": "Reglas Sigma MITRE ATT&CK con IA", "url": "http://127.0.0.1:5001", "port": 5001},
    {"name": "VP AI Firewall", "desc": "Filtro de prompt injection y PII", "url": "http://127.0.0.1:5002", "port": 5002},
    {"name": "VP Anti-Phishing", "desc": "Análisis defensivo con VirusTotal + DeepSeek", "url": "http://127.0.0.1:5003", "port": 5003},
    {"name": "VP LLM Red Team", "desc": "Evaluación de seguridad de chatbots con IA", "url": "http://127.0.0.1:5004", "port": 5004},
    {"name": "VP Reversing Lab", "desc": "Ingeniería inversa asistida por IA", "url": "http://127.0.0.1:5005", "port": 5005},
    {"name": "VP Web Scanner", "desc": "DAST pasivo: cabeceras, TLS, cookies y rutas sensibles", "url": "http://127.0.0.1:5008", "port": 5008},
    {"name": "VP Recon Web", "desc": "DNS, TLS, cabeceras, nmap y tecnologías", "url": "http://127.0.0.1:5009", "port": 5009},
    {"name": "VP Dir Fuzz", "desc": "Enumeración de directorios y archivos comunes", "url": "http://127.0.0.1:5010", "port": 5010},
    {"name": "VP Vuln Scan", "desc": "Detección ligera de XSS, CSRF y métodos riesgosos", "url": "http://127.0.0.1:5011", "port": 5011},
    {"name": "VP Web Pro Dashboard", "desc": "Panel avanzado de la suite web", "url": "http://127.0.0.1:5012", "port": 5012},
]

COMERCIAL = {"name": "Página Comercial VP", "desc": "Suite de servicios y contacto para clientes", "url": "http://127.0.0.1:5007", "port": 5007}

WEB_PORTS = {5008, 5009, 5010, 5012}

def is_up(port):
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.5):
            return True
    except OSError:
        return False

@app.route("/")
def index():
    for p in PROJECTS:
        p["status"] = "on" if is_up(p["port"]) else "off"
    comercial = dict(COMERCIAL)
    comercial["status"] = "on" if is_up(comercial["port"]) else "off"
    web_projects = [p for p in PROJECTS if p["port"] in WEB_PORTS]
    ia_projects = [p for p in PROJECTS if p["port"] not in WEB_PORTS]
    return render_template("index.html", web_projects=web_projects, ia_projects=ia_projects, comercial=comercial)

@app.route("/api/status")
def api_status():
    all_projects = PROJECTS + [COMERCIAL]
    return jsonify({p["port"]: is_up(p["port"]) for p in all_projects})

@app.route("/api/contact", methods=["POST"])
def api_contact():
    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    message = (data.get("message") or "").strip()
    if not name or not email or not message:
        return jsonify({"ok": False, "error": "Faltan campos"}), 400
    path = os.path.expanduser("~/portfolio-ia/mensajes_contacto.jsonl")
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps({
            "fecha": datetime.now().isoformat(),
            "nombre": name,
            "email": email,
            "mensaje": message
        }, ensure_ascii=False) + "\n")
    return jsonify({"ok": True})

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5006, debug=False)
