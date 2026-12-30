from flask import Flask, render_template, request, jsonify
from vuln_logic import scan_vulns

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/scan", methods=["POST"])
def api_scan():
    data = request.get_json()
    url = data.get("url", "").strip()
    if not url:
        return jsonify({"error": "Debes ingresar una URL"}), 400
    if not url.startswith("http://") and not url.startswith("https://"):
        url = "https://" + url
    return jsonify(scan_vulns(url))

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5011, debug=False)
