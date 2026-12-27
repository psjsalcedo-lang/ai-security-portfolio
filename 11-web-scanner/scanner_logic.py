import requests, ssl, socket, re
from urllib.parse import urlparse
from datetime import datetime

SECURITY_HEADERS = [
    "content-security-policy",
    "strict-transport-security",
    "x-frame-options",
    "x-content-type-options",
    "referrer-policy",
    "permissions-policy",
]

SENSITIVE_PATHS = [
    "/.git/HEAD",
    "/.env",
    "/robots.txt",
    "/sitemap.xml",
]

def check_tls(host):
    info = {"host": host, "valid": False, "expires": None, "protocol": None, "error": None}
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((host, 443), timeout=5) as sock:
            with ctx.wrap_socket(sock, server_hostname=host) as ssock:
                cert = ssock.getpeercert()
                info["valid"] = True
                info["protocol"] = ssock.version()
                if cert.get("notAfter"):
                    exp = datetime.strptime(cert["notAfter"], "%b %d %H:%M:%S %Y %Z")
                    info["expires"] = exp.strftime("%Y-%m-%d")
    except Exception as e:
        info["error"] = str(e)
    return info

def scan_url(url: str):
    parsed = urlparse(url)
    host = parsed.hostname or ""
    result = {
        "url": url,
        "status_code": None,
        "server": None,
        "technologies": [],
        "headers_missing": [],
        "headers_present": {},
        "cookies_insecure": [],
        "tls": None,
        "sensitive_paths": [],
        "http_links": [],
        "forms": 0,
        "redirects": False,
    }

    try:
        r = requests.get(url, timeout=15, allow_redirects=True, headers={"User-Agent": "VP-WebScanner/1.0"})
        result["status_code"] = r.status_code
        result["redirects"] = len(r.history) > 0
        result["server"] = r.headers.get("Server")

        # Cabeceras
        low_headers = {k.lower(): v for k, v in r.headers.items()}
        for h in SECURITY_HEADERS:
            if h in low_headers:
                result["headers_present"][h] = low_headers[h]
            else:
                result["headers_missing"].append(h)

        # Tecnologías básicas
        tech = []
        if result["server"]:
            tech.append(result["server"])
        if "x-powered-by" in low_headers:
            tech.append(low_headers["x-powered-by"])
        if "wordpress" in r.text.lower():
            tech.append("WordPress")
        if "drupal" in r.text.lower():
            tech.append("Drupal")
        if "react" in r.text.lower():
            tech.append("React (posible)")
        result["technologies"] = sorted(set(tech))

        # Cookies inseguras
        for c in r.cookies:
            issues = []
            if not c.secure:
                issues.append("sin Secure")
            if not c.has_nonstandard_attr("HttpOnly"):
                issues.append("sin HttpOnly")
            if issues:
                result["cookies_insecure"].append({"name": c.name, "issues": issues})

        # Enlaces http:// y formularios
        result["http_links"] = list(set(re.findall(r'http://[^\s"\'<>]+', r.text)))[:10]
        result["forms"] = len(re.findall(r'<form\b', r.text, flags=re.IGNORECASE))

        # Rutas sensibles (comprobación no intrusiva)
        base = f"{parsed.scheme}://{parsed.netloc}"
        for path in SENSITIVE_PATHS:
            try:
                rr = requests.get(base + path, timeout=8, allow_redirects=False)
                if rr.status_code == 200 and len(rr.text) > 0:
                    result["sensitive_paths"].append({"path": path, "status": rr.status_code, "size": len(rr.text)})
            except Exception:
                pass

        # TLS
        if parsed.scheme == "https":
            result["tls"] = check_tls(host)

    except Exception as e:
        result["error"] = str(e)

    return result
