from flask import Flask, render_template

app = Flask(__name__)

PROJECTS = [
    {"name": "VP Repo Secrets", "desc": "Detección de secretos con Gitleaks + DeepSeek", "url": "http://127.0.0.1:5000"},
    {"name": "VP Sigma Generator", "desc": "Reglas Sigma MITRE ATT&CK con IA", "url": "http://127.0.0.1:5001"},
    {"name": "VP AI Firewall", "desc": "Filtro de prompt injection y PII", "url": "http://127.0.0.1:5002"},
    {"name": "VP Anti-Phishing", "desc": "Análisis defensivo con VirusTotal + DeepSeek", "url": "http://127.0.0.1:5003"},
    {"name": "VP LLM Red Team", "desc": "Evaluación de seguridad de chatbots con IA", "url": "http://127.0.0.1:5004"},
    {"name": "VP Reversing Lab", "desc": "Ingeniería inversa asistida por IA", "url": "http://127.0.0.1:5005"},
]

@app.route("/")
def index():
    return render_template("index.html", projects=PROJECTS)

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5006, debug=False)
