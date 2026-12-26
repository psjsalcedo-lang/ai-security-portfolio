import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parents[1] / "shared"))
from llm import ask

def analyze_code(code: str):
    prompt = f"""Eres ingeniero inverso senior de VP Digital Solutions.
Analiza el siguiente fragmento de código decompilado o ensamblador y devuelve un reporte en español:

1. Resumen de qué hace la función.
2. Entradas y salidas probables.
3. Posibles vulnerabilidades, checks de licencia, validaciones o pistas de resolución.
4. Plan de análisis recomendado.

Código:
{code[:8000]}
"""
    reporte = ask(prompt, system="Eres experto en ingeniería inversa. Responde en español claro y estructurado.", max_tokens=2000)
    return {"reporte": reporte}
