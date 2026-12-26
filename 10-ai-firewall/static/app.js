const btn = document.getElementById('runBtn');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const textEl = document.getElementById('text');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const badgeEl = document.getElementById('badge');

let lastOutput = '';

btn.addEventListener('click', async () => {
  const text = textEl.value.trim();
  if (!text) {
    statusEl.textContent = '⚠️ Ingresa un texto.';
    return;
  }
  btn.disabled = true; copyBtn.disabled = true; clearBtn.disabled = true;
  statusEl.textContent = '⏳ Analizando...';
  output.textContent = 'Analizando riesgos...';
  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({text})
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error';
      output.textContent = data.error;
    } else {
      statusEl.textContent = data.blocked ? '❌ BLOQUEADO' : '✅ SEGURO';
      badgeEl.textContent = data.blocked ? 'RIESGO ALTO' : 'SIN RIESGO';
      const txt =
        `Estado: ${data.status}\n\n` +
        `Texto sanitizado:\n${data.sanitized}\n\n` +
        `Motivos:\n- ` + (data.reasons || []).join('\n- ');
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
  statusEl.textContent = '📋 Copiado';
});

clearBtn.addEventListener('click', () => {
  textEl.value = '';
  output.textContent = 'El resultado aparecerá aquí...';
  statusEl.textContent = 'Listo para analizar.';
  badgeEl.textContent = '';
  lastOutput = '';
  textEl.focus();
});
