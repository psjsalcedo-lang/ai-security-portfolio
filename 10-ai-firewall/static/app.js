const btn = document.getElementById('runBtn');
const downloadMdBtn = document.getElementById('downloadMdBtn');
const downloadTxtBtn = document.getElementById('downloadTxtBtn');
const clearBtn = document.getElementById('clearBtn');
const textEl = document.getElementById('text');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const badgeEl = document.getElementById('badge');

let lastOutput = '';
let lastBadge = '';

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

btn.addEventListener('click', async () => {
  const text = textEl.value.trim();
  if (!text) { statusEl.textContent = '⚠️ Ingresa un texto.'; return; }
  btn.disabled = true; downloadMdBtn.disabled = true; downloadTxtBtn.disabled = true; clearBtn.disabled = true;
  statusEl.textContent = '⏳ Analizando...';
  output.textContent = 'Analizando riesgos...';
  try {
    const res = await fetch('/api/analyze', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({text})
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error'; output.textContent = data.error;
    } else {
      statusEl.textContent = data.blocked ? '❌ BLOQUEADO' : '✅ SEGURO';
      badgeEl.textContent = data.blocked ? 'RIESGO ALTO' : 'SIN RIESGO';
      lastBadge = badgeEl.textContent;
      const txt =
        `Estado: ${data.status}\n\n` +
        `Texto sanitizado:\n${data.sanitized}\n\n` +
        `Motivos:\n- ` + (data.reasons || []).join('\n- ');
      lastOutput =
        `# VP AI Firewall — Informe de análisis\n\n` +
        `- Fecha: ${new Date().toLocaleString()}\n` +
        `- Estado: ${data.status}\n` +
        `- ${lastBadge}\n\n` +
        `## Texto sanitizado\n\n${data.sanitized}\n\n` +
        `## Motivos\n\n- ` + (data.reasons || []).join('\n- ') + '\n';
      output.textContent = txt;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red'; output.textContent = String(e);
  } finally { btn.disabled = false; downloadMdBtn.disabled = false; downloadTxtBtn.disabled = false; clearBtn.disabled = false; }
});

downloadMdBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero analiza un texto.'; return; }
  download(makeFilename('md'), lastOutput, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

downloadTxtBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero analiza un texto.'; return; }
  download(makeFilename('txt'), lastOutput.replace(/^#+\s/gm, ''), 'text/plain;charset=utf-8');
  statusEl.textContent = '💾 Informe .txt descargado';
});

clearBtn.addEventListener('click', () => {
  textEl.value = ''; output.textContent = 'El resultado aparecerá aquí...';
  statusEl.textContent = 'Listo para analizar.'; badgeEl.textContent = ''; lastOutput = ''; lastBadge = ''; textEl.focus();
});
