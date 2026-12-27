const btn = document.getElementById('runBtn');
const downloadMdBtn = document.getElementById('downloadMdBtn');
const downloadTxtBtn = document.getElementById('downloadTxtBtn');
const clearBtn = document.getElementById('clearBtn');
const emailEl = document.getElementById('email');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const badgeEl = document.getElementById('badge');

let lastOutput = '';
let lastBadge = '';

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

btn.addEventListener('click', async () => {
  const email = emailEl.value.trim();
  if (!email) { statusEl.textContent = '⚠️ Pega un correo.'; return; }
  btn.disabled = true; downloadMdBtn.disabled = true; downloadTxtBtn.disabled = true; clearBtn.disabled = true;
  statusEl.textContent = '⏳ Analizando correo...';
  output.textContent = 'Extrayendo IOCs y consultando VirusTotal...';
  try {
    const res = await fetch('/api/analyze', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email})
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error'; output.textContent = data.error;
    } else {
      statusEl.textContent = '✅ Análisis completado';
      badgeEl.textContent = `URLs: ${data.urls_found} · Hashes: ${data.hashes_found}`;
      lastBadge = badgeEl.textContent;
      lastOutput =
        `# VP Anti-Phishing — Informe de análisis\n\n` +
        `- Fecha: ${new Date().toLocaleString()}\n` +
        `- ${lastBadge}\n\n` +
        data.veredicto;
      output.textContent = data.veredicto;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red'; output.textContent = String(e);
  } finally { btn.disabled = false; downloadMdBtn.disabled = false; downloadTxtBtn.disabled = false; clearBtn.disabled = false; }
});

downloadMdBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero analiza un correo.'; return; }
  download(makeFilename('md'), lastOutput, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

downloadTxtBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero analiza un correo.'; return; }
  download(makeFilename('txt'), lastOutput.replace(/^#+\s/gm, ''), 'text/plain;charset=utf-8');
  statusEl.textContent = '💾 Informe .txt descargado';
});

clearBtn.addEventListener('click', () => {
  emailEl.value = ''; output.textContent = 'El veredicto aparecerá aquí...';
  statusEl.textContent = 'Listo para analizar.'; badgeEl.textContent = ''; lastOutput = ''; lastBadge = ''; emailEl.focus();
});
