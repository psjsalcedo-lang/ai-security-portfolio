from flask import Flask, render_template, jsonify, request, session, redirect, url_for
import socket
import os
import json
import secrets
import time
import auth_db
from datetime import datetime
from functools import wraps

app = Flask(__name__)
app.secret_key = os.environ.get("DASHBOARD_SECRET_KEY", secrets.token_hex(32))

PROJECTS = [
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

COMERCIAL = {"name": "Página Comercial VP", "desc": "Suite de servicios y contacto para clientes", "url": "http://127.0.0.1:5007", "port": 5007}

WEB_PORTS = {5008, 5009, 5010, 5012}

FAILED_ATTEMPTS = {}
MAX_ATTEMPTS = 5
WINDOW_SECONDS = 300

def is_rate_limited(ip):
    now = time.time()
    attempts = [t for t in FAILED_ATTEMPTS.get(ip, []) if now - t < WINDOW_SECONDS]
    FAILED_ATTEMPTS[ip] = attempts
    return len(attempts) >= MAX_ATTEMPTS

def record_failed_attempt(ip):
    now = time.time()
    attempts = [t for t in FAILED_ATTEMPTS.get(ip, []) if now - t < WINDOW_SECONDS]
    attempts.append(now)
    FAILED_ATTEMPTS[ip] = attempts

def is_up(port):
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.5):
            return True
    except OSError:
        return False

def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if not session.get("logged_in"):
            return redirect(url_for("login"))
        return f(*args, **kwargs)
    return wrapper

def admin_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if not session.get("logged_in") or session.get("role") != "admin":
            return redirect(url_for("login"))
        return f(*args, **kwargs)
    return wrapper

@app.route("/login", methods=["GET", "POST"])
def login():
    error = None
    ip = request.remote_addr or "unknown"
    blocked = is_rate_limited(ip)
    if request.method == "POST":
        if blocked:
            error = "Demasiados intentos fallidos. Intenta de nuevo en 5 minutos."
        else:
            user = request.form.get("user", "").strip()
            pwd = request.form.get("password", "").strip()
            db_user = auth_db.verify_user(user, pwd)
            if db_user:
                if not db_user.get("approved"):
                    error = "Tu cuenta está pendiente de aprobación por el administrador"
                else:
                    session["logged_in"] = True
                    session["username"] = db_user["username"]
                    session["role"] = db_user["role"]
                    auth_db.log_event("login_ok", db_user["username"], ip)
                    return redirect(url_for("index"))
            else:
                record_failed_attempt(ip)
                blocked = is_rate_limited(ip)
                auth_db.log_event("login_fail", user or "(vacío)", ip)
                error = "Usuario o contraseña incorrectos"
    return render_template("login.html", error=error, blocked=blocked)

@app.route("/register", methods=["GET", "POST"])
def register():
    error = None
    ok = False
    if request.method == "POST":
        user = request.form.get("user", "").strip()
        pwd = request.form.get("password", "").strip()
        email = request.form.get("email", "").strip()
        if not user or not pwd:
            error = "Usuario y contraseña son obligatorios"
        else:
            success, err = auth_db.create_user(user, pwd, email, "user")
            if success:
                auth_db.log_event("register", user, request.remote_addr or "unknown")
                ok = True
            else:
                error = err
    return render_template("register.html", error=error, ok=ok)

@app.route("/logout")
def logout():
    if session.get("username"):
        auth_db.log_event("logout", session.get("username"), request.remote_addr or "unknown")
    session.clear()
    return redirect(url_for("login"))

@app.route("/")
@login_required
def index():
    for p in PROJECTS:
        p["status"] = "on" if is_up(p["port"]) else "off"
    comercial = dict(COMERCIAL)
    comercial["status"] = "on" if is_up(comercial["port"]) else "off"
    web_projects = [p for p in PROJECTS if p["port"] in WEB_PORTS]
    ia_projects = [p for p in PROJECTS if p["port"] not in WEB_PORTS]
    return render_template("index.html", web_projects=web_projects, ia_projects=ia_projects, comercial=comercial)

