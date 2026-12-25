# 09 — AI Code Auditor

Auditor de código con IA que detecta secretos expuestos con **Gitleaks** y genera un reporte priorizado en español usando **DeepSeek**.

## Características
- Escaneo de secretos con Gitleaks (`--no-git`, compatible con Termux/Android).
- Reporte en español con severidad, explicación del riesgo y parche sugerido.
- Interfaz web local glass negro/dorado metálico.
- Acepta URL de repositorio GitHub o ruta local del teléfono.

## Stack
- Python 3 · Flask · OpenAI SDK (DeepSeek API) · Gitleaks · Termux

## Requisitos
- Termux (Android) o Linux
- Python 3.11+
- Gitleaks (`pkg install gitleaks`)
- API Key de DeepSeek

## Instalación
```bash
pkg install python git gitleaks -y
python -m venv venv
source venv/bin/activate
pip install openai flask python-dotenv

