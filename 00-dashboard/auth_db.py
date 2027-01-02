import sqlite3
import os
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta

DB_PATH = os.path.join(os.path.dirname(__file__), "users.db")

def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_conn()
    c = conn.cursor()
    c.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT,
            password_hash TEXT NOT NULL,
            role TEXT DEFAULT 'user',
            approved INTEGER DEFAULT 0,
            reset_token TEXT,
            reset_expires TEXT,
            created_at TEXT
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS audit_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fecha TEXT NOT NULL,
            username TEXT,
            ip TEXT,
            action TEXT NOT NULL
        )
    """)
    try:
        c.execute("ALTER TABLE users ADD COLUMN approved INTEGER DEFAULT 0")
    except sqlite3.OperationalError:
        pass
    c.execute("UPDATE users SET approved = 1 WHERE role = 'admin'")
    conn.commit()
    conn.close()

def log_event(action, username=None, ip=None):
    conn = get_conn()
    conn.execute(
        "INSERT INTO audit_log (fecha, username, ip, action) VALUES (?, ?, ?, ?)",
        (datetime.now().isoformat(), username, ip, action)
    )
    conn.commit()
    conn.close()

def list_logs(limit=100):
    conn = get_conn()
    rows = conn.execute(
        "SELECT fecha, username, ip, action FROM audit_log ORDER BY id DESC LIMIT ?",
        (limit,)
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def create_user(username, password, email="", role="user"):
    conn = get_conn()
    try:
        approved = 1 if role == "admin" else 0
        conn.execute(
            "INSERT INTO users (username, email, password_hash, role, approved, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (username, email, generate_password_hash(password), role, approved, datetime.now().isoformat())
        )
        conn.commit()
        return True, None
    except sqlite3.IntegrityError:
        return False, "El usuario ya existe"
    except Exception as e:
        return False, str(e)
    finally:
        conn.close()

def verify_user(username, password):
    conn = get_conn()
    row = conn.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
    conn.close()
    if row and check_password_hash(row["password_hash"], password):
        return dict(row)
    return None

def list_users():
    conn = get_conn()
    rows = conn.execute("SELECT id, username, email, role, approved, created_at FROM users").fetchall()
    conn.close()
    return [dict(r) for r in rows]

def delete_user(username):
    conn = get_conn()
    conn.execute("DELETE FROM users WHERE username = ?", (username,))
    conn.commit()
    conn.close()

def generate_reset_token(username):
    conn = get_conn()
    row = conn.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
    if not row:
        conn.close()
        return None
    import secrets
    token = secrets.token_hex(16)
    expires = (datetime.now() + timedelta(minutes=30)).isoformat()
    conn.execute("UPDATE users SET reset_token = ?, reset_expires = ? WHERE username = ?", (token, expires, username))
    conn.commit()
    conn.close()
    return token

def reset_password_with_token(token, new_password):
    conn = get_conn()
    row = conn.execute("SELECT * FROM users WHERE reset_token = ?", (token,)).fetchone()
    if not row:
        conn.close()
        return False, "Token inválido"
    if datetime.fromisoformat(row["reset_expires"]) < datetime.now():
        conn.close()
        return False, "Token expirado"
    conn.execute(
        "UPDATE users SET password_hash = ?, reset_token = NULL, reset_expires = NULL WHERE id = ?",
        (generate_password_hash(new_password), row["id"])
    )
    conn.commit()
    conn.close()
    return True, None

def is_approved(username):
    conn = get_conn()
    row = conn.execute("SELECT approved FROM users WHERE username = ?", (username,)).fetchone()
    conn.close()
    return bool(row and row["approved"])

def approve_user(username):
    conn = get_conn()
    conn.execute("UPDATE users SET approved = 1 WHERE username = ?", (username,))
    conn.commit()
    conn.close()

def update_password(username, new_password):
    conn = get_conn()
    conn.execute(
        "UPDATE users SET password_hash = ? WHERE username = ?",
        (generate_password_hash(new_password), username)
    )
    conn.commit()
    conn.close()

def update_email(username, new_email):
    conn = get_conn()
    conn.execute(
        "UPDATE users SET email = ? WHERE username = ?",
        (new_email, username)
    )
    conn.commit()
    conn.close()

def get_user(username):
    conn = get_conn()
    row = conn.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
    conn.close()
    return dict(row) if row else None

# Inicializar DB al importar
init_db()