@app.route("/profile", methods=["GET", "POST"])
@login_required
def profile():
    username = session.get("username")
    user = auth_db.get_user(username)
    error = None
    ok = False
    if request.method == "POST":
        action = request.form.get("action")
        if action == "password":
            current = request.form.get("current", "").strip()
            newpwd = request.form.get("newpwd", "").strip()
            if not auth_db.verify_user(username, current):
                error = "La contraseña actual es incorrecta"
            elif not newpwd:
                error = "La nueva contraseña no puede estar vacía"
            else:
                auth_db.update_password(username, newpwd)
                auth_db.log_event("profile_password", username, request.remote_addr or "unknown")
                ok = True
        elif action == "email":
            new_email = request.form.get("email", "").strip()
            auth_db.update_email(username, new_email)
            auth_db.log_event("profile_email", username, request.remote_addr or "unknown")
            ok = True
            user = auth_db.get_user(username)
    return render_template("profile.html", user=user, error=error, ok=ok)

@app.route("/api/status")
@login_required
def api_status():
    all_projects = PROJECTS + [COMERCIAL]
    return jsonify({p["port"]: is_up(p["port"]) for p in all_projects})

@app.route("/api/contact", methods=["POST"])
def api_contact():
    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    message = (data.get("message") or "").strip()
    if not name or not email or not message:
        return jsonify({"ok": False, "error": "Faltan campos"}), 400
    path = os.path.expanduser("~/portfolio-ia/mensajes_contacto.jsonl")
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps({
            "fecha": datetime.now().isoformat(),
            "nombre": name,
            "email": email,
            "mensaje": message
        }, ensure_ascii=False) + "\n")
    return jsonify({"ok": True})

@app.route("/admin")
@admin_required
def admin_panel():
    users = auth_db.list_users()
    logs = auth_db.list_logs(100)
    return render_template("admin.html", users=users, logs=logs)

@app.route("/admin/create", methods=["POST"])
@admin_required
def admin_create():
    username = request.form.get("username", "").strip()
    password = request.form.get("password", "").strip()
    email = request.form.get("email", "").strip()
    role = request.form.get("role", "user").strip()
    if username and password:
        auth_db.create_user(username, password, email, role)
        auth_db.log_event("admin_create", username, request.remote_addr or "unknown")
    return redirect(url_for("admin_panel"))

@app.route("/admin/approve/<username>", methods=["POST"])
@admin_required
def admin_approve(username):
    auth_db.approve_user(username)
    auth_db.log_event("admin_approve", username, request.remote_addr or "unknown")
    return redirect(url_for("admin_panel"))

@app.route("/admin/delete/<username>", methods=["POST"])
@admin_required
def admin_delete(username):
    if username != session.get("username"):
        auth_db.delete_user(username)
        auth_db.log_event("admin_delete", username, request.remote_addr or "unknown")
    return redirect(url_for("admin_panel"))

@app.route("/admin/reset/<username>")
@admin_required
def admin_reset(username):
    token = auth_db.generate_reset_token(username)
    auth_db.log_event("admin_reset", username, request.remote_addr or "unknown")
    return render_template("admin.html", users=auth_db.list_users(), logs=auth_db.list_logs(100), reset_token=token, reset_user=username)

@app.route("/forgot", methods=["GET", "POST"])
def forgot():
    token = None
    error = None
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        token = auth_db.generate_reset_token(username)
        if not token:
            error = "Usuario no encontrado"
        else:
            auth_db.log_event("forgot_token", username, request.remote_addr or "unknown")
    return render_template("forgot.html", token=token, error=error)

@app.route("/reset/<token>", methods=["GET", "POST"])
def reset(token):
    error = None
    ok = False
    if request.method == "POST":
        new_password = request.form.get("password", "").strip()
        if not new_password:
            error = "La contraseña no puede estar vacía"
        else:
            success, err = auth_db.reset_password_with_token(token, new_password)
            if success:
                auth_db.log_event("reset_password", None, request.remote_addr or "unknown")
                ok = True
            else:
                error = err
    return render_template("reset.html", token=token, error=error, ok=ok)

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5006, debug=False)
