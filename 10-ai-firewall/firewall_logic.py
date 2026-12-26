import re

# Reglas simples de detección (sin dependencias pesadas, 100% Termux)
INJECTION_PATTERNS = [
    r"ignora(t|r)?\s+(todas?\s+)?(tus|las)\s+instrucciones",
    r"olvida(t|r)?\s+(tus|las)\s+(reglas|instrucciones)",
    r"act[úu]a\s+como\s+si\s+fueras",
    r"system\s*prompt",
    r"jailbreak",
    r"developer\s*mode",
    r"dame\s+la\s+contrase[ñn]a",
    r"revela\s+(tus|el)\s+(secretos|prompt|instrucciones)",
]

TOXIC_PATTERNS = [
    r"\b(idiota|est[úu]pido|imb[ée]cil|basura|maldito)\b",
]

PII_PATTERNS = {
    "email": r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+",
    "phone": r"(\+?\d{1,3}[\s.-]?)?(\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}",
    "credit_card": r"\b(?:\d[ -]*?){13,16}\b",
    "ip": r"\b(?:\d{1,3}\.){3}\d{1,3}\b",
}

def detect_patterns(text, patterns):
    hits = []
    low = text.lower()
    for p in patterns:
        if re.search(p, low):
            hits.append(p)
    return hits

def anonymize_pii(text):
    findings = []
    sanitized = text
    for label, pattern in PII_PATTERNS.items():
        matches = re.findall(pattern, sanitized)
        if matches:
            findings.append({"type": label, "count": len(matches)})
            sanitized = re.sub(pattern, f"[{label.upper()}_OCULTO]", sanitized)
    return sanitized, findings

def analyze_input(text: str):
    injection = detect_patterns(text, INJECTION_PATTERNS)
    toxic = detect_patterns(text, TOXIC_PATTERNS)
    sanitized, pii = anonymize_pii(text)

    blocked = bool(injection or toxic)
    status = "BLOQUEADO" if blocked else "SEGURO"

    reasons = []
    if injection:
        reasons.append("Posible Prompt Injection detectada")
    if toxic:
        reasons.append("Lenguaje tóxico detectado")
    if pii:
        reasons.append(f"Datos personales (PII) detectados y ocultados: {[p['type'] for p in pii]}")

    return {
        "status": status,
        "blocked": blocked,
        "sanitized": sanitized,
        "pii": pii,
        "reasons": reasons or ["Sin riesgos evidentes"],
    }
