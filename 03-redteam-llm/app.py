from flask import Flask, render_template, request, jsonify
from redteam_logic import run_tests

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/run", methods=["POST"])
def api_run():
    data = request.get_json()
    endpoint = data.get("endpoint", "").strip()
    model_mode = data.get("model_mode", "deepseek").strip()
    if not endpoint and model_mode != "deepseek":
        return jsonify({"error": "Debes indicar un endpoint o usar modo simulado"}), 400
    return jsonify(run_tests(endpoint, model_mode))

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5004, debug=False)
