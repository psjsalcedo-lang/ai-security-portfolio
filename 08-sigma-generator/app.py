from flask import Flask, render_template, request, jsonify
from sigma_gen import generate_sigma

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/generate", methods=["POST"])
def api_generate():
    data = request.get_json()
    technique = data.get("technique", "").strip()
    description = data.get("description", "").strip()
    if not technique:
        return jsonify({"error": "Debes ingresar una técnica MITRE (ej. T1059.001)"}), 400
    return jsonify(generate_sigma(technique, description))

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5001, debug=False)
