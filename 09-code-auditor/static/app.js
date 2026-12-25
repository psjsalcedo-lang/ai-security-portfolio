const btn = document.getElementById('runBtn');
const clearBtn = document.getElementById('clearBtn');
const input = document.getElementById('target');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const countsEl = document.getElementById('counts');

btn.addEventListener('click', async () => {
  const target = input.value.trim();
  if (!target) {
    statusEl.textContent = '⚠️ Ingresa una URL o ruta.';
    return;
  }

  btn.disabled = true;
  clearBtn.disabled = true;
  statusEl.textContent = '⏳ Auditando...';
  countsEl.textContent = '';
  output.textContent = 'Clonando y escaneando...';

  try {
    const res = await fetch('/api/audit', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({target})
    });
    const data = await res.json();

    if (data.error) {
      statusEl.textContent = '❌ Error';
      output.textContent = data.error + '\n' + (data.raw || '');
    } else {
      statusEl.textContent = '✅ Auditoría completada';
      countsEl.textContent =
        `Gitleaks: ${data.gitleaks_count} · Semgrep: ${data.semgrep_count}`;
      output.textContent = data.reporte;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red';
    output.textContent = String(e);
  } finally {
    btn.disabled = false;
    clearBtn.disabled = false;
  }
});

clearBtn.addEventListener('click', () => {
  input.value = '';
  output.textContent = 'Los resultados aparecerán aquí...';
  statusEl.textContent = 'Listo para escanear.';
  countsEl.textContent = '';
  input.focus();
});
