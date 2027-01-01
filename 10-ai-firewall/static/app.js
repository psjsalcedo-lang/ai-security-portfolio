const btn = document.getElementById('runBtn');
const downloadMdBtn = document.getElementById('downloadMdBtn');
const downloadTxtBtn = document.getElementById('downloadTxtBtn');
const downloadJsonBtn = document.getElementById('downloadJsonBtn');
const clearBtn = document.getElementById('clearBtn');
const textEl = document.getElementById('text');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const badgeEl = document.getElementById('badge');

let lastOutput = '';
let lastMd = '';
let lastRawData = null;

function makeFilename(ext) {
  const now = new Date();
  const fecha = now.toISOString().slice(0, 10);
  return `VP-AIFirewall_${fecha}.${ext}`;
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
  lines.push(`# VP AI Firewall — Informe de análisis`);
  lines.push(``);
  lines.push(`- Fecha: ${new Date().toLocaleString()}`);
  lines.push(`- Estado: ${d.status || 'N/A'}`);
  lines.push(`- Bloqueado: ${d.blocked ? 'Sí' : 'No'}`);
  lines.push(``);

  lines.push(`## Motivos`);
  lines.push((d.reasons || []).length ? d.reasons.map(r => `- ${r}`).join('\n') : '- Sin riesgos evidentes');
  lines.push(``);

  lines.push(`## PII detectada y ocultada`);
  lines.push((d.pii || []).length ? d.pii.map(p => `- ${p.type}: ${p.count}`).join('\n') : '- Ninguna');
  lines.push(``);

  lines.push(`## Texto saneado`);
  lines.push(d.sanitized || '(vacío)');
  lines.push(``);

  return lines.join('\n');
}

btn.addEventListener('click', async () => {
  const text = textEl.value.trim();
  if (!text) { statusEl.textContent = '⚠️ Ingresa un texto.'; return; }
  btn.disabled = true;
  if (downloadMdBtn) downloadMdBtn.disabled = true;
  if (downloadTxtBtn) downloadTxtBtn.disabled = true;
  if (downloadJsonBtn) downloadJsonBtn.disabled = true;
  if (clearBtn) clearBtn.disabled = true;
  statusEl.textContent = '⏳ Analizando...';
  output.textContent = 'Evaluando prompt injection, toxicidad y PII...';

  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error';
      output.textContent = data.error;
    } else {
      statusEl.textContent = data.blocked ? '🚫 Bloqueado' : '✅ Seguro';
      badgeEl.textContent = data.status || '';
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
  if (!lastMd) { statusEl.textContent = '⚠️ Primero analiza un texto.'; return; }
  download(makeFilename('md'), lastMd, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

downloadTxtBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero analiza un texto.'; return; }
  download(makeFilename('txt'), lastOutput.replace(/^#+\s/gm, ''), 'text/plain;charset=utf-8');
  statusEl.textContent = '💾 Informe .txt descargado';
});

if (downloadJsonBtn) {
  downloadJsonBtn.addEventListener('click', () => {
    if (!lastRawData) { statusEl.textContent = '⚠️ Primero analiza un texto.'; return; }
    download(makeFilename('json'), JSON.stringify(lastRawData, null, 2), 'application/json;charset=utf-8');
    statusEl.textContent = '💾 Informe .json descargado';
  });
}

clearBtn.addEventListener('click', () => {
  textEl.value = '';
  output.textContent = 'Los resultados aparecerán aquí...';
  statusEl.textContent = 'Listo para analizar.';
  badgeEl.textContent = '';
  lastMd = '';
  lastOutput = '';
  lastRawData = null;
});
