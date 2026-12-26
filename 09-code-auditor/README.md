# VP Repo Secrets

**VP Digital Solutions** · Laboratorio de Seguridad e IA

Detección automática de secretos y credenciales expuestas en repositorios, con reporte priorizado en español generado por IA.

## Stack
- Python 3 · Flask · Gitleaks · DeepSeek API · Termux/Android

## Uso
- Ejecutar: `python app.py`
- Abrir en Chrome: `http://127.0.0.1:5000`

## Notas
- Semgrep no está soportado en Termux/Android.
- Carpetas temporales en ~ porque /tmp no es escribible en Android.
- Íconos PWA oficiales del Brand Kit de VP Digital Solutions.
