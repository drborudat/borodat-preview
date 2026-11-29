from pathlib import Path
import ast

source = Path("server.py").read_text(encoding="utf-8")

if "protect_admin_api" in source:
    raise SystemExit("Auth already exists. Stopping.")

imports = """
from datetime import timedelta
from flask import session
from werkzeug.security import check_password_hash
"""

if "from datetime import datetime" not in source:
    raise SystemExit("Datetime import not found.")

source = source.replace(
    "from datetime import datetime",
    "from datetime import datetime, timedelta",
    1
)

source = source.replace(
    "from flask import Flask, request, jsonify, send_from_directory",
    "from flask import Flask, request, jsonify, send_from_directory, session",
    1
)

source = source.replace(
    "from flask_cors import CORS",
    "from flask_cors import CORS\nfrom werkzeug.security import check_password_hash",
    1
)

old = "app = Flask(__name__)\nCORS(app)"
new = '''app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY")
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SECURE=True,
    SESSION_COOKIE_SAMESITE="Strict",
    PERMANENT_SESSION_LIFETIME=timedelta(hours=12)
)
CORS(app)'''

if source.count(old) != 1:
    raise SystemExit("Flask configuration marker mismatch.")

source = source.replace(old, new, 1)

db_marker = "        connection.commit()\n\n    finally:"
if source.count(db_marker) != 1:
    raise SystemExit("Database commit marker mismatch.")

db_code = '''
            cur.execute(
                "CREATE TABLE IF NOT EXISTS admin_users ("
                "username TEXT PRIMARY KEY, "
                "password_hash TEXT NOT NULL, "
                "role TEXT NOT NULL, "
                "created_at TEXT NOT NULL)"
            )

            admin_seeds = [
                (os.environ.get("MASTER_USERNAME"),
                 os.environ.get("MASTER_PASSWORD_HASH"), "master"),
                (os.environ.get("ADMIN2_USERNAME"),
                 os.environ.get("ADMIN2_PASSWORD_HASH"), "admin2")
            ]

            for username, password_hash, role in admin_seeds:
                if username and password_hash:
                    cur.execute(
                        "INSERT INTO admin_users "
                        "(username, password_hash, role, created_at) "
                        "VALUES (%s, %s, %s, %s) "
                        "ON CONFLICT (username) DO UPDATE SET "
                        "password_hash = EXCLUDED.password_hash, "
                        "role = EXCLUDED.role",
                        (username, password_hash, role,
                         datetime.utcnow().isoformat())
                    )

'''

source = source.replace(db_marker, db_code + db_marker, 1)

auth_code = '''

@app.before_request
def protect_admin_api():
    if not request.path.startswith("/api/admin/"):
        return None

    role = session.get("admin_role")

    if role == "master":
        return None

    if role == "admin2":
        path_parts = request.path.strip("/").split("/")
        if request.path == "/api/admin/products" and request.method == "POST":
            return None
        if (
            len(path_parts) == 4
            and path_parts[:3] == ["api", "admin", "products"]
            and request.method in ("PATCH", "DELETE")
        ):
            return None

        return jsonify({"success": False,
                        "error": "فقط بخش محصولات مجاز است."}), 403

    return jsonify({"success": False,
                    "error": "ابتدا وارد پنل شوید."}), 401


@app.route("/api/auth/login", methods=["POST"])
def admin_login():
    if not app.secret_key:
        return jsonify({"success": False,
                        "error": "تنظیمات امنیتی کامل نیست."}), 503

    data = request.get_json(silent=True) or {}
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))

    if not username or not password:
        return jsonify({"success": False,
                        "error": "نام کاربری و رمز را وارد کنید."}), 400

    try:
        with get_connection() as connection:
            with connection.cursor() as cur:
                cur.execute(
                    "SELECT username, password_hash, role "
                    "FROM admin_users WHERE username = %s",
                    (username,)
                )
                user = cur.fetchone()
    except Exception:
        app.logger.exception("Admin login database error")
        return jsonify({"success": False,
                        "error": "خطای پایگاه داده."}), 500

    if not user or not check_password_hash(user[1], password):
        return jsonify({"success": False,
                        "error": "نام کاربری یا رمز اشتباه است."}), 401

    if user[2] not in ("master", "admin2"):
        return jsonify({"success": False,
                        "error": "نقش نامعتبر است."}), 403

    session.clear()
    session.permanent = True
    session["admin_username"] = user[0]
    session["admin_role"] = user[2]

    return jsonify({"success": True,
                    "username": user[0], "role": user[2]})


@app.route("/api/auth/me", methods=["GET"])
def admin_me():
    if session.get("admin_role") not in ("master", "admin2"):
        return jsonify({"success": False,
                        "authenticated": False}), 401

    return jsonify({
        "success": True,
        "authenticated": True,
        "username": session.get("admin_username"),
        "role": session.get("admin_role")
    })


@app.route("/api/auth/logout", methods=["POST"])
def admin_logout():
    session.clear()
    return jsonify({"success": True})

'''

run_marker = 'if __name__ == "__main__":'
if run_marker in source:
    source = source.replace(run_marker, auth_code + "\n" + run_marker, 1)
else:
    source += auth_code

ast.parse(source)
Path("server.py.auth_candidate").write_text(source, encoding="utf-8")
print("BACKEND CANDIDATE SYNTAX OK")
print("Original server.py remains unchanged.")
