from flask import Flask, render_template, request, jsonify
from auditor.scanner import audit_repo

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/audit", methods=["POST"])
def api_audit():
    data = request.get_json()
    target = data.get("target", "").strip()
    if not target:
        return jsonify({"error": "Debes ingresar una URL o ruta local"}), 400
    return jsonify(audit_repo(target))

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
