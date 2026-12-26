const btn = document.getElementById('runBtn');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const emailEl = document.getElementById('email');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const badgeEl = document.getElementById('badge');
let lastOutput = '';

btn.addEventListener('click', async () => {
  const email = emailEl.value.trim();
  if (!email) { statusEl.textContent = '⚠️ Pega un correo.'; return; }
  btn.disabled = true; copyBtn.disabled = true; clearBtn.disabled = true;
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
      output.textContent = data.veredicto;
      lastOutput = data.veredicto;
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
  emailEl.value = ''; output.textContent = 'El veredicto aparecerá aquí...';
  statusEl.textContent = 'Listo para analizar.'; badgeEl.textContent = ''; lastOutput = ''; emailEl.focus();
});
