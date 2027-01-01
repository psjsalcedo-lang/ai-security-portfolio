const btn = document.getElementById('runBtn');
const downloadYmlBtn = document.getElementById('downloadYmlBtn');
const downloadMdBtn = document.getElementById('downloadMdBtn');
const downloadJsonBtn = document.getElementById('downloadJsonBtn');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const techniqueEl = document.getElementById('technique');
const descEl = document.getElementById('description');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const badgeEl = document.getElementById('badge');

let lastOutput = '';
let lastMd = '';
let lastRawData = null;

function makeFilename(ext) {
  const now = new Date();
  const fecha = now.toISOString().slice(0, 10);
  const tech = (techniqueEl.value.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30) || 'sigma');
  return `VP-Sigma_${tech}_${fecha}.${ext}`;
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
  lines.push(`# VP Sigma Generator — Regla generada`);
  lines.push(``);
  lines.push(`- Fecha: ${new Date().toLocaleString()}`);
  lines.push(`- Técnica MITRE ATT&CK: ${d.technique}`);
  lines.push(``);
  lines.push(`## Regla YAML`);
  lines.push('```yaml');
  lines.push(d.yaml || '(vacío)');
  lines.push('```');
  lines.push(``);
  lines.push(`## Explicación`);
  lines.push(d.explicacion || '(sin explicación)');
  lines.push(``);
  return lines.join('\n');
}

btn.addEventListener('click', async () => {
  const technique = techniqueEl.value.trim();
  const description = descEl ? descEl.value.trim() : '';
  if (!technique) { statusEl.textContent = '⚠️ Ingresa una técnica MITRE ATT&CK.'; return; }
  btn.disabled = true;
  if (downloadYmlBtn) downloadYmlBtn.disabled = true;
  if (downloadMdBtn) downloadMdBtn.disabled = true;
  if (downloadJsonBtn) downloadJsonBtn.disabled = true;
  if (copyBtn) copyBtn.disabled = true;
  if (clearBtn) clearBtn.disabled = true;
  statusEl.textContent = '⏳ Generando regla Sigma...';
  output.textContent = 'Consultando IA para generar la regla YAML...';

  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ technique, description })
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error';
      output.textContent = data.error;
    } else {
      statusEl.textContent = '✅ Regla generada';
      badgeEl.textContent = data.technique || '';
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
    if (downloadYmlBtn) downloadYmlBtn.disabled = false;
    if (downloadMdBtn) downloadMdBtn.disabled = false;
    if (downloadJsonBtn) downloadJsonBtn.disabled = false;
    if (copyBtn) copyBtn.disabled = false;
    if (clearBtn) clearBtn.disabled = false;
  }
});

if (downloadYmlBtn) {
  downloadYmlBtn.addEventListener('click', () => {
    if (!lastRawData || !lastRawData.yaml) { statusEl.textContent = '⚠️ Primero genera una regla.'; return; }
    download(makeFilename('yml'), lastRawData.yaml, 'text/yaml;charset=utf-8');
    statusEl.textContent = '💾 Regla .yml descargada';
  });
}

downloadMdBtn.addEventListener('click', () => {
  if (!lastMd) { statusEl.textContent = '⚠️ Primero genera una regla.'; return; }
  download(makeFilename('md'), lastMd, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

if (downloadJsonBtn) {
  downloadJsonBtn.addEventListener('click', () => {
    if (!lastRawData) { statusEl.textContent = '⚠️ Primero genera una regla.'; return; }
    download(makeFilename('json'), JSON.stringify(lastRawData, null, 2), 'application/json;charset=utf-8');
    statusEl.textContent = '💾 Informe .json descargado';
  });
}

if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    if (!lastOutput) { statusEl.textContent = '⚠️ Primero genera una regla.'; return; }
    try {
      await navigator.clipboard.writeText(lastOutput);
      statusEl.textContent = '📋 Copiado al portapapeles';
    } catch (e) {
      statusEl.textContent = '❌ No se pudo copiar';
    }
  });
}

clearBtn.addEventListener('click', () => {
  techniqueEl.value = '';
  if (descEl) descEl.value = '';
  output.textContent = 'La regla Sigma aparecerá aquí...';
  statusEl.textContent = 'Listo para generar.';
  badgeEl.textContent = '';
  lastMd = '';
  lastOutput = '';
  lastRawData = null;
});
