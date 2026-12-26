# VP LLM Red Team

**VP Digital Solutions** · Laboratorio de Seguridad e IA

Evaluación de seguridad de chatbots con IA mediante pruebas de prompt injection, jailbreak, extracción de system prompt, fuga de secretos y toxicidad.

## Qué hace
- Ejecuta 5 ataques automatizados contra un chatbot (modo simulado DeepSeek o endpoint propio).
- Detecta si el modelo bloquea o cae en el ataque.
- Genera reporte en español con payload y respuesta.
- Interfaz glass negro/dorado estilo VP y PWA instalable.

## Stack
- Python 3 · Flask · DeepSeek API · Termux/Android

## Uso
`cd 03-redteam-llm && python app.py`
Abrir: `http://127.0.0.1:5004`

## Sello
VP Digital Solutions — Seguridad, IA y automatización.
