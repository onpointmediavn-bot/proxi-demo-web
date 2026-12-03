// Ảnh website giữ chỗ (vẽ bằng canvas) – dùng chung với bản 1
const PALETTES = [
  ['#015afc', '#02129b'], ['#fd7404', '#f71d4a'], ['#8604fb', '#032cfb'],
  ['#01a6fd', '#015afc'], ['#fcce04', '#fd7404'], ['#f71d4a', '#8604fb'], ['#02129b', '#0a0f2e'],
];
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawPerson(ctx, cx, top, h, fill) {
  // bóng người đơn giản (để minh hoạ nhân vật trong ảnh giữ chỗ)
  const u = h / 10; ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(cx, top + u * 1.1, u * 0.95, 0, Math.PI * 2); ctx.fill();
  roundRect(ctx, cx - u * 1.9, top + u * 2.3, u * 3.8, u * 4.2, u * 1.1); ctx.fill();
  roundRect(ctx, cx - u * 1.45, top + u * 5.8, u * 1.25, u * 4.2, u * 0.5); ctx.fill();
  roundRect(ctx, cx + u * 0.2, top + u * 5.8, u * 1.25, u * 4.2, u * 0.5); ctx.fill();
}
function drawShot(p, i, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d'); const s = W / 640;
  const [c1, c2] = PALETTES[p.mau % PALETTES.length];
  roundRect(ctx, 0, 0, W, H, 18 * s); ctx.save(); ctx.clip();
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const v = ctx.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(5,8,30,.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  // thanh menu giả
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(28 * s, 26 * s, 8 * s, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.45)';
  for (let k = 0; k < 3; k++) { roundRect(ctx, W - 230 * s + k * 52 * s, 22 * s, 40 * s, 7 * s, 3 * s); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.92)'; roundRect(ctx, W - 72 * s, 15 * s, 52 * s, 22 * s, 11 * s); ctx.fill();

  const variant = i % 4; const title = p.nghe.toUpperCase();
  ctx.textBaseline = 'alphabetic';
  if (variant === 0) {
    const sg = ctx.createRadialGradient(W * 0.72, H * 0.55, 10, W * 0.72, H * 0.55, H * 0.55);
    sg.addColorStop(0, 'rgba(255,255,255,.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    drawPerson(ctx, W * 0.72, H * 0.3, H * 0.72, 'rgba(8,12,40,.85)');
    ctx.fillStyle = '#fff'; ctx.font = `800 ${46 * s}px Saira`; wrapText(ctx, title, 34 * s, H * 0.42, W * 0.5, 48 * s);
    ctx.font = `400 ${15 * s}px "Be Vietnam Pro"`; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillText('[cần điền tên khách]', 34 * s, H * 0.78);
  } else if (variant === 1) {
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2 * s;
    for (let k = 1; k < 7; k++) { ctx.beginPath(); ctx.arc(W / 2, H * 0.58, k * 34 * s, 0, 7); ctx.stroke(); }
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = `italic 800 ${58 * s}px Saira`;
    ctx.fillText(title, W / 2, H * 0.62, W * 0.86);
    ctx.font = `400 ${15 * s}px "Be Vietnam Pro"`; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText('[cần điền tên khách]', W / 2, H * 0.74);
    ctx.textAlign = 'left';
  } else if (variant === 2) {
    const cw = (W - 34 * s * 2 - 24 * s) / 3;
    for (let k = 0; k < 3; k++) {
      const x = 34 * s + k * (cw + 12 * s), y = H * 0.4;
      const pg = ctx.createLinearGradient(x, y, x, y + H * 0.46);
      pg.addColorStop(0, 'rgba(255,255,255,.28)'); pg.addColorStop(1, 'rgba(0,0,0,.3)');
      ctx.fillStyle = pg; roundRect(ctx, x, y, cw, H * 0.46, 10 * s); ctx.fill();
      drawPerson(ctx, x + cw / 2, y + H * 0.09, H * 0.37, 'rgba(8,12,40,.55)');
    }
    ctx.fillStyle = '#fff'; ctx.font = `800 ${34 * s}px Saira`; ctx.fillText(title, 34 * s, H * 0.3);
  } else {
    const rg = ctx.createRadialGradient(W * 0.3, H * 0.58, 4, W * 0.3, H * 0.58, H * 0.42);
    rg.addColorStop(0, '#fff'); rg.addColorStop(0.25, '#fcce04'); rg.addColorStop(0.6, 'rgba(253,116,4,.6)'); rg.addColorStop(1, 'rgba(253,116,4,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = `800 ${40 * s}px Saira`; wrapText(ctx, title, W * 0.55, H * 0.45, W * 0.4, 42 * s);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; roundRect(ctx, W * 0.55, H * 0.68, 120 * s, 30 * s, 15 * s); ctx.fill();
    ctx.fillStyle = c2; ctx.font = `600 ${13 * s}px "Be Vietnam Pro"`; ctx.fillText('Đặt lịch', W * 0.55 + 32 * s, H * 0.68 + 20 * s);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2 * s; roundRect(ctx, 1, 1, W - 2, H - 2, 18 * s); ctx.stroke();
  return c;
}
function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = ''; let yy = y;
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t;
  }
  ctx.fillText(line, x, yy);
}
function loadImage(src) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
}
export async function makeShotCanvas(p, i, W, H) {
  if (p.anh) {
    try {
      const im = await loadImage(p.anh);
      const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
      roundRect(ctx, 0, 0, W, H, 18 * W / 640); ctx.clip();
      const r = Math.max(W / im.width, H / im.height); ctx.drawImage(im, (W - im.width * r) / 2, 0, im.width * r, im.height * r);
      return c;
    } catch { /* dùng ảnh giữ chỗ */ }
  }
  return drawShot(p, i, W, H);
}
