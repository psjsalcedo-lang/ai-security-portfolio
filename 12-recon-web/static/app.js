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
  return `VP-ReconWeb_${host}_${fecha}.${ext}`;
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
  lines.push(`# VP Recon Web — Informe de reconocimiento`);
  lines.push(``);
  lines.push(`- Fecha: ${new Date().toLocaleString()}`);
  lines.push(`- URL: ${d.url}`);
  lines.push(`- Host: ${d.host}`);
  lines.push(`- Código HTTP: ${d.status_code}`);
  lines.push(`- Servidor: ${d.server || 'No detectado'}`);
  lines.push(``);
  lines.push(`## DNS`);
  lines.push(`\`\`\`\n${JSON.stringify(d.dns, null, 2)}\n\`\`\``);
  lines.push(``);
  lines.push(`## Tecnologías detectadas`);
  lines.push((d.technologies || []).length ? d.technologies.map(t => `- ${t}`).join('\n') : '- Ninguna');
  lines.push(``);
  lines.push(`## Cabeceras de seguridad`);
  lines.push(`### Presentes`);
  const hp = d.headers_present || {};
  lines.push(Object.keys(hp).length ? Object.entries(hp).map(([k, v]) => `- ${k}: ${v}`).join('\n') : '- Ninguna');
  lines.push(``);
  lines.push(`### Faltantes`);
  lines.push((d.headers_missing || []).length ? d.headers_missing.map(h => `- ${h}`).join('\n') : '- Ninguna');
  lines.push(``);
  lines.push(`## TLS / SSL`);
  if (d.tls) {
    lines.push(`- Válido: ${d.tls.valid}`);
    lines.push(`- Protocolo: ${d.tls.protocol || 'N/A'}`);
    lines.push(`- Expira: ${d.tls.expires || 'N/A'}`);
    if (d.tls.error) lines.push(`- Error: ${d.tls.error}`);
  } else {
    lines.push('- No aplica (HTTP)');
  }
  lines.push(``);
  lines.push(`## nmap (puertos 80,443,8080,8443)`);
  lines.push(`\`\`\`\n${d.nmap || 'N/A'}\n\`\`\``);
  lines.push(``);
  lines.push(`## Formularios detectados`);
  lines.push(`- Cantidad: ${d.forms}`);
  lines.push(``);
  lines.push(`## Enlaces HTTP inseguros`);
  lines.push((d.http_links || []).length ? d.http_links.map(l => `- ${l}`).join('\n') : '- Ninguno');
  return lines.join('\n');
}

btn.addEventListener('click', async () => {
  const url = urlEl.value.trim();
  if (!url) { statusEl.textContent = '⚠️ Ingresa una URL.'; return; }
  btn.disabled = true; downloadMdBtn.disabled = true; downloadTxtBtn.disabled = true; clearBtn.disabled = true;
  statusEl.textContent = '⏳ Reconociendo...';
  output.textContent = 'Resolviendo DNS, revisando TLS, cabeceras y nmap...';
  try {
    const res = await fetch('/api/recon', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({url})
    });
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = '❌ Error'; output.textContent = data.error;
    } else {
      statusEl.textContent = '✅ Reconocimiento completado';
      badgeEl.textContent = `HTTP ${data.status_code}`;
      lastOutput = buildReport(data);
      output.textContent = lastOutput;
    }
  } catch (e) {
    statusEl.textContent = '❌ Error de red'; output.textContent = String(e);
  } finally { btn.disabled = false; downloadMdBtn.disabled = false; downloadTxtBtn.disabled = false; clearBtn.disabled = false; }
});

downloadMdBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero ejecuta el reconocimiento.'; return; }
  download(makeFilename('md'), lastOutput, 'text/markdown;charset=utf-8');
  statusEl.textContent = '💾 Informe .md descargado';
});

downloadTxtBtn.addEventListener('click', () => {
  if (!lastOutput) { statusEl.textContent = '⚠️ Primero ejecuta el reconocimiento.'; return; }
  download(makeFilename('txt'), lastOutput.replace(/^#+\s/gm, ''), 'text/plain;charset=utf-8');
  statusEl.textContent = '💾 Informe .txt descargado';
});

clearBtn.addEventListener('click', () => {
  urlEl.value = ''; output.textContent = 'Los resultados aparecerán aquí...';
  statusEl.textContent = 'Listo para reconocer.'; badgeEl.textContent = ''; lastOutput = ''; urlEl.focus();
});
