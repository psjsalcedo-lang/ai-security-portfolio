import re
import ssl
import socket
import subprocess
from urllib.parse import urlparse
from datetime import datetime

import requests

SECURITY_HEADERS = [
    "content-security-policy",
    "strict-transport-security",
    "x-frame-options",
    "x-content-type-options",
    "referrer-policy",
    "permissions-policy",
]

def resolve_dns(host):
    data = {"host": host, "ips": []}
    try:
        infos = socket.getaddrinfo(host, None)
        ips = sorted({i[4][0] for i in infos if i[4]})
        data["ips"] = ips
    except Exception as e:
        data["error"] = str(e)
    return data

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
            ["nmap", "-F", host],
            capture_output=True, text=True, timeout=60
        )
        return out.stdout[:3000]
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
        "forms_detail": [],
        "http_links": [],
    }

    result["dns"] = resolve_dns(host)

    try:
        r = requests.get(url, timeout=15, allow_redirects=True, headers={"User-Agent": "Mozilla/5.0"})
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

        # Formularios detallados
        form_blocks = re.findall(r'<form\b.*?</form>', r.text, flags=re.IGNORECASE | re.DOTALL)
        forms_detail = []
        for fb in form_blocks:
            action = re.search(r'action\s*=\s*["\']([^"\']*)["\']', fb, flags=re.IGNORECASE)
            method = re.search(r'method\s*=\s*["\']([^"\']*)["\']', fb, flags=re.IGNORECASE)
            inputs = re.findall(r'<input\b[^>]*>', fb, flags=re.IGNORECASE)
            forms_detail.append({
                "action": action.group(1) if action else "",
                "method": (method.group(1).upper() if method else "GET"),
                "inputs": inputs,
                "inputs_count": len(inputs)
            })
        result["forms"] = len(form_blocks)
        result["forms_detail"] = forms_detail

        if parsed.scheme == "https":
            result["tls"] = check_tls(host)

        result["nmap"] = run_nmap(host)

    except Exception as e:
        result["error"] = str(e)

    return result
