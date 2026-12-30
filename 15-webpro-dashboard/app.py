from flask import Flask, render_template
import socket

app = Flask(__name__)

MODULES = [
    {"name": "VP Web Scanner", "desc": "DAST pasivo: cabeceras, TLS, cookies y rutas sensibles", "url": "http://127.0.0.1:5008", "port": 5008},
    {"name": "VP Recon Web", "desc": "DNS, TLS, cabeceras, nmap y tecnologías", "url": "http://127.0.0.1:5009", "port": 5009},
    {"name": "VP Dir Fuzz", "desc": "Enumeración de directorios y archivos comunes", "url": "http://127.0.0.1:5010", "port": 5010},
    {"name": "VP Vuln Scan", "desc": "Detección ligera de XSS, CSRF y métodos riesgosos", "url": "http://127.0.0.1:5011", "port": 5011},
]

def is_up(port):
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.5):
            return True
    except OSError:
        return False

@app.route("/")
def index():
    for m in MODULES:
        m["status"] = "on" if is_up(m["port"]) else "off"
    return render_template("index.html", modules=MODULES)

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5012, debug=False)
