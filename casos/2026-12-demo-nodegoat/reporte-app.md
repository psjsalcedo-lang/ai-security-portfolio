# VP Repo Secrets — Informe de auditoría

- Fecha: 26/12/2026, 9:59:23 p.m.
- Objetivo: https://github.com/OWASP/NodeGoat
- Gitleaks: 3 · Semgrep: 0

## Reporte generado por IA

# Reporte de Auditoría de Seguridad — Hallazgos Gitleaks

**Fecha del análisis:** Sesión actual
**Herramienta ejecutada:** Gitleaks (detección de secretos)
**Cobertura:** Análisis estático de secretos en el repositorio
**Limitación conocida:** Semgrep no está disponible en Termux/Android, por lo que **no se ejecutó análisis estático de código (SAST)**. Los hallazgos aquí presentados cubren únicamente exposición de secretos y no reemplazan una revisión de vulnerabilidades lógicas, inyecciones, deserialización, etc.

---

## Resumen Ejecutivo

| # | Archivo | Regla | Severidad |
|---|---------|-------|-----------|
| 1 | `artifacts/cert/server.key` | private-key | **Crítica** |
| 2 | `config/env/test.js` | generic-api-key | **Alta** |
| 3 | `config/env/development.js` | generic-api-key | **Alta** |

**Total:** 1 Crítica, 2 Altas.

---

## Hallazgo 1 — Clave Privada RSA expuesta

**Archivo:** `artifacts/cert/server.key`
**Líneas:** 1–15 (clave PEM completa de 2048 bits)
**Regla:** `private-key`
**Severidad:** 🔴 **CRÍTICA**

### Explicación del riesgo

Se detectó una **clave privada RSA completa** (formato PEM, `BEGIN RSA PRIVATE KEY`) almacenada en el repositorio, dentro del directorio de artefactos de certificados. El riesgo es máximo porque:

1. **Compromiso total de la identidad criptográfica**: cualquier poseedor de la clave privada puede descifrar tráfico TLS interceptado, firmar datos en nombre del servidor y suplantar su identidad ante clientes.
2. **Posible compromiso de CA / emisión de certificados**: si esta clave corresponde a un certificado de servidor, un atacante puede generar certificados falsos válidos para el dominio (MITM) mientras el certificado público siga vigente.
3. **Persistencia en historial**: al estar en texto plano en el repo, la clave debe considerarse **comprometida de forma permanente**, incluso si se elimina el archivo en un commit posterior. Gitleaks la reporta sin metadatos de commit (escaneo de working tree), pero el riesgo es el mismo.
4. **Exposición en forks/clones**: cualquier clon del repo, fork o caché de CI la contiene.

### Parche sugerido

1. **Rotar la clave inmediatamente** — generar un nuevo par RSA/ECDSA (preferible ECDSA P-256 o Ed25519) y reemitir el certificado TLS. La clave actual debe considerarse inválida.
2. **Eliminar el archivo del repositorio** y añadirlo a `.gitignore`:
   ```gitignore
   artifacts/cert/*.key
   artifacts/cert/*.pem
   *.key
   ```
3. **Purgar el historial de Git** (la clave ya está comprometida, pero se debe evitar su propagación):
   ```bash
   git filter-repo --path artifacts/cert/server.key --invert-paths
   # o, si no está instalado:
   git filter-branch --force --index-filter \
     'git rm --cached --ignore-unmatch artifacts/cert/server.key' \
     --prune-empty --tag-name-filter cat -- --all
   git push --force --all && git push --force --tags
   ```
   Coordinar con el equipo para que todos re-clonen y purguen sus copias locales.
4. **Cargar la clave en tiempo de ejecución** desde un gestor de secretos (Vault, AWS Secrets Manager, variables de entorno inyectadas por CI) o montarla como volumen/secreto de Kubernetes, nunca desde el repo.
5. **Añadir pre-commit hook** con Gitleaks para bloquear futuros commits:
   ```yaml
   # .pre-commit-config.yaml
   repos:
     - repo: https://github.com/gitleaks/gitleaks
       rev: v8.18.0
       hooks:
         - id: gitleaks
   ```
