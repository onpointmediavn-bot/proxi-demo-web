import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PROJECTS, NHAN_VAT } from './projects.js';
import { makeShotCanvas } from './shots.js';

/* ================= CÀI ĐẶT CHUNG ================= */
const isMobile = matchMedia('(max-width: 767px)').matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const loaderBar = $('#loader-bar');
const setLoad = (v) => (loaderBar.style.width = `${Math.round(v * 100)}%`);
const finishLoad = () => { setLoad(1); setTimeout(() => $('#loader').classList.add('done'), 350); };
function hasWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

/* Mốc cuộn của phần trình diễn (0 → 1)
   0.00–0.08  chữ lớn + dải ảnh lượn
   0.08–0.28  dải ảnh vòng thành băng cong trước mặt
   0.30–0.44  từng ảnh rời ra, xếp thành lưới
   0.44–0.56  xem lưới dự án (rê / bấm)
   0.56–0.66  khe tối mở ra, lưới tan, quả cầu ảnh hiện
   0.66–1.00  chữ "Cách ProXi làm" sáng dần theo cuộn */

/* ================= MENU (chạy cả bản tĩnh) ================= */
const story = $('#story');
const storyMax = () => story.offsetHeight - innerHeight;
function setupMenu() {
  const btn = $('#menu-btn'), menu = $('#menu');
  const toggle = (open) => { menu.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open); };
  btn.addEventListener('click', () => toggle(!menu.classList.contains('open')));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => {
    if (a.dataset.p) { e.preventDefault(); scrollTo({ top: story.offsetTop + storyMax() * +a.dataset.p, behavior: 'smooth' }); }
    toggle(false);
  }));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
}

