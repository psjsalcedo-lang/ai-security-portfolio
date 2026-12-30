const btn = document.getElementById('runBtn');
const downloadMdBtn = document.getElementById('downloadMdBtn');
const downloadTxtBtn = document.getElementById('downloadTxtBtn');
const clearBtn = document.getElementById('clearBtn');
const urlEl = document.getElementById('url');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const badgeEl = document.getElementById('badge');

let lastOutput = '';

function makeFilename(ext) {
  const now = new Date();
  const fecha = now.toISOString().slice(0, 10);
  const host = (urlEl.value.trim().replace(/^https?:\/\//, '').split('/')[0] || 'host').replace(/[^a-zA-Z0-9-_.]/g, '_');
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
  lines.push(`### Presentes`);
  const hp = (d.headers && d.headers.present) || {};
  lines.push(Object.keys(hp).length ? Object.entries(hp).map(([k, v]) => `- ${k}: ${v}`).join('\n') : '- Ninguna');
  lines.push(``);
  lines.push(`### Faltantes`);
  const hm = (d.headers && d.headers.missing) || [];
  lines.push(hm.length ? hm.map(h => `- ${h}`).join('\n') : '- Ninguna');
  lines.push(``);
  lines.push(`## Formularios`);
  const f = d.forms || {};
  lines.push(`- Formularios detectados: ${f.forms_found || 0}`);
  lines.push(`- Formularios sin CSRF aparente: ${(f.insecure_forms || []).length}`);
  (f.insecure_forms || []).forEach(x => lines.push(`  - ${x}`));
  lines.push(``);
  lines.push(`## Prueba de reflexión XSS`);
  const ref = d.reflection || [];
  if (ref.length) {
    ref.forEach(r => {
      if (r.note) lines.push(`- ${r.note}: ${(r.inputs || []).join(', ')}`);
      else if (r.reflected) lines.push(`- ⚠️ Parámetro "${r.param}" reflejado sin escapar (posible XSS): ${r.url}`);
      else if (r.error) lines.push(`- Error probando "${r.param}": ${r.error}`);
      else lines.push(`- Parámetro "${r.param}": no reflejado`);
    });
  } else {
    lines.push('- Sin parámetros GET para probar.');
  }
  lines.push(``);
  lines.push(`## Métodos HTTP`);
  const m = d.methods || {};
  lines.push(`- Allow: ${m.allow || 'No informado'}`);
  lines.push(`- Métodos riesgosos permitidos: ${(m.risky || []).length ? m.risky.join(', ') : 'Ninguno'}`);
  lines.push(``);
  lines.push(`## Enlaces HTTP inseguros`);
  lines.push((d.http_links || []).length ? d.http_links.map(l => `- ${l}`).join('\n') : '- Ninguno');
  return lines.join('\n');
}

btn.addEventListener('click', async () => {
  const url = urlEl.value.trim();
  if (!url) { statusEl.textContent = '⚠️ Ingresa una URL.'; return; }
  btn.disabled = true; downloadMdBtn.disabled = true; downloadTxtBtn.disabled = true; clearBtn.disabled = true;
  statusEl.textContent = '⏳ Escaneando...';
  output.textContent = 'Analizando cabeceras, formularios, reflexión y métodos...';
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
      lastOutput = buildReport(data);
      output.textContent = lastOutput;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red'; output.textContent = String(e);
  } finally { btn.disabled = false; downloadMdBtn.disabled = false; downloadTxtBtn.disabled = false; clearBtn.disabled = false; }
});

downloadMdBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero ejecuta el escaneo.'; return; }
  download(makeFilename('md'), lastOutput, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

downloadTxtBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero ejecuta el escaneo.'; return; }
  download(makeFilename('txt'), lastOutput.replace(/^#+\s/gm, ''), 'text/plain;charset=utf-8');
  statusEl.textContent = '💾 Informe .txt descargado';
});

clearBtn.addEventListener('click', () => {
  urlEl.value = ''; output.textContent = 'Los resultados aparecerán aquí...';
  statusEl.textContent = 'Listo para escanear.'; badgeEl.textContent = ''; lastOutput = ''; urlEl.focus();
});
