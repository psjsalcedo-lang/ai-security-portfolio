import requests, ssl, socket, re, subprocess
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

def resolve_dns(host):
    try:
        return socket.gethostbyname_ex(host)
    except Exception as e:
        return {"error": str(e)}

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

def run_nmap(host):
    try:
        out = subprocess.run(
            ["nmap", "-Pn", "-p", "80,443,8080,8443", host],
            capture_output=True, text=True, timeout=30
        ).stdout
        return out.strip()
    except FileNotFoundError:
        return "nmap no instalado (opcional)"
    except Exception as e:
        return f"nmap error: {e}"

def recon_url(url: str):
    parsed = urlparse(url)
    host = parsed.hostname or ""
    result = {
        "url": url,
        "host": host,
        "dns": None,
        "status_code": None,
        "server": None,
        "technologies": [],
        "headers_present": {},
        "headers_missing": [],
        "tls": None,
        "nmap": None,
        "forms": 0,
        "http_links": [],
    }

    result["dns"] = resolve_dns(host)

    try:
        r = requests.get(url, timeout=15, allow_redirects=True, headers={"User-Agent": "VP-ReconWeb/1.0"})
        result["status_code"] = r.status_code
        result["server"] = r.headers.get("Server")

        low = {k.lower(): v for k, v in r.headers.items()}
        for h in SECURITY_HEADERS:
            if h in low:
                result["headers_present"][h] = low[h]
            else:
                result["headers_missing"].append(h)

        tech = []
        if result["server"]:
            tech.append(result["server"])
        if "x-powered-by" in low:
            tech.append(low["x-powered-by"])
        if "cloudflare" in (result["server"] or "").lower():
            tech.append("Cloudflare")
        if "wordpress" in r.text.lower():
            tech.append("WordPress")
        if "react" in r.text.lower():
            tech.append("React (posible)")
        result["technologies"] = sorted(set(tech))

        result["http_links"] = list(set(re.findall(r'http://[^\s"\'<>]+', r.text)))[:10]
        result["forms"] = len(re.findall(r'<form\b', r.text, flags=re.IGNORECASE))

        if parsed.scheme == "https":
            result["tls"] = check_tls(host)

        result["nmap"] = run_nmap(host)

    except Exception as e:
        result["error"] = str(e)

    return result