6. **Revisar logs de acceso** del servidor/certificado para detectar uso indebido desde la fecha de exposición.

---

## Hallazgo 2 — API Key de ZAP expuesta en entorno de test

**Archivo:** `config/env/test.js` (línea 6)
**Regla:** `generic-api-key`
**Secreto:** `zapApiKey: "v9dn0balpqas1pcc281tn5ood1"`
**Severidad:** 🟠 **ALTA**

### Explicación del riesgo

Es la **API key de OWASP ZAP** (proxy de seguridad para escaneo de aplicaciones). Aunque el archivo es de configuración de *test*, el riesgo es alto porque:

1. **Control del daemon ZAP**: la API key permite a un atacante con acceso de red al ZAP de pruebas lanzar escaneos, modificar políticas, extraer resultados y potencialmente **pivotar hacia los objetivos que ZAP tenga configurados** (podría incluir entornos pre-productivos).
2. **Reutilización entre entornos**: el mismo valor aparece en `development.js` (Hallazgo 3), lo que sugiere que la clave se comparte entre entornos y posiblemente también en staging/producción. Un secreto compartido amplifica el impacto.
3. **Fuga por CI/logs**: los archivos `config/env/*.js` suelen empaquetarse en artefactos de build o imprimirse en logs de arranque.
4. **Baja entropía relativa (4.05)** pero patrón claramente identificable como credencial.

### Parche sugerido

1. **Rotar la API key de ZAP** (regenerar en el daemon: `zap.sh -config api.key=<nueva>`).
2. **Sacar el secreto del código** y leerlo de variable de entorno:
   ```js
   // config/env/test.js
   module.exports = {
     zapApiKey: process.env.ZAP_API_KEY,
     // ...
   };
   ```
3. **Inyectar el valor por CI/entorno** (GitHub Actions Secrets, `.env` no versionado, Vault). Añadir `.env*` a `.gitignore` salvo `.env.example`.
4. **Si la clave solo se usa en local/test**, generar una por desarrollador o por ejecución efímera del contenedor ZAP, en lugar de una estática compartida.
5. **Restringir el bind del daemon ZAP** a `127.0.0.1` o a la red interna del runner de CI, y no exponer el puerto 8080/8090 públicamente.

---

## Hallazgo 3 — API Key de ZAP expuesta en entorno de desarrollo

**Archivo:** `config/env/development.js` (línea 6)
**Regla:** `generic-api-key`
**Secreto:** `zapApiKey: "v9dn0balpqas1pcc281tn5ood1"` (mismo valor que Hallazgo 2)
**Severidad:** 🟠 **ALTA**

### Explicación del riesgo

Idéntico al Hallazgo 2, agravado por la **duplicación**: la misma credencial está hardcodeada en al menos dos archivos de configuración. Esto indica un patrón sistemático de gestión de secretos deficiente (posiblemente también en `staging.js`, `production.js` u otros no detectados por el escaneo actual). La exposición en `development.js` es especialmente peligrosa porque los desarrolladores suelen tener copias locales, y si el valor coincide con el de un entorno accesible desde fuera, el radio de impacto crece.

### Parche sugerido

1. **Aplicar el mismo parche que el Hallazgo 2** (rotación + externalización a variable de entorno).
2. **Unificar la carga de configuración** en un módulo central que valide la presencia de las variables de entorno al arranque:
   ```js
   // config/env/index.js
   const required = ['ZAP_API_KEY'];
   for (const k of required) {
     if (!process.env[k]) throw new Error(`Falta variable de entorno: ${k}`);
   }
   module.exports = { zapApiKey: process.env.ZAP_API_KEY };
   ```
3. **Auditar el resto de `config/env/*.js`** en busca de otros secretos hardcodeados (el escaneo solo reportó estos dos; conviene revisar staging/production manualmente o re-ejecutar Gitleaks con `--no-git` sobre todo el árbol).
4. **Añadir validación