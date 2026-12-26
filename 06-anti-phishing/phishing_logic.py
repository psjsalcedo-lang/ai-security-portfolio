import os, re, sys, requests
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parents[1] / "shared"))
from llm import ask

API_VT = os.getenv("VIRUSTOTAL_API_KEY")

def vt_url_report(url):
    if not API_VT:
        return {"url": url, "error": "VIRUSTOTAL_API_KEY no configurada"}
    try:
        r = requests.get("https://www.virustotal.com/api/v3/urls",
                         headers={"x-apikey": API_VT},
                         params={"url": url}, timeout=15).json()
        stats = r.get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
        return {"url": url, "stats": stats}
    except Exception as e:
        return {"url": url, "error": str(e)}

def vt_hash_report(h):
    if not API_VT:
        return {"hash": h, "error": "VIRUSTOTAL_API_KEY no configurada"}
    try:
        r = requests.get(f"https://www.virustotal.com/api/v3/files/{h}",
                         headers={"x-apikey": API_VT}, timeout=15).json()
        stats = r.get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
        return {"hash": h, "stats": stats}
    except Exception as e:
        return {"hash": h, "error": str(e)}

def analyze_email(email_text: str):
    urls = re.findall(r'https?://[^\s<>"\']+', email_text)
    hashes = re.findall(r'\b[a-fA-F0-9]{32,64}\b', email_text)

    report = {"urls": [], "hashes": []}
    for u in urls[:5]:
        report["urls"].append(vt_url_report(u))
    for h in hashes[:5]:
        report["hashes"].append(vt_hash_report(h))

    prompt = f"""Eres analista anti-phishing senior de VP Digital Solutions.
Con estos IOCs y resultados de VirusTotal, da un veredicto en español:
PHISHING / NO PHISHING / DUDOSO, con razones claras y recomendaciones.

IOCs:
{report}

Correo original:
{email_text[:3000]}
"""
    veredicto = ask(prompt, system="Eres analista anti-phishing. Responde en español claro y estructurado.", max_tokens=1500)

    return {
        "urls_found": len(urls),
        "hashes_found": len(hashes),
        "veredicto": veredicto,
        "iocs": report,
    }
