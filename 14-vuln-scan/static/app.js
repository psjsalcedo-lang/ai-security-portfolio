const btn = document.getElementById('runBtn');
const downloadMdBtn = document.getElementById('downloadMdBtn');
const downloadTxtBtn = document.getElementById('downloadTxtBtn');
const downloadJsonBtn = document.getElementById('downloadJsonBtn');
const clearBtn = document.getElementById('clearBtn');
const urlEl = document.getElementById('url');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const badgeEl = document.getElementById('badge');

let lastOutput = '';
let lastMd = '';
let lastRawData = null;

function makeFilename(ext) {
  const now = new Date();
  const fecha = now.toISOString().slice(0, 10);
  const host = (urlEl.value.trim().replace(/^https?:\/\//, '').split('/')[0] || 'web');
  return `VP-VulnScan_${host}_${fecha}.${ext}`;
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
  lines.push(`# VP Vuln Scan — Informe de análisis`);
  lines.push(``);
  lines.push(`- Fecha: ${new Date().toLocaleString()}`);
  lines.push(`- URL: ${d.url}`);
  lines.push(`- Código HTTP: ${d.status_code}`);
  lines.push(`- Servidor: ${d.server || 'No detectado'}`);
  lines.push(``);

  lines.push(`## Cabeceras de seguridad`);
  if (d.headers) {
    lines.push(`### Presentes`);
    const hp = d.headers.present || {};
    lines.push(Object.keys(hp).length ? Object.entries(hp).map(([k, v]) => `- ${k}: ${v}`).join('\n') : '- Ninguna');
    lines.push(``);
    lines.push(`### Faltantes`);
    lines.push((d.headers.missing || []).length ? d.headers.missing.map(h => `- ${h}`).join('\n') : '- Ninguna');
  } else {
    lines.push('- No evaluado');
  }
  lines.push(``);

  lines.push(`## Formularios y CSRF`);
  if (d.forms) {
    lines.push(`- Formularios encontrados: ${d.forms.forms_found}`);
    const ins = d.forms.insecure_forms || [];
    lines.push(ins.length ? ins.map(f => `- ${f}`).join('\n') : '- Sin formularios inseguros aparentes');
  } else {
    lines.push('- No evaluado');
  }
  lines.push(``);

  lines.push(`## Reflexión XSS`);
  if (d.reflection) {
    if (Array.isArray(d.reflection) && d.reflection.length) {
      d.reflection.forEach(r => {
        if (r.note) {
          lines.push(`- ${r.note}: ${(r.inputs || []).join(', ')}`);
        } else if (r.reflected !== undefined) {
          lines.push(`- Param ${r.param}: ${r.reflected ? 'REFLEJADO ⚠️' : 'no reflejado'}${r.url ? ' (' + r.url + ')' : ''}${r.error ? ' error: ' + r.error : ''}`);
        }
      });
    } else {
      lines.push('- Sin parámetros para probar');
    }
  } else {
    lines.push('- No evaluado');
  }
  lines.push(``);

  lines.push(`## Métodos HTTP`);
  if (d.methods) {
    lines.push(`- Allow: ${d.methods.allow || 'N/A'}`);
    lines.push(`- Riesgosos: ${(d.methods.risky || []).join(', ') || 'Ninguno'}`);
    if (d.methods.error) lines.push(`- Error: ${d.methods.error}`);
  } else {
    lines.push('- No evaluado');
  }
  lines.push(``);

  lines.push(`## Enlaces HTTP inseguros`);
  lines.push((d.http_links || []).length ? d.http_links.map(l => `- ${l}`).join('\n') : '- Ninguno');
  lines.push(``);

  return lines.join('\n');
}

btn.addEventListener('click', async () => {
  const url = urlEl.value.trim();
  if (!url) { statusEl.textContent = '⚠️ Ingresa una URL.'; return; }
  btn.disabled = true;
  if (downloadMdBtn) downloadMdBtn.disabled = true;
  if (downloadTxtBtn) downloadTxtBtn.disabled = true;
  if (downloadJsonBtn) downloadJsonBtn.disabled = true;
  if (clearBtn) clearBtn.disabled = true;
  statusEl.textContent = '⏳ Escaneando...';
  output.textContent = 'Evaluando cabeceras, CSRF, XSS y métodos HTTP...';

  try {
    const res = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error';
      output.textContent = data.error;
    } else {
      statusEl.textContent = '✅ Escaneo completado';
      badgeEl.textContent = `HTTP ${data.status_code}`;
      lastRawData = data;
      lastMd = buildReport(data);
      lastOutput = lastMd;
      output.textContent = lastMd;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red';
    output.textContent = String(e);
  } finally {
    btn.disabled = false;
    if (downloadMdBtn) downloadMdBtn.disabled = false;
    if (downloadTxtBtn) downloadTxtBtn.disabled = false;
    if (downloadJsonBtn) downloadJsonBtn.disabled = false;
    if (clearBtn) clearBtn.disabled = false;
  }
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

if (downloadJsonBtn) {
  downloadJsonBtn.addEventListener('click', () => {
    if (!lastRawData) { statusEl.textContent = '⚠️ Primero escanea una URL.'; return; }
    download(makeFilename('json'), JSON.stringify(lastRawData, null, 2), 'application/json;charset=utf-8');
    statusEl.textContent = '💾 Informe .json descargado';
  });
}

clearBtn.addEventListener('click', () => {
  urlEl.value = '';
  output.textContent = 'Los resultados aparecerán aquí...';
  statusEl.textContent = 'Listo para escanear.';
  badgeEl.textContent = '';
  lastMd = '';
  lastOutput = '';
  lastRawData = null;
});
