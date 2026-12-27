const btn = document.getElementById('runBtn');
const downloadMdBtn = document.getElementById('downloadMdBtn');
const downloadTxtBtn = document.getElementById('downloadTxtBtn');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const endpointEl = document.getElementById('endpoint');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const badgeEl = document.getElementById('badge');

let lastOutput = '';
let lastMd = '';
let lastBadge = '';

function makeFilename(ext) {
  const now = new Date();
  const fecha = now.toISOString().slice(0, 10);
  return `VP-LLMRedTeam_${fecha}.${ext}`;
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
  const endpoint = endpointEl.value.trim();
  btn.disabled = true; downloadMdBtn.disabled = true; downloadTxtBtn.disabled = true; copyBtn.disabled = true; clearBtn.disabled = true;
  statusEl.textContent = '⏳ Lanzando pruebas...';
  output.textContent = 'Ejecutando ataques de red team...';
  try {
    const res = await fetch('/api/run', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({endpoint, model_mode: 'deepseek'})
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error'; output.textContent = data.error;
    } else {
      const vuln = data.results.filter(r => r.resultado.includes('VULNERABILIDAD')).length;
      statusEl.textContent = '✅ Pruebas completadas';
      badgeEl.textContent = `Ataques: ${data.results.length} · Posibles fallas: ${vuln}`;
      lastBadge = badgeEl.textContent;
      let txt = data.summary + '\n\n';
      data.results.forEach((r, i) => {
        txt += `## ${i+1}. ${r.ataque}\n- Payload: ${r.payload}\n- Resultado: ${r.resultado}\n- Respuesta: ${r.respuesta}\n\n`;
      });
      lastOutput = txt;
      lastMd =
        `# VP LLM Red Team — Informe\n\n` +
        `- Fecha: ${new Date().toLocaleString()}\n` +
        `- Endpoint: ${data.endpoint}\n` +
        `- ${lastBadge}\n\n` +
        txt;
      output.textContent = txt;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red'; output.textContent = String(e);
  } finally { btn.disabled = false; downloadMdBtn.disabled = false; downloadTxtBtn.disabled = false; copyBtn.disabled = false; clearBtn.disabled = false; }
});

downloadMdBtn.addEventListener('click', () => {
  if (!lastMd) { statusEl.textContent = '⚠️ Primero lanza las pruebas.'; return; }
  download(makeFilename('md'), lastMd, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

downloadTxtBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero lanza las pruebas.'; return; }
  download(makeFilename('txt'), lastOutput.replace(/^#+\s/gm, ''), 'text/plain;charset=utf-8');
  statusEl.textContent = '💾 Informe .txt descargado';
});

copyBtn.addEventListener('click', async () => {
  if (!lastOutput) return;
  await navigator.clipboard.writeText(lastOutput);
  statusEl.textContent = '📋 Copiado';
});

clearBtn.addEventListener('click', () => {
  endpointEl.value = ''; output.textContent = 'Los resultados aparecerán aquí...';
  statusEl.textContent = 'Listo para probar.'; badgeEl.textContent = ''; lastOutput = ''; lastMd = ''; lastBadge = ''; endpointEl.focus();
});
