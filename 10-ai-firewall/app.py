from flask import Flask, render_template, request, jsonify
from firewall_logic import analyze_input

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/analyze", methods=["POST"])
def api_analyze():
    data = request.get_json()
    text = data.get("text", "").strip()
    if not text:
        return jsonify({"error": "Debes ingresar un texto o prompt"}), 400
    return jsonify(analyze_input(text))

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5002, debug=False)
