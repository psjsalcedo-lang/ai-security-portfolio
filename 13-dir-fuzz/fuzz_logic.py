import requests
from urllib.parse import urlparse

# Wordlist pequeña y segura (sin saturar)
WORDLIST = [
    "admin", "login", "dashboard", "backup", "backup.zip", "config.php",
    ".git/HEAD", ".env", "robots.txt", "sitemap.xml", "wp-admin", "wp-login.php",
    "api", "v1", "v2", "test", "dev", "staging", "uploads", "files", "images",
    "css", "js", "assets", "static", "private", "secret", "db.sql", "dump.sql",
    "phpinfo.php", "server-status", ".htaccess", "console", "manage", "portal",
]

def fuzz_url(url: str):
    parsed = urlparse(url)
    base = f"{parsed.scheme}://{parsed.netloc}"
    results = []
    session = requests.Session()
    session.headers.update({"User-Agent": "VP-DirFuzz/1.0"})

    for path in WORDLIST:
        target = f"{base}/{path}"
        try:
            r = session.get(target, timeout=6, allow_redirects=False)
            if r.status_code in (200, 301, 302, 401, 403):
                results.append({
                    "path": "/" + path,
                    "status": r.status_code,
                    "size": len(r.content),
                    "location": r.headers.get("Location", "")
                })
        except Exception:
            continue

    results.sort(key=lambda x: (x["status"], x["path"]))
    return {
        "url": url,
        "base": base,
        "wordlist_size": len(WORDLIST),
        "found": results,
        "total_found": len(results),
    }
