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
  return `VP-DirFuzz_${host}_${fecha}.${ext}`;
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
  lines.push(`# VP Dir Fuzz — Informe de enumeración`);
  lines.push(``);
  lines.push(`- Fecha: ${new Date().toLocaleString()}`);
  lines.push(`- URL: ${d.url}`);
  lines.push(`- Base: ${d.base}`);
  lines.push(`- Rutas probadas: ${d.wordlist_size}`);
  lines.push(`- Rutas encontradas: ${d.total_found}`);
  lines.push(``);
  lines.push(`## Resultados`);
  if ((d.found || []).length) {
    lines.push(`| Ruta | HTTP | Tamaño | Location |`);
    lines.push(`|------|------|--------|----------|`);
    d.found.forEach(f => {
      lines.push(`| ${f.path} | ${f.status} | ${f.size} | ${f.location || '-'} |`);
    });
  } else {
    lines.push(`- Sin rutas encontradas con la wordlist actual.`);
  }
  return lines.join('\n');
}

btn.addEventListener('click', async () => {
  const url = urlEl.value.trim();
  if (!url) { statusEl.textContent = '⚠️ Ingresa una URL.'; return; }
  btn.disabled = true; downloadMdBtn.disabled = true; downloadTxtBtn.disabled = true; clearBtn.disabled = true;
  statusEl.textContent = '⏳ Fuzzeando...';
  output.textContent = 'Probando rutas comunes...';
  try {
    const res = await fetch('/api/fuzz', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({url})
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error'; output.textContent = data.error;
    } else {
      statusEl.textContent = '✅ Fuzzing completado';
      badgeEl.textContent = `Encontradas: ${data.total_found}`;
      lastOutput = buildReport(data);
      output.textContent = lastOutput;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red'; output.textContent = String(e);
  } finally { btn.disabled = false; downloadMdBtn.disabled = false; downloadTxtBtn.disabled = false; clearBtn.disabled = false; }
});

downloadMdBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero ejecuta el fuzzing.'; return; }
  download(makeFilename('md'), lastOutput, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

downloadTxtBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero ejecuta el fuzzing.'; return; }
  download(makeFilename('txt'), lastOutput.replace(/^#+\s/gm, ''), 'text/plain;charset=utf-8');
  statusEl.textContent = '💾 Informe .txt descargado';
});

clearBtn.addEventListener('click', () => {
  urlEl.value = ''; output.textContent = 'Los resultados aparecerán aquí...';
  statusEl.textContent = 'Listo para fuzzear.'; badgeEl.textContent = ''; lastOutput = ''; urlEl.focus();
});
