# Caso: Demo NodeGoat — Auditoría de secretos
**Cliente:** Demo interna (OWASP NodeGoat)  
**Fecha:** 2026-12-26  
**Herramienta VP usada:** VP Repo Secrets  
**Analista:** VP Digital Solutions

## 1. Contexto
Prueba interna para validar la herramienta VP Repo Secrets sobre un repositorio público con secretos expuestos (OWASP NodeGoat).

## 2. Alcance y autorización
- Sistema analizado: https://github.com/OWASP/NodeGoat
- Autorización: No aplica (repositorio público de práctica)
- Fecha de análisis: 2026-12-26

## 3. Metodología
1. Ejecución de VP Repo Secrets sobre el repositorio.
2. Escaneo con Gitleaks (`--no-git`).
3. Análisis de hallazgos con DeepSeek.
4. Revisión y priorización manual.
5. Generación del reporte.

## 4. Hallazgos principales
| # | Hallazgo | Severidad | Evidencia | Recomendación |
|---|----------|-----------|-----------|---------------|
| 1 | Clave privada RSA expuesta | Crítica | artifacts/cert/server.key | Rotar clave y eliminar del repo |
| 2 | API key duplicada en configuración | Alta | Archivos de configuración | Rotar clave y usar gestor de secretos |

## 5. Evidencia
- Capturas en `capturas/`
- Reporte original en `reporte.md` (generado por la app)

## 6. Recomendaciones
- Prioridad 1: Rotar inmediatamente las claves expuestas.
- Prioridad 2: Añadir escaneo de secretos al pipeline CI/CD.
- Buenas prácticas: Usar un gestor de secretos (Vault, AWS Secrets Manager, etc.).

## 7. Conclusión
El repositorio contiene secretos expuestos en claro. Aunque es un entorno de práctica, el hallazgo confirma la eficacia de VP Repo Secrets para detectar credenciales antes de que lleguen a producción.

## 8. Anexos
- Logs y comandos ejecutados durante el análisis.

## Anexo: Reporte descargado desde la app
- [reporte-app.md](reporte-app.md)
