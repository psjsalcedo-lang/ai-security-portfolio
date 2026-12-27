# VP Web Scanner

**VP Digital Solutions** · Laboratorio de Seguridad e IA

Análisis defensivo de páginas web (DAST ligero) ejecutable desde Android con Termux.

## Qué hace
- Analiza cabeceras de seguridad HTTP (CSP, HSTS, X-Frame-Options, etc.).
- Revisa cookies sin Secure/HttpOnly/SameSite.
- Comprueba certificado TLS/SSL (validez, expiración, protocolo).
- Detecta tecnologías básicas (servidor, frameworks).
- Comprueba rutas sensibles comunes (/.git/HEAD, /.env, robots.txt, sitemap.xml).
- Detecta enlaces HTTP inseguros y formularios.
- Genera informe en español exportable en .md y .txt.

## Uso
`cd 11-web-scanner && python app.py`
Abrir: `http://127.0.0.1:5008`

## Prueba legal
- https://public-firing-range.appspot.com
- http://testphp.vulnweb.com

## Sello
VP Digital Solutions — Seguridad, IA y automatización.
