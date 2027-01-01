const btn = document.getElementById('runBtn');
const downloadMdBtn = document.getElementById('downloadMdBtn');
const downloadTxtBtn = document.getElementById('downloadTxtBtn');
const downloadJsonBtn = document.getElementById('downloadJsonBtn');
const clearBtn = document.getElementById('clearBtn');
const emailEl = document.getElementById('email');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const badgeEl = document.getElementById('badge');

let lastOutput = '';
let lastMd = '';
let lastRawData = null;

function makeFilename(ext) {
  const now = new Date();
  const fecha = now.toISOString().slice(0, 10);
  return `VP-AntiPhishing_${fecha}.${ext}`;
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
  lines.push(`# VP Anti-Phishing — Informe de análisis`);
  lines.push(``);
  lines.push(`- Fecha: ${new Date().toLocaleString()}`);
  lines.push(`- URLs encontradas: ${d.urls_found}`);
  lines.push(`- Hashes encontrados: ${d.hashes_found}`);
  lines.push(``);

  lines.push(`## Veredicto IA`);
  lines.push(d.veredicto || '(sin veredicto)');
  lines.push(``);

  lines.push(`## IOCs analizados`);
  if (d.iocs && (d.iocs.urls || []).length) {
    lines.push(`### URLs`);
    d.iocs.urls.forEach(u => {
      lines.push(`- ${u.url}`);
      if (u.error) lines.push(`  - Error: ${u.error}`);
      if (u.stats) lines.push(`  - Stats: ${JSON.stringify(u.stats)}`);
    });
  }
  if (d.iocs && (d.iocs.hashes || []).length) {
    lines.push(`### Hashes`);
    d.iocs.hashes.forEach(h => {
      lines.push(`- ${h.hash}`);
      if (h.error) lines.push(`  - Error: ${h.error}`);
      if (h.stats) lines.push(`  - Stats: ${JSON.stringify(h.stats)}`);
    });
  }
  if (!d.iocs || (!(d.iocs.urls || []).length && !(d.iocs.hashes || []).length)) {
    lines.push('- Sin IOCs detectados');
  }
  lines.push(``);

  return lines.join('\n');
}

btn.addEventListener('click', async () => {
  const email = emailEl.value.trim();
  if (!email) { statusEl.textContent = '⚠️ Pega un correo sospechoso.'; return; }
  btn.disabled = true;
  if (downloadMdBtn) downloadMdBtn.disabled = true;
  if (downloadTxtBtn) downloadTxtBtn.disabled = true;
  if (downloadJsonBtn) downloadJsonBtn.disabled = true;
  if (clearBtn) clearBtn.disabled = true;
  statusEl.textContent = '⏳ Analizando...';
  output.textContent = 'Extrayendo URLs, hashes y consultando VirusTotal...';

  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error';
      output.textContent = data.error;
    } else {
      statusEl.textContent = '✅ Análisis completado';
      badgeEl.textContent = `${data.urls_found} URLs · ${data.hashes_found} hashes`;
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
  if (!lastMd) { statusEl.textContent = '⚠️ Primero analiza un correo.'; return; }
  download(makeFilename('md'), lastMd, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

downloadTxtBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero analiza un correo.'; return; }
  download(makeFilename('txt'), lastOutput.replace(/^#+\s/gm, ''), 'text/plain;charset=utf-8');
  statusEl.textContent = '💾 Informe .txt descargado';
});

if (downloadJsonBtn) {
  downloadJsonBtn.addEventListener('click', () => {
    if (!lastRawData) { statusEl.textContent = '⚠️ Primero analiza un correo.'; return; }
    download(makeFilename('json'), JSON.stringify(lastRawData, null, 2), 'application/json;charset=utf-8');
    statusEl.textContent = '💾 Informe .json descargado';
  });
}

clearBtn.addEventListener('click', () => {
  emailEl.value = '';
  output.textContent = 'Los resultados aparecerán aquí...';
  statusEl.textContent = 'Listo para analizar.';
  badgeEl.textContent = '';
  lastMd = '';
  lastOutput = '';
  lastRawData = null;
});
