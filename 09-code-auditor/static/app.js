const btn = document.getElementById('runBtn');
const downloadMdBtn = document.getElementById('downloadMdBtn');
const downloadTxtBtn = document.getElementById('downloadTxtBtn');
const downloadJsonBtn = document.getElementById('downloadJsonBtn');
const clearBtn = document.getElementById('clearBtn');
const input = document.getElementById('target');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const countsEl = document.getElementById('counts');

let lastReport = '';
let lastCounts = '';
let lastRawData = null;

function makeFilename(ext) {
  const now = new Date();
  const fecha = now.toISOString().slice(0, 10);
  const target = input.value.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30) || 'repo';
  return `VP-RepoSecrets_${fecha}_${target}.${ext}`;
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

btn.addEventListener('click', async () => {
  const target = input.value.trim();
  if (!target) {
    statusEl.textContent = '⚠️ Ingresa una URL o ruta.';
    return;
  }

  btn.disabled = true;
  if (downloadMdBtn) downloadMdBtn.disabled = true;
  if (downloadTxtBtn) downloadTxtBtn.disabled = true;
  if (downloadJsonBtn) downloadJsonBtn.disabled = true;
  if (clearBtn) clearBtn.disabled = true;
  statusEl.textContent = '⏳ Auditando...';
  countsEl.textContent = '';
  output.textContent = 'Clonando y escaneando...';

  try {
    const res = await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target })
    });
    const data = await res.json();

    if (data.error) {
      statusEl.textContent = '❌ Error';
      output.textContent = data.error + '\n' + (data.raw || '');
    } else {
      statusEl.textContent = '✅ Auditoría completada';
      countsEl.textContent = `Gitleaks: ${data.gitleaks_count} · VP Engine: ${data.semgrep_count}`;
      lastCounts = countsEl.textContent;
      lastRawData = data;
      lastReport =
        `# VP Repo Secrets — Informe de auditoría\n\n` +
        `- Fecha: ${new Date().toLocaleString()}\n` +
        `- Objetivo: ${target}\n` +
        `- ${lastCounts}\n\n` +
        `## Reporte generado por IA\n\n` +
        data.reporte;
      output.textContent = data.reporte;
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
  if (!lastReport) {
    statusEl.textContent = '⚠️ Primero ejecuta un escaneo.';
    return;
  }
  download(makeFilename('md'), lastReport, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

downloadTxtBtn.addEventListener('click', () => {
  if (!lastReport) {
    statusEl.textContent = '⚠️ Primero ejecuta un escaneo.';
    return;
  }
  download(makeFilename('txt'), lastReport.replace(/^#+\s/gm, ''), 'text/plain;charset=utf-8');
  statusEl.textContent = '💾 Informe .txt descargado';
});

if (downloadJsonBtn) {
  downloadJsonBtn.addEventListener('click', () => {
    if (!lastRawData) {
      statusEl.textContent = '⚠️ Primero ejecuta un escaneo.';
      return;
    }
    download(makeFilename('json'), JSON.stringify(lastRawData, null, 2), 'application/json;charset=utf-8');
    statusEl.textContent = '💾 Informe .json descargado';
  });
}

clearBtn.addEventListener('click', () => {
  input.value = '';
  output.textContent = 'Los resultados aparecerán aquí...';
  statusEl.textContent = 'Listo para escanear.';
  countsEl.textContent = '';
  lastReport = '';
  lastCounts = '';
  lastRawData = null;
  input.focus();
});
