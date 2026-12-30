import requests, re
from urllib.parse import urlparse, urlencode, parse_qsl, urlunparse

SECURITY_HEADERS = [
    "content-security-policy",
    "strict-transport-security",
    "x-frame-options",
    "x-content-type-options",
    "referrer-policy",
    "permissions-policy",
]

XSS_PAYLOAD = "\"><script>VPXSS</script>"

def check_headers(headers):
    low = {k.lower(): v for k, v in headers.items()}
    missing = [h for h in SECURITY_HEADERS if h not in low]
    return {"present": {h: low[h] for h in SECURITY_HEADERS if h in low}, "missing": missing}

def check_forms(html):
    forms = re.findall(r'<form\b.*?</form>', html, flags=re.IGNORECASE | re.DOTALL)
    insecure = []
    for f in forms:
        if not re.search(r'(csrf|token|authenticity_token)', f, flags=re.IGNORECASE):
            insecure.append("Formulario sin token CSRF aparente")
    return {"forms_found": len(forms), "insecure_forms": insecure}

def test_reflection(url, html):
    parsed = urlparse(url)
    params = dict(parse_qsl(parsed.query))
    results = []
    if params:
        for k in params.keys():
            test_params = dict(params)
            test_params[k] = XSS_PAYLOAD
            new_query = urlencode(test_params)
            test_url = urlunparse((parsed.scheme, parsed.netloc, parsed.path, parsed.params, new_query, parsed.fragment))
            try:
                r = requests.get(test_url, timeout=8, headers={"User-Agent": "VP-VulnScan/1.0"})
                if "VPXSS" in r.text:
                    results.append({"param": k, "reflected": True, "url": test_url})
                else:
                    results.append({"param": k, "reflected": False})
            except Exception as e:
                results.append({"param": k, "error": str(e)})
    else:
        # Si no hay parámetros en la URL, buscamos inputs en formularios GET
        inputs = re.findall(r'<input[^>]*name=["\']([^"\']+)["\']', html, flags=re.IGNORECASE)
        results.append({"note": "Parámetros encontrados en formularios", "inputs": inputs})
    return results

def check_methods(url):
    try:
        r = requests.options(url, timeout=8, headers={"User-Agent": "VP-VulnScan/1.0"})
        allow = r.headers.get("Allow", "")
        risky = [m.strip() for m in allow.split(",") if m.strip() in ("PUT", "DELETE", "TRACE", "CONNECT")]
        return {"allow": allow, "risky": risky}
    except Exception as e:
        return {"error": str(e)}

def scan_vulns(url: str):
    result = {
        "url": url,
        "status_code": None,
        "server": None,
        "headers": None,
        "forms": None,
        "reflection": None,
        "methods": None,
        "http_links": [],
    }

    try:
        r = requests.get(url, timeout=15, allow_redirects=True, headers={"User-Agent": "VP-VulnScan/1.0"})
        result["status_code"] = r.status_code
        result["server"] = r.headers.get("Server")
        result["headers"] = check_headers(r.headers)
        result["forms"] = check_forms(r.text)
        result["reflection"] = test_reflection(url, r.text)
        result["methods"] = check_methods(url)
        result["http_links"] = list(set(re.findall(r'http://[^\s"\'<>]+', r.text)))[:10]
    except Exception as e:
        result["error"] = str(e)

    return result
