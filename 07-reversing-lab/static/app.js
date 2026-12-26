const btn = document.getElementById('runBtn');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const codeEl = document.getElementById('code');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
let lastOutput = '';

btn.addEventListener('click', async () => {
  const code = codeEl.value.trim();
  if (!code) { statusEl.textContent = '⚠️ Pega código decompilado.'; return; }
  btn.disabled = true; copyBtn.disabled = true; clearBtn.disabled = true;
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
      output.textContent = data.reporte;
      lastOutput = data.reporte;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red'; output.textContent = String(e);
  } finally { btn.disabled = false; copyBtn.disabled = false; clearBtn.disabled = false; }
});

copyBtn.addEventListener('click', async () => {
  if (!lastOutput) return;
  await navigator.clipboard.writeText(lastOutput);
  statusEl.textContent = '📋 Copiado';
});

clearBtn.addEventListener('click', () => {
  codeEl.value = ''; output.textContent = 'El análisis aparecerá aquí...';
  statusEl.textContent = 'Listo para analizar.'; lastOutput = ''; codeEl.focus();
});
