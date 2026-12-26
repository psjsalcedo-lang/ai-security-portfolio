const btn = document.getElementById('runBtn');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const tech = document.getElementById('technique');
const desc = document.getElementById('description');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');

let lastOutput = '';

btn.addEventListener('click', async () => {
  const technique = tech.value.trim();
  const description = desc.value.trim();
  if (!technique) {
    statusEl.textContent = '⚠️ Ingresa una técnica MITRE.';
    return;
  }
  btn.disabled = true; copyBtn.disabled = true; clearBtn.disabled = true;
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
      const txt = (data.yaml || '') + '\n\n## Explicación\n' + (data.explicacion || '');
      output.textContent = txt;
      lastOutput = txt;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red';
    output.textContent = String(e);
  } finally {
    btn.disabled = false; copyBtn.disabled = false; clearBtn.disabled = false;
  }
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
  lastOutput = '';
  tech.focus();
});
