from flask import Flask, render_template, request, jsonify
from reversing_logic import analyze_code

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/analyze", methods=["POST"])
def api_analyze():
    data = request.get_json()
    code = data.get("code", "").strip()
    if not code:
        return jsonify({"error": "Debes pegar código decompilado o ensamblador"}), 400
    return jsonify(analyze_code(code))

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5005, debug=False)
