const btn = document.getElementById('runBtn');
const downloadMdBtn = document.getElementById('downloadMdBtn');
const downloadTxtBtn = document.getElementById('downloadTxtBtn');
const clearBtn = document.getElementById('clearBtn');
const urlEl = document.getElementById('url');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const badgeEl = document.getElementById('badge');

let lastOutput = '';
let lastMd = '';

function makeFilename(ext) {
  const now = new Date();
  const fecha = now.toISOString().slice(0, 10);
  const host = (urlEl.value.trim().replace(/^https?:\/\//, '').split('/')[0] || 'web').replace(/[^a-zA-Z0-9-_.]/g, '_');
  return `VP-WebScanner_${host}_${fecha}.${ext}`;
}

function download(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function buildReport(d) {
  const lines = [];
  lines.push(`# VP Web Scanner — Informe de análisis`);
  lines.push(``);
  lines.push(`- Fecha: ${new Date().toLocaleString()}`);
  lines.push(`- URL: ${d.url}`);
  lines.push(`- Código HTTP: ${d.status_code}`);
  lines.push(`- Servidor: ${d.server || 'No detectado'}`);
  lines.push(``);
  lines.push(`## Tecnologías detectadas`);
  lines.push((d.technologies || []).length ? d.technologies.map(t => `- ${t}`).join('\n') : '- Ninguna detectada');
  lines.push(``);
  lines.push(`## Cabeceras de seguridad`);
  lines.push(`### Presentes`);
  const hp = d.headers_present || {};
  lines.push(Object.keys(hp).length ? Object.entries(hp).map(([k, v]) => `- ${k}: ${v}`).join('\n') : '- Ninguna');
  lines.push(``);
  lines.push(`### Faltantes`);
  lines.push((d.headers_missing || []).length ? d.headers_missing.map(h => `- ${h}`).join('\n') : '- Ninguna');
  lines.push(``);
  lines.push(`## Cookies inseguras`);
  lines.push((d.cookies_insecure || []).length ? d.cookies_insecure.map(c => `- ${c.name}: ${c.issues.join(', ')}`).join('\n') : '- Ninguna detectada');
  lines.push(``);
  lines.push(`## TLS / SSL`);
  if (d.tls) {
    lines.push(`- Válido: ${d.tls.valid}`);
    lines.push(`- Protocolo: ${d.tls.protocol || 'N/A'}`);
    lines.push(`- Expira: ${d.tls.expires || 'N/A'}`);
    if (d.tls.error) lines.push(`- Error: ${d.tls.error}`);
  } else {
    lines.push('- No aplica (sitio HTTP)');
  }
  lines.push(``);
  lines.push(`## Rutas sensibles accesibles`);
  lines.push((d.sensitive_paths || []).length ? d.sensitive_paths.map(p => `- ${p.path} (HTTP ${p.status}, ${p.size} bytes)`).join('\n') : '- Ninguna');
  lines.push(``);
  lines.push(`## Enlaces HTTP inseguros`);
  lines.push((d.http_links || []).length ? d.http_links.map(l => `- ${l}`).join('\n') : '- Ninguno');
  lines.push(``);
  lines.push(`## Formularios detectados`);
  lines.push(`- Cantidad: ${d.forms}`);
  lines.push(``);
  lines.push(`## Redirecciones`);
  lines.push(`- Hubo redirecciones: ${d.redirects ? 'Sí' : 'No'}`);
  return lines.join('\n');
}

btn.addEventListener('click', async () => {
  const url = urlEl.value.trim();
  if (!url) { statusEl.textContent = '⚠️ Ingresa una URL.'; return; }
  btn.disabled = true; downloadMdBtn.disabled = true; downloadTxtBtn.disabled = true; clearBtn.disabled = true;
  statusEl.textContent = '⏳ Escaneando...';
  output.textContent = 'Analizando cabeceras, TLS, cookies y rutas sensibles...';
  try {
    const res = await fetch('/api/scan', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({url})
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error'; output.textContent = data.error;
    } else {
      statusEl.textContent = '✅ Escaneo completado';
      badgeEl.textContent = `HTTP ${data.status_code}`;
      lastMd = buildReport(data);
      lastOutput = lastMd;
      output.textContent = lastMd;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red'; output.textContent = String(e);
  } finally { btn.disabled = false; downloadMdBtn.disabled = false; downloadTxtBtn.disabled = false; clearBtn.disabled = false; }
});

downloadMdBtn.addEventListener('click', () => {
  if (!lastMd) { statusEl.textContent = '⚠️ Primero escanea una URL.'; return; }
  download(makeFilename('md'), lastMd, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

downloadTxtBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero escanea una URL.'; return; }
  download(makeFilename('txt'), lastOutput.replace(/^#+\s/gm, ''), 'text/plain;charset=utf-8');
  statusEl.textContent = '💾 Informe .txt descargado';
});

clearBtn.addEventListener('click', () => {
  urlEl.value = ''; output.textContent = 'Los resultados aparecerán aquí...';
  statusEl.textContent = 'Listo para escanear.'; badgeEl.textContent = ''; lastMd = ''; lastOutput = ''; urlEl.focus();
});
