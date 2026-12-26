from flask import Flask, render_template, request, jsonify
from phishing_logic import analyze_email

app = Flask(__name__)

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/analyze", methods=["POST"])
def api_analyze():
    data = request.get_json()
    email_text = data.get("email", "").strip()
    if not email_text:
        return jsonify({"error": "Debes pegar el correo sospechoso"}), 400
    return jsonify(analyze_email(email_text))

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5003, debug=False)