async function start() {
  setupMenu();
  await Promise.race([
    Promise.all([document.fonts.load('800 40px Saira'), document.fonts.load('italic 800 40px Saira'), document.fonts.load('400 16px "Be Vietnam Pro"')]),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
  setLoad(0.3);
  const shots = [];
  const W = isMobile ? 768 : 1024, H = isMobile ? 480 : 640;
  for (let i = 0; i < PROJECTS.length; i++) { shots.push(await makeShotCanvas(PROJECTS[i], i, W, H)); setLoad(0.3 + 0.5 * i / PROJECTS.length); }
  if (reduceMotion || !hasWebGL()) {
    document.body.classList.add('static');
    shots.forEach((c, i) => { const im = new Image(); im.src = c.toDataURL('image/webp', 0.85); im.alt = `${PROJECTS[i].nghe} – ${PROJECTS[i].ten}`; $('#static-grid').appendChild(im); });
    finishLoad(); return;
  }
  build(shots);
  finishLoad();
}

/* ================= DỰNG CẢNH ================= */
function build(shots) {
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.75 : 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(isMobile ? 50 : 35, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 10);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const tex = shots.map((c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; });

  /* ---------- Dải ảnh (mỗi ảnh là một tấm uốn cong theo đường lượn) ---------- */
  const N = isMobile ? 12 : 16;          // số ảnh trên dải
  const GRID_N = 12;                     // số ảnh vào lưới
  const CW = 1.6, CH = 1.0, GAP = 0.05, STEP = CW + GAP, L = N * STEP, SEG = 24;
  const cards = [];
  for (let i = 0; i < N; i++) {
    const geo = new THREE.PlaneGeometry(CW, CH, SEG, 1);
    const base = Float32Array.from(geo.attributes.position.array);
    const mat = new THREE.MeshBasicMaterial({ map: tex[i % tex.length], side: THREE.DoubleSide, transparent: true, toneMapped: false, opacity: 0 });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false;
    m.userData = { i, base, h: 0, ht: 0, order: hash(i + 3) };
    scene.add(m); cards.push(m);
  }

  // Thông số khung nhìn → đường lượn & lưới khớp mọi cỡ màn hình
  const view = { hw: 5, hh: 3, xk: 0.6, grid: [], gs: 1 };
  function layout() {
    const hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 10; const hw = hh * camera.aspect;
    view.hw = hw; view.hh = hh;
    view.xk = isMobile ? 0.3 : Math.max(0.6, (hw + 1.3) / (L / 2));
    const cols = isMobile ? 3 : 4, rows = Math.ceil(GRID_N / cols);
    const gap = isMobile ? 0.06 : 0.09;
    let cw = Math.min((hw * 2 * (isMobile ? 0.94 : 0.7) - gap * (cols - 1)) / cols, 1e9);
    let ch = cw * CH / CW;
    const maxH = hh * 2 * (isMobile ? 0.5 : 0.62);
    if (rows * ch + (rows - 1) * gap > maxH) { ch = (maxH - (rows - 1) * gap) / rows; cw = ch * CW / CH; }
    view.gs = cw / CW;
    const x0 = -((cols - 1) * (cw + gap)) / 2, y0 = ((rows - 1) * (ch + gap)) / 2 + (isMobile ? -0.4 : -0.25);
    view.grid = Array.from({ length: GRID_N }, (_, k) => new THREE.Vector3(x0 + (k % cols) * (cw + gap), y0 - Math.floor(k / cols) * (ch + gap), 0));
  }
  layout();

  const heroCurve = (s, out) => {
    if (isMobile) return out.set(0.3 * s + 0.35 * Math.sin(s * 0.45), 0.62 * s + 0.3, -0.4 + 1.1 * Math.cos(s * 0.3));
    const x = s * view.xk;
    return out.set(x, -0.45 + 0.17 * x + 0.85 * Math.sin(s * 0.33 + 0.6), -0.7 + 1.5 * Math.cos(s * 0.28));
  };
  const bandCurve = (s, out) => {
    const R = isMobile ? 4.6 : 5.0, cz = (isMobile ? 1.4 : 1.6) + R, a = s / R;
    const x = R * Math.sin(a);
    return out.set(x, (isMobile ? 0.5 : 0.25) + x * 0.07 + 0.12 * Math.sin(a * 2), cz - R * Math.cos(a));
  };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
  const _T = new THREE.Vector3(), _B = new THREE.Vector3(), _N = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  function ribbonAt(s, bandMix, out) {
    heroCurve(s, _a); bandCurve(s, _b); return out.lerpVectors(_a, _b, bandMix);
  }

  /* ---------- Đồng xu kim loại (điểm nhấn màn đầu) ---------- */
  const coin = new THREE.Group();
  const coinMat = new THREE.MeshPhysicalMaterial({ color: 0xe9ecf2, metalness: 1, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.1 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 72), coinMat); disc.rotation.x = Math.PI / 2; coin.add(disc);
  for (let k = 0; k < 6; k++) { // các rãnh trên mặt xu
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42 - Math.abs(k - 2.5) * 0.07, 0.035, 0.03), coinMat);
    bar.position.set(0.16, (k - 2.5) * 0.085, 0.06); coin.add(bar);
  }
  
  coin.visible = !isMobile; // điện thoại: bỏ đồng xu cho gọn
  scene.add(coin);

  /* ---------- Quả cầu ảnh + nhân vật ở giữa ---------- */
  const sphere = new THREE.Group(); scene.add(sphere);
  const M = isMobile ? 26 : 40, RS = isMobile ? 1.9 : 2.5;
  const sCards = [];
  const sGeo = new THREE.PlaneGeometry(0.64, 0.4);
  for (let k = 0; k < M; k++) {
    const y = 1 - (k / (M - 1)) * 2, r = Math.sqrt(1 - y * y), th = k * 2.399963;
    const pos = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).multiplyScalar(RS);
    const mat = new THREE.MeshBasicMaterial({ map: tex[(k * 7) % tex.length], side: THREE.DoubleSide, transparent: true, toneMapped: false, opacity: 0 });
    const m = new THREE.Mesh(sGeo, mat); m.position.copy(pos); m.lookAt(pos.clone().multiplyScalar(2));
    m.rotateZ((hash(k) - 0.5) * 0.6);
    sphere.add(m); sCards.push(m);
  }
  const sphereHome = isMobile ? new THREE.Vector3(0, 1.25, 0) : new THREE.Vector3(2.7, -0.1, 0);
  sphere.position.copy(sphereHome);

  let avatar = null;
  if (NHAN_VAT && /\.(webp|png)$/i.test(NHAN_VAT)) {
    new THREE.TextureLoader().load(NHAN_VAT, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      const ah = isMobile ? 2.5 : 3.2, aw = ah * t.image.width / t.image.height;
      avatar = new THREE.Mesh(new THREE.PlaneGeometry(aw, ah), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, opacity: 0, depthWrite: false }));
      avatar.position.set(0, -0.15, 0); avatar.renderOrder = -1;
      sphere.add(avatar);
    });
  }

  /* ---------- Cuộn & chuột ---------- */
  let targetP = 0, curP = 0, covered = false;
  const topbar = $('.topbar');
  const readScroll = () => {
    const max = storyMax(); targetP = max > 0 ? clamp(scrollY / max, 0, 1) : 0;
    covered = scrollY > story.offsetHeight + 40;
    topbar.classList.toggle('solid', scrollY > story.offsetHeight - 80);
  };
  addEventListener('scroll', readScroll, { passive: true }); readScroll();
  const mouse = new THREE.Vector2(), mouseS = new THREE.Vector2(), ndc = new THREE.Vector2(-9, -9);
  addEventListener('pointermove', (e) => {
    mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ndc.copy(mouse); tip.style.left = `${e.clientX}px`; tip.style.top = `${e.clientY}px`;
  }, { passive: true });
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); layout(); readScroll(); });

  /* ---------- Lưới: rê / bấm mở chi tiết ---------- */
  const tip = $('#tip'), detail = $('#detail');
  const ray = new THREE.Raycaster(); let hovered = null, detailOpen = false, curDetail = 0;
  const gridCards = cards.filter((c) => c.userData.i < GRID_N);
  const gridActive = () => curP > 0.43 && curP < 0.56 && !detailOpen;
  function pick(v) { ray.setFromCamera(v, camera); const h = ray.intersectObjects(gridCards, false)[0]; return h ? h.object : null; }
  function updateHover() {
    const hit = gridActive() && matchMedia('(hover: hover)').matches ? pick(ndc) : null;
    if (hit !== hovered) {
      if (hovered) hovered.userData.ht = 0;
      hovered = hit; document.body.classList.toggle('hovering', !!hit);
      if (hit) { hit.userData.ht = 1; const p = PROJECTS[hit.userData.i % PROJECTS.length]; tip.innerHTML = `<b>${p.nghe}</b><span>${p.ten} · ${p.nam}</span>`; }
      tip.style.opacity = hit ? 1 : 0;
    }
  }
  canvas.addEventListener('click', (e) => {
    if (!gridActive()) return;
    const hit = pick(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));
    if (hit) openDetail(hit.userData.i % PROJECTS.length);
  });
  // Trên điện thoại canvas nằm dưới lớp chữ nhưng lớp chữ không nhận chạm (pointer-events:none) nên vẫn bấm được.
  const big = {};
  async function bigShot(i) {
    if (!big[i]) big[i] = (await makeShotCanvas(PROJECTS[i], i, 1600, 1000)).toDataURL('image/webp', 0.9);
    return big[i];
  }
  async function showDetail(i) {
    i = (i + PROJECTS.length) % PROJECTS.length; curDetail = i; const p = PROJECTS[i];
    $('#d-img').src = await bigShot(i); $('#d-img').alt = `Website ${p.nghe} – ${p.ten}`;
    $('#d-count').textContent = `${String(i + 1).padStart(2, '0')} / ${PROJECTS.length}`;
    $('#d-name').textContent = p.nghe; $('#d-meta').textContent = `${p.ten} · ${p.nam}`; $('#d-desc').textContent = p.moTa;
    const link = $('#d-link'); link.style.display = p.link ? '' : 'none'; if (p.link) link.href = p.link;
  }
  async function openDetail(i) {
    await showDetail(i); detailOpen = true; detail.classList.add('open'); document.body.classList.add('detail-open'); detail.setAttribute('aria-hidden', 'false');
    tip.style.opacity = 0; if (hovered) hovered.userData.ht = 0; hovered = null; document.body.classList.remove('hovering');
  }
  function closeDetail() { detailOpen = false; detail.classList.remove('open'); document.body.classList.remove('detail-open'); detail.setAttribute('aria-hidden', 'true'); }
  $('#d-close').addEventListener('click', closeDetail);
  $('#d-next').addEventListener('click', () => showDetail(curDetail + 1));
  $('#d-prev').addEventListener('click', () => showDetail(curDetail - 1));
  addEventListener('keydown', (e) => {
    if (!detailOpen) return;
    if (e.key === 'Escape') closeDetail(); if (e.key === 'ArrowRight') showDetail(curDetail + 1); if (e.key === 'ArrowLeft') showDetail(curDetail - 1);
  });

  /* ---------- Chữ sáng dần theo cuộn ---------- */
  const bigP = $('#about .big');
  const words = [];
  (function splitWords(el) {
    [...el.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
          const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.appendChild(s); words.push(s);
        });
        n.replaceWith(frag);
      } else splitWords(n);
    });
  })(bigP);

  /* ---------- Vòng lặp ---------- */
  const hero = $('#hero'), work = $('#work'), about = $('#about');
  const bars = [...document.querySelectorAll('#dark i')];
  const clock = new THREE.Clock(); let introT = 0, flow = 0;
  const pos = new THREE.Vector3(), gpos = new THREE.Vector3();

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05), time = clock.elapsedTime;
    introT += dt;
    curP += (targetP - curP) * Math.min(1, dt * 5);
    mouseS.lerp(mouse, Math.min(1, dt * 3));
    const p = curP;

    const bandMix = easeInOut(smooth(0.08, 0.28, p));
    const intro = easeOutExpo(clamp(introT / 2.4, 0, 1));
    flow += dt * 0.32 * (1 - smooth(0.24, 0.32, p));
    const sOff = flow + smooth(0, 0.3, p) * 7 + (1 - intro) * 9;
    const out = smooth(0.56, 0.63, p);            // lưới tan
    const twistAmp = (1 - bandMix) * 0.6;

    for (const m of cards) {
      const u = m.userData, i = u.i;
      const sC = ((((i * STEP - sOff) % L) + L) % L) - L / 2;
      const gIn = i < GRID_N ? easeInOut(smooth(0.3 + u.order * 0.08, 0.38 + u.order * 0.08, p)) : 0;
      u.h += (u.ht - u.h) * Math.min(1, dt * 10);
      const arr = m.geometry.attributes.position.array, b = u.base;
      const G = i < GRID_N ? view.grid[i] : null;
      const glitch = out * (hash(i * 5 + Math.floor(time * 12)) - 0.5) * 0.6;
      for (let v = 0; v < b.length; v += 3) {
        const lx = b[v], ly = b[v + 1];
        const s = sC + lx;
        // khung toạ độ dọc theo dải
        ribbonAt(s, bandMix, pos);
        ribbonAt(s + 0.02, bandMix, _c); ribbonAt(s - 0.02, bandMix, _d);
        _T.subVectors(_c, _d).normalize();
        _B.crossVectors(Z, _T).normalize();
        const th = twistAmp * Math.sin(s * 0.42 + time * 0.35);
        _N.crossVectors(_T, _B);
        _B.multiplyScalar(Math.cos(th)).addScaledVector(_N, Math.sin(th));
        pos.addScaledVector(_B, ly);
        if (gIn > 0) {
          gpos.set(G.x + lx * view.gs * (1 + u.h * 0.06) + glitch, G.y + ly * view.gs * (1 + u.h * 0.06), u.h * 0.25 - out * 1.5);
          pos.lerp(gpos, gIn);
        }
        arr[v] = pos.x; arr[v + 1] = pos.y; arr[v + 2] = pos.z;
      }
      m.geometry.attributes.position.needsUpdate = true;
      m.geometry.computeBoundingSphere();
      const extraFade = i >= GRID_N ? 1 - smooth(0.28, 0.36, p) : 1;
      m.material.opacity = intro * extraFade * (1 - out);
      m.visible = m.material.opacity > 0.01;
    }

    // đồng xu
    const heroOut = smooth(0.06, 0.18, p);
    coin.rotation.y = time * 0.9 + mouseS.x * 0.5; coin.rotation.x = -mouseS.y * 0.3;
    coin.position.x = isMobile ? 1.35 : -2.25; coin.position.z = 0.8; coin.position.y = (isMobile ? 2.55 : 1.42) + Math.sin(time * 1.3) * 0.06 + heroOut * 2;
    coin.scale.setScalar(Math.max(0.001, smooth(0.4, 1.6, introT) * (1 - heroOut)));

    // khe tối mở ra
    bars.forEach((el, k) => {
      const d = hash(k + 11) * 0.035;
      const sc = smooth(0.565 + d, 0.6 + d, p);
      el.style.transform = `scaleY(${sc})`;
    });
    const darkOn = p > 0.6 && scrollY < story.offsetHeight - 60;
    document.body.classList.toggle('on-dark', darkOn);

    // quả cầu
    const sIn = smooth(0.6, 0.7, p);
    sphere.visible = sIn > 0.001;
    sphere.rotation.y = time * 0.16 + p * 3 + mouseS.x * 0.3;
    sphere.rotation.x = 0.25 - mouseS.y * 0.2;
    sphere.scale.setScalar(0.6 + 0.4 * easeOutExpo(sIn));
    sphere.position.set(sphereHome.x, sphereHome.y + (1 - sIn) * -0.6, 0);
    for (const m of sCards) m.material.opacity = sIn;
    if (avatar) { avatar.material.opacity = sIn; avatar.rotation.y = -sphere.rotation.y; avatar.rotation.x = -sphere.rotation.x; }

    // chữ
    hero.style.opacity = smooth(0.3, 1.2, introT) * (1 - heroOut);
    hero.style.transform = `translateY(${-heroOut * 60}px)`;
    hero.style.visibility = heroOut > 0.98 ? 'hidden' : 'visible';
    const wOp = smooth(0.41, 0.45, p) * (1 - smooth(0.54, 0.57, p));
    work.style.opacity = wOp; work.style.visibility = wOp > 0.02 ? 'visible' : 'hidden';
    const aOp = smooth(0.62, 0.68, p);
    about.style.opacity = aOp; about.style.visibility = aOp > 0.02 ? 'visible' : 'hidden';
    const q = smooth(0.66, 0.9, p) * words.length;
    words.forEach((w, k) => { w.style.opacity = 0.18 + 0.82 * clamp(q - k, 0, 1); });

    updateHover();
    if (!covered || Math.abs(targetP - curP) > 0.001) renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

start();
