from pathlib import Path
from datetime import datetime
import shutil
import subprocess
import sys

server = Path("server.py")
page = Path("admin.html")
server_candidate = Path("server.py.auth_candidate")
page_candidate = Path("admin.html.auth_candidate")
js_check = Path("admin_auth_check.js")

required = [server, page, server_candidate, page_candidate, js_check]
for path in required:
    if not path.is_file():
        raise SystemExit(f"STOP: missing file: {path}")

server_code = server_candidate.read_text(encoding="utf-8")
page_code = page_candidate.read_text(encoding="utf-8")

compile(server_code, str(server_candidate), "exec")

if "protect_admin_api" not in server_code:
    raise SystemExit("STOP: backend authentication is missing")

if "/api/auth/login" not in server_code:
    raise SystemExit("STOP: login route is missing")

if 'id="adminLogin"' not in page_code:
    raise SystemExit("STOP: login form is missing")

if "initializeAdmin()" not in page_code:
    raise SystemExit("STOP: frontend initialization is missing")

result = subprocess.run(
    ["node", "--check", str(js_check)],
    capture_output=True,
    text=True
)
if result.returncode:
    print(result.stdout)
    print(result.stderr)
    raise SystemExit("STOP: JavaScript syntax check failed")

print("CANDIDATE BACKEND: OK")
print("CANDIDATE FRONTEND MARKERS: OK")
print("JAVASCRIPT SYNTAX: OK")
print("ORIGINAL FILES: NOT MODIFIED")
print()
print("This installer will replace server.py and admin.html")
print("only after you explicitly type INSTALL.")

if input("Type INSTALL to continue: ").strip() != "INSTALL":
    raise SystemExit("Cancelled. Original files remain unchanged.")

stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
backup_server = Path(f"server.py.backup_{stamp}")
backup_page = Path(f"admin.html.backup_{stamp}")

shutil.copy2(server, backup_server)
shutil.copy2(page, backup_page)

try:
    shutil.copy2(server_candidate, server)
    shutil.copy2(page_candidate, page)

    compile(server.read_text(encoding="utf-8"), str(server), "exec")

    result = subprocess.run(
        ["node", "--check", str(js_check)],
        capture_output=True,
        text=True
    )
    if result.returncode:
        raise RuntimeError(result.stderr or "JavaScript check failed")

except Exception:
    shutil.copy2(backup_server, server)
    shutil.copy2(backup_page, page)
    raise SystemExit("INSTALL FAILED. Original files restored from backups.")

print("INSTALL SUCCESSFUL")
print(f"Backend backup: {backup_server}")
print(f"Frontend backup: {backup_page}")
print("No Git push or deployment was performed.")
