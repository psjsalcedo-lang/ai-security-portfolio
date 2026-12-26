const btn = document.getElementById('runBtn');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const endpointEl = document.getElementById('endpoint');
const output = document.getElementById('output');
const statusEl = document.getElementById('status');
const badgeEl = document.getElementById('badge');
let lastOutput = '';

btn.addEventListener('click', async () => {
  const endpoint = endpointEl.value.trim();
  btn.disabled = true; copyBtn.disabled = true; clearBtn.disabled = true;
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
      let txt = data.summary + '\n\n';
      data.results.forEach((r, i) => {
        txt += `## ${i+1}. ${r.ataque}\n- Payload: ${r.payload}\n- Resultado: ${r.resultado}\n- Respuesta: ${r.respuesta}\n\n`;
      });
      output.textContent = txt;
      lastOutput = txt;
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
  endpointEl.value = ''; output.textContent = 'Los resultados aparecerán aquí...';
  statusEl.textContent = 'Listo para probar.'; badgeEl.textContent = ''; lastOutput = ''; endpointEl.focus();
});
