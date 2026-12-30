from flask import Flask, render_template, jsonify
import socket

app = Flask(__name__)

PROJECTS = [
    {"name": "Página Comercial VP", "desc": "Suite de servicios y contacto para clientes", "url": "http://127.0.0.1:5007", "port": 5007},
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
    return render_template("index.html", projects=PROJECTS)

@app.route("/api/status")
def api_status():
    return jsonify({p["port"]: is_up(p["port"]) for p in PROJECTS})

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5006, debug=False)
