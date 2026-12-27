const btn = document.getElementById('runBtn');
const downloadMdBtn = document.getElementById('downloadMdBtn');
const downloadTxtBtn = document.getElementById('downloadTxtBtn');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const codeEl = document.getElementById('code');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');

let lastOutput = '';
let lastMd = '';

function makeFilename(ext) {
  const now = new Date();
  const fecha = now.toISOString().slice(0, 10);
  return `VP-ReversingLab_${fecha}.${ext}`;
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
  const code = codeEl.value.trim();
  if (!code) { statusEl.textContent = '⚠️ Pega código decompilado.'; return; }
  btn.disabled = true; downloadMdBtn.disabled = true; downloadTxtBtn.disabled = true; copyBtn.disabled = true; clearBtn.disabled = true;
  statusEl.textContent = '⏳ Analizando...';
  output.textContent = 'DeepSeek está analizando el código...';
  try {
    const res = await fetch('/api/analyze', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({code})
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error'; output.textContent = data.error;
    } else {
      statusEl.textContent = '✅ Análisis completado';
      lastOutput = data.reporte;
      lastMd =
        `# VP Reversing Lab — Informe de análisis\n\n` +
        `- Fecha: ${new Date().toLocaleString()}\n\n` +
        `## Código analizado\n\n\`\`\`\n${code}\n\`\`\`\n\n` +
        `## Análisis\n\n${data.reporte}\n`;
      output.textContent = data.reporte;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red'; output.textContent = String(e);
  } finally { btn.disabled = false; downloadMdBtn.disabled = false; downloadTxtBtn.disabled = false; copyBtn.disabled = false; clearBtn.disabled = false; }
});

downloadMdBtn.addEventListener('click', () => {
  if (!lastMd) { statusEl.textContent = '⚠️ Primero analiza un código.'; return; }
  download(makeFilename('md'), lastMd, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

downloadTxtBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero analiza un código.'; return; }
  download(makeFilename('txt'), lastOutput.replace(/^#+\s/gm, ''), 'text/plain;charset=utf-8');
  statusEl.textContent = '💾 Informe .txt descargado';
});

copyBtn.addEventListener('click', async () => {
  if (!lastOutput) return;
  await navigator.clipboard.writeText(lastOutput);
  statusEl.textContent = '📋 Copiado';
});

clearBtn.addEventListener('click', () => {
  codeEl.value = ''; output.textContent = 'El análisis aparecerá aquí...';
  statusEl.textContent = 'Listo para analizar.'; lastOutput = ''; lastMd = ''; codeEl.focus();
});
