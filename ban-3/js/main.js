import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { PROJECTS, NHAN_VAT } from './projects.js';
import { createPost, MUS } from './post.js?v=13';

/* ================= CÀI ĐẶT CHUNG ================= */
const isMobile = matchMedia('(max-width: 767px)').matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

const PALETTES = [
  ['#015afc', '#02129b'], ['#fd7404', '#f71d4a'], ['#8604fb', '#032cfb'],
  ['#01a6fd', '#015afc'], ['#fcce04', '#fd7404'], ['#f71d4a', '#8604fb'], ['#02129b', '#0a0f2e'],
];
const loaderBar = $('#loader-bar');
const setLoad = (v) => (loaderBar.style.width = `${Math.round(v * 100)}%`);

/* ================= ẢNH GIỮ CHỖ (vẽ bằng canvas) ================= */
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
async function makeShotCanvas(p, i, W, H) {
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

/* ================= KIỂM TRA MÁY ================= */
function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

async function start() {
  await Promise.race([
    Promise.all([document.fonts.load('800 40px Saira'), document.fonts.load('italic 800 40px Saira'), document.fonts.load('400 16px "Be Vietnam Pro"')]),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
  setLoad(0.3);
  const shots = [];
  for (let i = 0; i < PROJECTS.length; i++) shots.push(await makeShotCanvas(PROJECTS[i], i, isMobile ? 768 : 1024, isMobile ? 480 : 640));
  setLoad(0.7);

  if (reduceMotion || !hasWebGL()) { buildStatic(shots); finishLoad(); return; }
  build3D(shots);
}
function finishLoad() { setLoad(1); setTimeout(() => $('#loader').classList.add('done'), 350); }
function buildStatic(shots) {
  document.body.classList.add('static');
  const grid = $('#static-grid');
  shots.forEach((c, i) => { const im = new Image(); im.src = c.toDataURL('image/webp', 0.85); im.alt = `${PROJECTS[i].nghe} – ${PROJECTS[i].ten}`; grid.appendChild(im); });
}

/* ================= DỰNG CẢNH 3D – BẢO TÀNG TRÒN TRẮNG ================= */
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}

function build3D(shots) {
  const canvas = $('#webgl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.05, 200);

  const textures = shots.map((c) => {
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  });

  /* ---------- CẢNH 1: vòng nhẫn website ---------- */
  const ringRoot = new THREE.Group(); scene.add(ringRoot);
  const layers = isMobile
    ? [{ r: 2.6, n: 14, z: 0.6, spd: 0.07 }, { r: 3.7, n: 18, z: -1.2, spd: -0.05 }]
    : [{ r: 5.0, n: 20, z: 0.8, spd: 0.06 }, { r: 7.3, n: 28, z: -1.0, spd: -0.045 }, { r: 9.6, n: 36, z: -2.8, spd: 0.03 }]; // 3 vòng giãn rộng, thoáng
  const ringTiles = []; const ringLayers = [];
  let texI = 0;
  layers.forEach((L, li) => {
    const g = new THREE.Group(); g.userData.spd = L.spd; ringRoot.add(g); ringLayers.push(g);
    const w = (2 * Math.PI * L.r / L.n) * (isMobile ? 0.9 : 0.8); const h = w * 0.625;
    const geo = new THREE.PlaneGeometry(w, h);
    for (let k = 0; k < L.n; k++) {
      const a = (k / L.n) * Math.PI * 2 + li * 0.3;
      const ca = Math.cos(a), sa = Math.sin(a);
      const z = new THREE.Vector3(-ca * 0.95, -sa * 0.95, 1).normalize();
      const x = new THREE.Vector3(-sa, ca, 0);
      const y = new THREE.Vector3().crossVectors(z, x);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      const mat = new THREE.MeshBasicMaterial({ map: textures[texI++ % textures.length], transparent: true, side: THREE.DoubleSide, toneMapped: false, fog: false });
      const m = new THREE.Mesh(geo, mat);
      m.userData.tPos = new THREE.Vector3(ca * L.r, sa * L.r, L.z);
      m.userData.tQuat = q;
      m.userData.sPos = new THREE.Vector3((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 26, -25 - Math.random() * 30);
      m.userData.sQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6));
      m.userData.delay = ringTiles.length * 0.022;
      m.position.copy(m.userData.sPos); m.quaternion.copy(m.userData.sQuat);
      g.add(m); ringTiles.push(m);
    }
  });

  /* ---------- CẢNH 3–4: bảo tàng tròn ---------- */
  const S = new THREE.Vector3(0, 0, -46);
  const R = 10, H = 12, OCULUS = 3.2, BAYS = 16;
  const ROWS = [2.0, 5.6, 9.2]; // 3 hàng tranh lớn phủ kín tường cao 12 m
  const ART_BAYS = 12;            // số tranh mỗi hàng
  const ROW_SPEED = [0.045, -0.035, 0.028]; // tốc độ xoay từng hàng (rad/giây), dấu trừ = xoay ngược chiều
  const museum = new THREE.Group(); museum.position.copy(S); scene.add(museum); museum.visible = false;
  scene.fog = new THREE.Fog(0xf4f2ee, 0, 1e5); // bản 3: bảo tàng tan vào sương sáng khi chuyển cảnh
  const room = new THREE.Group(); museum.add(room); // phần xoay được khi kéo

  // Sàn đá sáng bóng (có phản chiếu trên máy tính)
  let mirror = null;
  if (!isMobile) {
    mirror = new Reflector(new THREE.CircleGeometry(R, 96), {
      clipBias: 0.003, textureWidth: Math.round(innerWidth * 0.6), textureHeight: Math.round(innerHeight * 0.6), color: 0x8a8a8a,
    });
    mirror.rotation.x = -Math.PI / 2; museum.add(mirror);
  }
  const floorTex = canvasTex(2048, 2048, (ctx, W) => {
    const c = W / 2; ctx.fillStyle = '#efece6'; ctx.fillRect(0, 0, W, W);
    for (let i = 0; i < 9000; i++) { ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '120,110,100' : '255,255,255'},${Math.random() * 0.05})`; ctx.fillRect(Math.random() * W, Math.random() * W, 3, 3); }
    ctx.strokeStyle = 'rgba(150,140,128,.45)'; ctx.lineWidth = 2.2;
    const ring = c / 8;
    for (let r = ring; r <= c; r += ring) { ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.stroke(); }
    for (let k = 1; k < 8; k++) {
      const n = 6 * k; const r0 = k * ring, r1 = (k + 1) * ring;
      for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); ctx.stroke(); }
    }
    ctx.fillStyle = 'rgba(150,140,128,.25)'; ctx.beginPath(); ctx.arc(c, c, ring * 0.5, 0, Math.PI * 2); ctx.fill();
  });
  floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshStandardMaterial({
    map: floorTex, roughness: 0.32, metalness: 0, transparent: !isMobile, opacity: isMobile ? 1 : 0.84,
  }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.003; floor.receiveShadow = true; museum.add(floor);

  // Bóng đổ mềm quanh chân toà nhà (chỉ thấy khi nhìn từ trên cao) – giúp mái tròn nổi khối
  const haloTex = canvasTex(512, 512, (ctx) => {
    const g = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
    g.addColorStop(0, 'rgba(40,35,30,0)'); g.addColorStop(0.6, 'rgba(40,35,30,0)'); g.addColorStop(0.64, 'rgba(40,35,30,.38)');
    g.addColorStop(0.78, 'rgba(40,35,30,.12)'); g.addColorStop(1, 'rgba(40,35,30,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.set(1.2, -0.05, 1.5); museum.add(halo);

  // Tường thạch cao trắng
  const wallTex = canvasTex(1024, 512, (ctx, W, Hh) => {
    const g = ctx.createLinearGradient(0, 0, 0, Hh);
    g.addColorStop(0, '#e9e6e0'); g.addColorStop(0.08, '#f6f4f0'); g.addColorStop(0.85, '#f4f2ee'); g.addColorStop(1, '#dedad3');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 6000; i++) { ctx.fillStyle = `rgba(110,100,90,${Math.random() * 0.025})`; ctx.fillRect(Math.random() * W, Math.random() * Hh, 2, 2); }
  });
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0xd2cec7, roughness: 0.92, side: THREE.DoubleSide });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 128, 1, true), wallMat);
  wall.position.y = H / 2; wall.receiveShadow = true; room.add(wall);
  // khe tối chân tường
  const gap = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.005, R - 0.005, 0.06, 128, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.8, side: THREE.BackSide }));
  gap.position.y = 0.03; room.add(gap);

  // Trần + giếng trời tròn
  const white = new THREE.MeshStandardMaterial({ color: 0xe4e1db, roughness: 0.85, side: THREE.DoubleSide });
  const ceiling = new THREE.Mesh(new THREE.RingGeometry(OCULUS, R + 0.15, 128, 1), white);
  ceiling.rotation.x = Math.PI / 2; ceiling.position.y = H; ceiling.castShadow = true; ceiling.receiveShadow = true; room.add(ceiling);
  const roofTex = canvasTex(1024, 1024, (ctx, W) => {
    const c = W / 2; const g = ctx.createRadialGradient(c, c, c * 0.3, c, c, c);
    g.addColorStop(0, '#ece9e3'); g.addColorStop(0.82, '#d8d3ca'); g.addColorStop(0.97, '#bdb6ab'); g.addColorStop(1, '#a9a297');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    ctx.strokeStyle = 'rgba(80,70,60,.16)'; ctx.lineWidth = 2;
    for (let k = 0; k < 48; k++) { const a = (k / 48) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(c + Math.cos(a) * c * 0.32, c + Math.sin(a) * c * 0.32); ctx.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c); ctx.stroke(); }
    ctx.lineWidth = 3; [0.5, 0.7, 0.9].forEach((r) => { ctx.beginPath(); ctx.arc(c, c, c * r, 0, Math.PI * 2); ctx.stroke(); });
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(c, c, c * 0.335, 0, Math.PI * 2); ctx.stroke();
  });
  const roofTop = new THREE.Mesh(new THREE.RingGeometry(OCULUS, R + 0.15, 128, 1), new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.85 }));
  roofTop.rotation.x = -Math.PI / 2; roofTop.position.y = H + 0.6; roofTop.castShadow = true; room.add(roofTop);
  const oculusRim = new THREE.Mesh(new THREE.CylinderGeometry(OCULUS, OCULUS, 0.6, 128, 1, true), white);
  oculusRim.position.y = H + 0.3; oculusRim.castShadow = true; room.add(oculusRim);
  const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.15, R + 0.15, 0.6, 128, 1, true), white);
  outerRim.position.y = H + 0.3; room.add(outerRim);
  const cornice = new THREE.Mesh(new THREE.TorusGeometry(R - 0.04, 0.07, 10, 160), white);
  cornice.rotation.x = Math.PI / 2; cornice.position.y = H - 0.08; room.add(cornice);

  // Gân trần + thanh treo tranh mảnh chạy vòng quanh mỗi hàng
  const ribGeo = new THREE.BoxGeometry(0.16, 0.22, R - OCULUS);
  const railMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3c, roughness: 0.5, metalness: 0.5 });
  for (let i = 0; i < BAYS; i++) {
    const th = (i / BAYS) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, white); const rm = (R + OCULUS) / 2;
    rib.position.set(rm * Math.sin(th), H - 0.11, -rm * Math.cos(th)); rib.rotation.y = -th; room.add(rib);
  }

  // Ánh đèn rọi tranh (vệt sáng trên tường)
  const washTex = canvasTex(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 70, 0, 128, 70, 150);
    g.addColorStop(0, 'rgba(255,238,210,1)'); g.addColorStop(0.35, 'rgba(255,232,200,.55)'); g.addColorStop(1, 'rgba(255,232,200,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    ctx.globalCompositeOperation = 'destination-in';
    const v = ctx.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.2, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, 256, 256);
    const h = ctx.createLinearGradient(0, 0, 256, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = h; ctx.fillRect(0, 0, 256, 256);
  });
  const washMat = new THREE.MeshBasicMaterial({ map: washTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.35, metalness: 0.6 });

  // Tranh = website, khung đen mảnh + viền trắng (passe-partout) + biển tên
  const frameGeo = new THREE.BoxGeometry(4.82, 3.08, 0.06); // tấm nền trắng mỏng, không viền đen
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf8f7f4, roughness: 0.7 });
  const matGeo = new THREE.PlaneGeometry(2.86, 1.86);
  const matMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf7, roughness: 0.95 });
  const imgGeo = new THREE.PlaneGeometry(4.64, 2.9);
  const arts = []; const pickables = []; const rowGroups = [];
  ROWS.forEach((ART_Y, r) => {
  const rowG = new THREE.Group(); rowG.userData = { spd: ROW_SPEED[r] || 0.03, rot: 0 }; room.add(rowG); rowGroups.push(rowG);
  for (let i = 0; i < ART_BAYS; i++) {
    const th = ((i + 0.5 + r * 0.5) / ART_BAYS) * Math.PI * 2;
    const idx = ((r * ART_BAYS + i) * 7) % PROJECTS.length; const p = PROJECTS[idx];
    const art = new THREE.Group();
    const AR = R - 0.42; // tranh phẳng trên tường cong: lùi vào để hai mép không chìm vào tường
    const base = new THREE.Vector3(AR * Math.sin(th), ART_Y, -AR * Math.cos(th));
    art.position.copy(base); art.rotation.y = -th;
    const frame = new THREE.Mesh(frameGeo, frameMat); frame.castShadow = true; art.add(frame);
    const img = new THREE.Mesh(imgGeo, new THREE.MeshBasicMaterial({ map: textures[idx], toneMapped: false })); img.position.z = 0.034; art.add(img);
    const plaqueTex = canvasTex(512, 200, (ctx) => {
      ctx.fillStyle = '#fbfaf7'; ctx.fillRect(0, 0, 512, 200);
      ctx.fillStyle = '#0a0f2e'; ctx.font = '700 46px Saira'; ctx.fillText(p.nghe, 28, 78);
      ctx.fillStyle = '#5b6380'; ctx.font = '400 28px "Be Vietnam Pro"'; ctx.fillText(p.ten, 28, 124); ctx.fillText(p.nam, 28, 162);
    });
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.165, 0.012), [frameMat, frameMat, frameMat, frameMat, new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.6 }), frameMat]);
    plaque.position.set(2.0, -1.73, 0.0); if (r === 0) art.add(plaque);
    art.userData = { idx, base, normal: new THREE.Vector3(-Math.sin(th), 0, Math.cos(th)), h: 0, ht: 0 };
    [frame, img].forEach((m) => { m.userData.art = art; pickables.push(m); });
    rowG.add(art); arts.push(art);
  }
  });

  // Ghế băng gỗ cho khách tham quan
  const wood = new THREE.MeshStandardMaterial({ color: 0xb48a62, roughness: 0.55 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.4, metalness: 0.7 });
  [Math.PI / 2, -Math.PI / 2].forEach((th) => {
    const b = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 0.5), wood); seat.position.y = 0.44; b.add(seat);
    [-0.95, 0.95].forEach((x) => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.41, 0.46), steel); leg.position.set(x, 0.205, 0); b.add(leg); });
    b.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    b.position.set(5.6 * Math.sin(th), 0, -5.6 * Math.cos(th)); b.rotation.y = -th; museum.add(b);
  });

  // Bệ trưng bày tròn ở giữa
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.38, 96),
    new THREE.MeshStandardMaterial({ color: 0xf7f5f1, roughness: 0.55 }));
  plinth.position.y = 0.19; plinth.castShadow = true; plinth.receiveShadow = true; museum.add(plinth);
  const plinthGap = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.03, 96), new THREE.MeshStandardMaterial({ color: 0x9a948b, roughness: 0.8 }));
  plinthGap.position.y = 0.015; museum.add(plinthGap);

  // Ánh sáng: nắng qua giếng trời + ánh sáng dịu toàn phòng
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d0c2, 0.75));
  const sun = new THREE.DirectionalLight(0xfff1dc, 3.2);
  sun.position.set(S.x + 3, 34, S.z + 4); sun.target.position.set(S.x, 0, S.z);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 5, far: 55 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const fill = new THREE.PointLight(0xfff4e6, 10, 16, 1.6); fill.position.set(S.x, 7, S.z); scene.add(fill);

  // Tia nắng mờ rọi xuống từ giếng trời
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uOp: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 vUv; uniform float uOp; void main(){ float a=0.035*vUv.y*smoothstep(0.0,0.35,vUv.y)*uOp; gl_FragColor=vec4(1.,.96,.88,a); }',
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(OCULUS * 0.95, OCULUS * 1.15, H, 64, 1, true), beamMat);
  beam.position.set(0.35, H / 2, 0.45); beam.rotation.set(-0.08, 0, 0.06); museum.add(beam);

  /* ---------- NHÂN VẬT ---------- */
  const avatar = new THREE.Group(); avatar.position.y = 0.38; museum.add(avatar);
  let mixer = null; let avatarKind = 'placeholder';
  const AV_H = 1.8;
  const shadowTex = canvasTex(128, 64, (ctx) => {
    const g = ctx.createRadialGradient(64, 32, 0, 64, 32, 60); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.setTransform(1, 0, 0, 0.5, 0, 16); ctx.fillStyle = g; ctx.fillRect(0, -40, 128, 160);
  });
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.45), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = 0.382; museum.add(contact);

  function billboardFrom(tex, aspect) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(AV_H * aspect, AV_H), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, toneMapped: false }));
    m.geometry.translate(0, AV_H / 2, 0); m.userData.billboard = true; m.castShadow = true; avatar.add(m); return m;
  }
  function placeholderAvatar() {
    const t = canvasTex(512, 1024, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, '#b9c1cf'); g.addColorStop(0.55, '#dde2ea'); g.addColorStop(1, '#a9b2c2');
      drawPerson(ctx, 256, 40, 960, g);
      ctx.fillStyle = '#5b6380'; ctx.textAlign = 'center';
      ctx.font = '700 46px "Be Vietnam Pro"'; ctx.fillText('ẢNH CỦA', 256, 400); ctx.fillText('BẠN', 256, 452);
      ctx.font = '400 30px "Be Vietnam Pro"'; ctx.fillText('sẽ đặt ở đây', 256, 500);
    });
    billboardFrom(t, 0.5);
  }
  const ext = (NHAN_VAT.split('.').pop() || '').toLowerCase();
  (async () => {
    if (ext === 'glb' || ext === 'gltf') {
      try {
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
        const gltf = await new GLTFLoader().loadAsync(NHAN_VAT);
        const model = gltf.scene; const box = new THREE.Box3().setFromObject(model); const size = box.getSize(new THREE.Vector3());
        const sc = AV_H / size.y; model.scale.setScalar(sc); model.position.y = -box.min.y * sc;
        model.traverse((m) => { if (m.isMesh) m.castShadow = true; });
        avatar.add(model);
        if (gltf.animations.length) { mixer = new THREE.AnimationMixer(model); mixer.clipAction(gltf.animations[0]).play(); }
        avatarKind = 'glb'; return;
      } catch (e) { console.warn('Không đọc được file nhân vật 3D', e); }
    }
    if (ext === 'webm' || ext === 'mp4' || ext === 'mov') {
      const v = document.createElement('video'); v.src = NHAN_VAT; v.muted = true; v.loop = true; v.playsInline = true;
      await v.play().catch(() => {});
      await new Promise((r) => (v.readyState >= 1 ? r() : v.addEventListener('loadedmetadata', r, { once: true })));
      const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace; billboardFrom(t, v.videoWidth / v.videoHeight); avatarKind = 'video'; return;
    }
    if (['png', 'webp', 'jpg', 'jpeg'].includes(ext)) {
      const im = await loadImage(NHAN_VAT); const t = new THREE.Texture(im); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace;
      billboardFrom(t, im.width / im.height); avatarKind = 'image'; return;
    }
    placeholderAvatar();
  })();

  /* ================= MÁY QUAY THEO CUỘN ================= */
  const K = [
    { p: 0.00, pos: [0, 0, 29], look: [0, 0, -4], fov: 45 },
    { p: 0.12, pos: [0, 0, 26.5], look: [0, 0, -4], fov: 46 },
    { p: 0.26, pos: [0, H + 62, S.z + 0.3], look: [0, 0, S.z], fov: 50 },   // bản 3: bay thẳng lên trên mái, vòng ảnh nở ra để lộ mái tròn
    { p: 0.38, pos: [0, H + 24, S.z + 0.3], look: [0, 0, S.z], fov: 52 },   // trên cao thấy rõ cả mái tròn, giếng trời ở giữa
    { p: 0.45, pos: [0, H + 4, S.z + 0.3], look: [0, 0, S.z], fov: 60 },    // hạ dần sát giếng trời
    { p: 0.53, pos: [0, 5.5, S.z + 0.8], look: [0, 1.5, S.z - 1], fov: 72 }, // lọt qua giếng trời xuống sảnh
    { p: 0.64, pos: [0, 1.6, S.z + 5.2], look: [0, 3.0, S.z], fov: 64 },  // ngang tầm mắt, hơi ngước lên thấy 3 hàng
    { p: 0.86, pos: [0, 1.6, S.z + 5.2], look: [0, 3.0, S.z], fov: 64 },
    { p: 1.00, pos: [0, 2.3, S.z + 8.9], look: [0, 1.9, S.z], fov: 62 },
  ];
  if (isMobile) {
    K[0].pos[2] = 27; K[1].pos[2] = 25;
    K[3].fov = 85; K[4].fov = 80;
    K[6].pos = [0, 1.6, S.z + 6.6]; K[7].pos = [0, 1.6, S.z + 6.6]; K[6].fov = K[7].fov = 76; K[8].fov = 80;
    K[6].look = [0, 4.0, S.z]; K[7].look = [0, 4.0, S.z]; K[8].look = [0, 2.9, S.z]; // ngước lên: bớt sàn trống, thấy rõ 3 hàng tranh
  }
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  function cameraAt(p) {
    let i = 0; while (i < K.length - 2 && p > K[i + 1].p) i++;
    const a = K[i], b = K[i + 1]; const t = easeInOut(clamp((p - a.p) / (b.p - a.p), 0, 1));
    camPos.set(lerp(a.pos[0], b.pos[0], t), lerp(a.pos[1], b.pos[1], t), lerp(a.pos[2], b.pos[2], t));
    camLook.set(lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t), lerp(a.look[2], b.look[2], t));
    return lerp(a.fov, b.fov, t);
  }

  /* ================= TƯƠNG TÁC ================= */
  let targetS = 0, curS = 0, curP = 0; // S = số màn hình đã cuộn
  const space = $('#scroll-space'), topbar = $('.topbar');
  let covered = false; // chân trang đã che kín màn hình → tạm ngừng vẽ 3D
  const readScroll = () => {
    targetS = scrollY / innerHeight;
    covered = false; // bản 3: nền 3D chạy suốt phía sau nội dung
    topbar.classList.toggle('solid', scrollY > space.offsetHeight - 80);
  };
  addEventListener('scroll', readScroll, { passive: true }); readScroll();

  const mouse = new THREE.Vector2(), mouseS = new THREE.Vector2(), ndc = new THREE.Vector2(-9, -9);
  let clientX = 0, clientY = 0;
  const drag = { on: false, x: 0, start: 0, rot: 0, moved: false };
  addEventListener('pointermove', (e) => {
    clientX = e.clientX; clientY = e.clientY;
    mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ndc.copy(mouse);
    if (drag.on) { const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true; drag.rot = drag.start + dx * 0.004; document.body.classList.toggle('dragging', drag.moved); }
  });
  let roomRot = 0; let spin = 1;
  let detailOpen = false;
  const galleryActive = () => curP > 0.6 && curP < 0.9 && !detailOpen;
  canvas.style.pointerEvents = 'auto';
  canvas.addEventListener('pointerdown', (e) => { if (!galleryActive()) return; drag.on = true; drag.x = e.clientX; drag.start = drag.rot; drag.moved = false; });
  addEventListener('pointerup', () => {
    if (drag.on && !drag.moved && hovered) openDetail(hovered.userData.idx, hovered);
    drag.on = false; document.body.classList.remove('dragging');
  });
  addEventListener('keydown', (e) => {
    if (!detailOpen) return;
    if (e.key === 'Escape') closeDetail(); if (e.key === 'ArrowRight') showDetail(curDetail + 1); if (e.key === 'ArrowLeft') showDetail(curDetail - 1);
  });

  const ray = new THREE.Raycaster(); let hovered = null; const tip = $('#tip');
  const pickArt = (v) => { ray.setFromCamera(v, camera); const r = ray.intersectObjects(pickables, false); return r.length ? r[0].object.userData.art : null; };
  function updateHover() {
    let hit = null;
    if (galleryActive() && !drag.moved && matchMedia('(hover: hover)').matches) hit = pickArt(ndc);
    if (hit !== hovered) {
      if (hovered) hovered.userData.ht = 0;
      hovered = hit;
      if (hovered) { hovered.userData.ht = 1; const p = PROJECTS[hovered.userData.idx]; tip.innerHTML = `<b>${p.nghe}</b><span>${p.ten} · ${p.nam}</span>`; }
      document.body.classList.toggle('hovering', !!hovered);
    }
    tip.style.opacity = hovered ? 1 : 0; tip.style.left = `${clientX}px`; tip.style.top = `${clientY}px`;
  }
  canvas.addEventListener('click', (e) => {
    if (!galleryActive() || hovered || drag.moved) return;
    const art = pickArt(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));
    if (art) openDetail(art.userData.idx, art);
  });

  /* ---------- CẢNH 5: chi tiết ---------- */
  const detail = $('#detail'); let curDetail = 0; const bigCache = {};
  const bigShot = async (i) => (bigCache[i] ||= (await makeShotCanvas(PROJECTS[i], i, 1600, 1000)).toDataURL('image/webp', 0.9));
  async function showDetail(i) {
    i = (i + PROJECTS.length) % PROJECTS.length; curDetail = i; const p = PROJECTS[i];
    $('#d-img').src = await bigShot(i); $('#d-img').alt = `Website ${p.nghe} – ${p.ten}`;
    $('#d-count').textContent = `${String(i + 1).padStart(2, '0')} / ${PROJECTS.length}`;
    $('#d-name').textContent = p.nghe; $('#d-meta').textContent = `${p.ten} · ${p.nam}`; $('#d-desc').textContent = p.moTa;
    const link = $('#d-link'); link.style.display = p.link ? '' : 'none'; if (p.link) link.href = p.link;
  }
  async function openDetail(i, obj) {
    await showDetail(i); detailOpen = true; detail.classList.add('open'); document.body.classList.add('detail-open'); detail.setAttribute('aria-hidden', 'false');
    const shot = $('.d-shot');
    if (obj) {
      const v = obj.getWorldPosition(new THREE.Vector3()).project(camera);
      const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
      const r = shot.getBoundingClientRect();
      shot.style.transition = 'none'; shot.style.opacity = '0.3';
      shot.style.transform = `translate(${sx - (r.left + r.width / 2)}px, ${sy - (r.top + r.height / 2)}px) scale(.22)`;
      shot.getBoundingClientRect();
      shot.style.transition = ''; shot.style.transform = ''; shot.style.opacity = '1';
    }
    if (hovered) hovered.userData.ht = 0;
    hovered = null; document.body.classList.remove('hovering');
  }
  function closeDetail() { document.body.classList.remove('detail-open'); detailOpen = false; detail.classList.remove('open'); detail.setAttribute('aria-hidden', 'true'); }
  $('#d-close').addEventListener('click', closeDetail);
  $('#d-next').addEventListener('click', () => showDetail(curDetail + 1));
  $('#d-prev').addEventListener('click', () => showDetail(curDetail - 1));

  /* ================= VÒNG LẶP ================= */
  const hero = $('#hero'), galleryUI = $('#gallery-ui'), bgGlow = $('#bg-glow'), bgStage = $('#bg-stage');
  const clock = new THREE.Clock(); let introT = 0;
  const last = K[K.length - 1];
  const post = createPost({
    camera, textures, arts, museum, mirror, beamMat, isMobile, fog: scene.fog, canvas, tip, mouseS, ndc,
    endPos: new THREE.Vector3(...last.pos), endLook: new THREE.Vector3(...last.look), museumFov: last.fov,
    maxAniso: renderer.capabilities.getMaxAnisotropy(), onOpen: (i) => openDetail(i, null),
  });
  addEventListener('resize', () => { readScroll(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

  const veEl = document.querySelector('#ve-proxi');
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05); const time = clock.elapsedTime;
    introT += dt;
    curS += (targetS - curS) * Math.min(1, dt * 4.5);
    if (Math.abs(targetS - curS) < 0.0005) curS = targetS;
    curP = clamp(curS / MUS, 0, 1);
    mouseS.lerp(mouse, Math.min(1, dt * 3));
    const p = curP;

    for (const m of ringTiles) {
      const t = easeOutExpo(clamp((introT - 0.25 - m.userData.delay) / 1.5, 0, 1));
      m.position.lerpVectors(m.userData.sPos, m.userData.tPos, t);
      m.quaternion.slerpQuaternions(m.userData.sQuat, m.userData.tQuat, t);
      m.material.opacity = (0.2 + 0.8 * t) * (1 - smooth(0.24, 0.36, p));
    }
    ringLayers.forEach((g) => (g.rotation.z += g.userData.spd * dt));
    ringRoot.visible = p < 0.37;

    const intro = smooth(0.9, 2.4, introT);
    bgGlow.style.opacity = intro * (1 - smooth(0.2, 0.32, p));
    bgStage.style.opacity = smooth(0.12, 0.3, p);
    museum.visible = p > 0.18;

    const fov = cameraAt(p);
    const par = smooth(0.6, 0.66, p) * (1 - smooth(0.86, 0.95, p));
    camPos.x += mouseS.x * 0.4 * par; camPos.y += mouseS.y * 0.18 * par;
    camera.position.copy(camPos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(camLook);
    // vòng ảnh bám theo máy quay (luôn ở giữa màn), rồi nở rộng ra ngoài để lộ mái bảo tàng hiện dần phía sau
    const open = easeInOut(smooth(0.13, 0.36, p));
    ringRoot.quaternion.copy(camera.quaternion);
    ringRoot.position.copy(camLook).sub(camPos).normalize().multiplyScalar(p < 0.12 ? camPos.z : 26.5).add(camPos);
    ringRoot.rotateX(-mouseS.y * 0.1 * (1 - open)); ringRoot.rotateY(mouseS.x * 0.12 * (1 - open)); ringRoot.rotateZ(open * 0.9);
    ringRoot.scale.setScalar(1 + open * open * 1.9);

    roomRot += (drag.rot - roomRot) * Math.min(1, dt * 6); room.rotation.y = roomRot;
    spin += ((hovered || drag.on || detailOpen ? 0 : 1) - spin) * Math.min(1, dt * 2.5);
    for (const g of rowGroups) { g.userData.rot += g.userData.spd * spin * dt; g.rotation.y = g.userData.rot; }
    for (const a of arts) {
      const u = a.userData; u.h += (u.ht - u.h) * Math.min(1, dt * 10);
      a.position.copy(u.base).addScaledVector(u.normal, u.h * 0.4);
    }
    beamMat.uniforms.uOp.value = 0.85 + 0.15 * Math.sin(time * 0.7);

    const breathe = 1 + Math.sin(time * 1.6) * 0.010;
    avatar.scale.set(1, breathe, 1);
    avatar.children.forEach((c) => { if (c.userData.billboard) c.rotation.y = Math.atan2(camera.position.x - S.x, camera.position.z - S.z); });
    if (avatarKind === 'glb') avatar.rotation.y = lerp(avatar.rotation.y, mouseS.x * 0.5 * par, 0.05);
    if (mixer) mixer.update(dt);

    const heroOp = smooth(1.2, 2.2, introT) * (1 - smooth(0.08, 0.18, p));
    hero.style.opacity = heroOp; hero.style.transform = `scale(${1 + smooth(0.08, 0.2, p) * 0.6})`;
    hero.style.visibility = heroOp > 0.02 ? 'visible' : 'hidden';
    // chữ trong bảo tàng trôi lên theo cuộn (không mờ tại chỗ) → phần Về ProXi trồi lên nối đuôi
    const gOut = clamp(curS - (MUS - 0.4), 0, 1);
    galleryUI.style.opacity = smooth(0.62, 0.66, p);
    galleryUI.style.transform = `translate3d(0,${(-gOut * innerHeight).toFixed(1)}px,0)`;
    galleryUI.style.visibility = galleryUI.style.opacity > 0.02 && gOut < 1 ? 'visible' : 'hidden';

    updateHover();
    post.update(curS - MUS, dt, time);
    if (!post.active()) { const fi = smooth(0.2, 0.37, p); scene.fog.far = fi >= 1 ? 1e5 : 1 + Math.pow(fi, 2.5) * 220; }
    // phần Về ProXi trồi lên tới đâu, bảo tàng + nhân vật chìm dần vào sương sáng tới đó (hết hẳn khi khung chữ lên gần đầu màn)
    const veTop = veEl ? veEl.getBoundingClientRect().top / innerHeight : 2;
    const veil = smooth(0.95, 0.2, veTop);
    if (veil > 0) {
      const f = 1 - veil;
      scene.fog.near = 0; scene.fog.far = Math.min(scene.fog.far, 0.6 + (60 * f * f) / Math.max(veil, 0.001));
      bgStage.style.opacity = Math.min(+bgStage.style.opacity, f);
      beamMat.uniforms.uOp.value *= f;
      if (mirror) mirror.visible = mirror.visible && veil < 0.45;
      if (veil > 0.995) museum.visible = false;
    }
    if (!covered || Math.abs(targetS - curS) > 0.001) {
      renderer.render(scene, camera);
      if (post.active()) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(post.scene, camera); renderer.autoClear = true; }
    }
    requestAnimationFrame(frame);
  }
  finishLoad();
  requestAnimationFrame(frame);
}

start();
