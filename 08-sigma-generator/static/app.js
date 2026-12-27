const btn = document.getElementById('runBtn');
const downloadYmlBtn = document.getElementById('downloadYmlBtn');
const downloadMdBtn = document.getElementById('downloadMdBtn');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const tech = document.getElementById('technique');
const desc = document.getElementById('description');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');

let lastYaml = '';
let lastMd = '';
let lastOutput = '';

function makeFilename(ext) {
  const now = new Date();
  const fecha = now.toISOString().slice(0, 10);
  const t = tech.value.trim().replace(/[^a-zA-Z0-9-_.]/g, '_') || 'sigma';
  return `VP-Sigma_${t}_${fecha}.${ext}`;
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
  const technique = tech.value.trim();
  const description = desc.value.trim();
  if (!technique) {
    statusEl.textContent = '⚠️ Ingresa una técnica MITRE.';
    return;
  }
  btn.disabled = true; downloadYmlBtn.disabled = true; downloadMdBtn.disabled = true; copyBtn.disabled = true; clearBtn.disabled = true;
  statusEl.textContent = '⏳ Generando regla Sigma...';
  output.textContent = 'Generando con DeepSeek...';
  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({technique, description})
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error';
      output.textContent = data.error;
    } else {
      statusEl.textContent = '✅ Regla generada';
      lastYaml = data.yaml || '';
      const txt = lastYaml + '\n\n## Explicación\n' + (data.explicacion || '');
      lastOutput = txt;
      lastMd =
        `# VP Sigma Generator — Regla Sigma\n\n` +
        `- Fecha: ${new Date().toLocaleString()}\n` +
        `- Técnica MITRE: ${technique}\n` +
        (description ? `- Descripción: ${description}\n` : '') +
        `\n## Regla Sigma (YAML)\n\n\`\`\`yaml\n${lastYaml}\n\`\`\`\n\n` +
        `## Explicación\n\n${data.explicacion || ''}\n`;
      output.textContent = txt;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red';
    output.textContent = String(e);
  } finally {
    btn.disabled = false; downloadYmlBtn.disabled = false; downloadMdBtn.disabled = false; copyBtn.disabled = false; clearBtn.disabled = false;
  }
});

downloadYmlBtn.addEventListener('click', () => {
  if (!lastYaml) { statusEl.textContent = '⚠️ Primero genera una regla.'; return; }
  download(makeFilename('yml'), lastYaml, 'text/yaml;charset=utf-8');
  statusEl.textContent = '💾 Regla .yml descargada';
});

downloadMdBtn.addEventListener('click', () => {
  if (!lastMd) { statusEl.textContent = '⚠️ Primero genera una regla.'; return; }
  download(makeFilename('md'), lastMd, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

copyBtn.addEventListener('click', async () => {
  if (!lastOutput) return;
  await navigator.clipboard.writeText(lastOutput);
  statusEl.textContent = '📋 Copiado al portapapeles';
});

clearBtn.addEventListener('click', () => {
  tech.value = '';
  desc.value = '';
  output.textContent = 'La regla Sigma aparecerá aquí...';
  statusEl.textContent = 'Listo para generar.';
  lastYaml = ''; lastMd = ''; lastOutput = '';
  tech.focus();
});
