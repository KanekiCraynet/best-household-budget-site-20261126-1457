// Canvas charts drawn from the site's own data — no library, no network.
// Each draw function takes a <canvas> and plain data, sizes for the screen's
// pixel ratio, and paints. Called after a view renders.

export function drawDonut(canvas, slices) {
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 300;
  const h = canvas.clientHeight || 220;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  const total = slices.reduce((s, x) => s + x.value, 0);
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) / 2 - 14;
  if (total <= 0) {
    ctx.fillStyle = '#6b7c93';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No spending yet this month', cx, cy);
    return;
  }
  let a = -Math.PI / 2;
  for (const s of slices) {
    const sweep = (s.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a, a + sweep);
    ctx.closePath();
    ctx.fillStyle = s.color;
    ctx.fill();
    a += sweep;
  }
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#1d2b26';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('$' + Math.round(total).toLocaleString('en-US'), cx, cy - 2);
  ctx.fillStyle = '#5a6b62';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('spent in Nov', cx, cy + 16);
}

export function drawBars(canvas, rows) {
  // rows: [{label, income, spent}]
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 600;
  const h = canvas.clientHeight || 220;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  const max = Math.max(...rows.map((r) => Math.max(r.income, r.spent)), 1);
  const padL = 46;
  const padB = 22;
  const padT = 8;
  const plotW = w - padL - 8;
  const plotH = h - padT - padB;
  ctx.strokeStyle = '#dfe6df';
  ctx.fillStyle = '#5a6b62';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    const y = padT + plotH - (v / max) * plotH;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - 8, y);
    ctx.stroke();
    ctx.fillText('$' + Math.round(v / 1000) + 'k', padL - 6, y + 4);
  }
  const slot = plotW / rows.length;
  const bw = Math.min(22, (slot - 18) / 2);
  rows.forEach((r, i) => {
    const x0 = padL + i * slot + (slot - bw * 2 - 6) / 2;
    const ih = (r.income / max) * plotH;
    const sh = (r.spent / max) * plotH;
    ctx.fillStyle = '#2f6f5e';
    ctx.fillRect(x0, padT + plotH - ih, bw, ih);
    ctx.fillStyle = '#c96f4a';
    ctx.fillRect(x0 + bw + 6, padT + plotH - sh, bw, sh);
    ctx.fillStyle = '#1d2b26';
    ctx.textAlign = 'center';
    ctx.fillText(r.label, padL + i * slot + slot / 2, h - 6);
  });
}
