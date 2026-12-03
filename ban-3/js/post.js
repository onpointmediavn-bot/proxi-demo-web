/* BẢN 3 – nền 3D chạy liền sau bảo tàng, nội dung các phần là trang web thường (như bản 1) cuộn phía trên.
   Tranh bong khỏi tường → dải ảnh lượn sau phần Về ProXi → bay vào đúng khung ảnh Nghệ sĩ
   → ghép thành 3 thẻ gói Dịch vụ → tan vào 5 bước Quy trình → tụ thành quả cầu sau phần Liên hệ.
   Mốc "u" được tính theo vị trí thật của từng phần trên trang, nên phần cao/thấp thế nào cũng khớp. */
import * as THREE from 'three';
import { PROJECTS } from './projects.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const MUS = 6; // số màn hình cuộn của phần bảo tàng
// mốc u của từng phần: [khi đầu phần chạm mép trên màn hình, khi cuối phần chạm mép dưới]
const SECS = ['#ve-proxi', '#nghe-si', '#dich-vu', '#quy-trinh', '#lien-he'];
const U = [[0.6, 2.6], [3.6, 5.4], [6.4, 7.8], [8.8, 12.0], [13.0, 13.6]];

export function createPost(o) {
  const { camera, textures, arts, museum, isMobile, endPos, endLook, museumFov, mouseS, onOpen } = o;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const scene = new THREE.Scene();
  const rig = new THREE.Group(); rig.position.set(endPos.x, endPos.y, endPos.z - 10); scene.add(rig);
  const FOV = isMobile ? 50 : 35;

  /* ---------- các tấm ảnh (uốn được) ---------- */
  const N = isMobile ? 12 : 16;
  const CW = 1.6, CH = 1.0, AR = CW / CH, STEP = CW + 0.05, L = N * STEP, SEG = 20, SA = 4.64 / CW;
  const cards = [];
  for (let i = 0; i < N; i++) {
    const geo = new THREE.PlaneGeometry(CW, CH, SEG, 1);
    const base = Float32Array.from(geo.attributes.position.array);
    const uv0 = Float32Array.from(geo.attributes.uv.array);
    const mat = new THREE.MeshBasicMaterial({ map: textures[i % textures.length], side: THREE.DoubleSide, transparent: true, toneMapped: false });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.visible = false;
    m.userData = { i, base, uv0, order: hash(i + 3), src: null, pidx: i % PROJECTS.length, ar: AR };
    rig.add(m); cards.push(m);
  }
  const PLAN_OF = []; const PLAN_COUNTS = isMobile ? [4, 4, 4] : [6, 5, 5];
  PLAN_COUNTS.forEach((n, j) => { for (let k = 0; k < n; k++) PLAN_OF.push([j, k, n]); });

  const view = { hw: 5, hh: 3, xk: 0.6 };
  function layout() {
    view.hh = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 10; view.hw = view.hh * innerWidth / innerHeight;
    view.xk = isMobile ? 0.3 : Math.max(0.6, (view.hw + 1.3) / (L / 2));
  }
  layout(); addEventListener('resize', layout);
  const toRig = (x, y, out) => out.set(((x / innerWidth) * 2 - 1) * view.hw, -((y / innerHeight) * 2 - 1) * view.hh, 0);
  const sx = (px) => (px / innerWidth) * 2 * view.hw, sy = (px) => (px / innerHeight) * 2 * view.hh;

  const heroCurve = (s, out) => {
    if (isMobile) return out.set(0.3 * s + 0.35 * Math.sin(s * 0.45) + 0.4, 0.62 * s + 0.9, -0.4 + 1.1 * Math.cos(s * 0.3));
    const x = s * view.xk;
    // dải ảnh lượn ở dải dưới màn hình, không bị khối chữ Về ProXi che
    return out.set(x + 0.6, -2.05 + 0.12 * x + 0.55 * Math.sin(s * 0.33 + 0.6), -0.7 + 1.5 * Math.cos(s * 0.28));
  };
  const bandCurve = (s, out) => {
    const R = isMobile ? 4.6 : 5.0, cz = (isMobile ? 1.4 : 1.6) + R, a = s / R, x = R * Math.sin(a);
    return out.set(x, (isMobile ? 0.1 : -0.25) + x * 0.07 + 0.12 * Math.sin(a * 2), cz - R * Math.cos(a));
  };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
  const _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3();
  const _T = new THREE.Vector3(), _B = new THREE.Vector3(), _N = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const ribbonAt = (s, mix, out) => { heroCurve(s, _a); bandCurve(s, _b); return out.lerpVectors(_a, _b, mix); };

  /* ---------- quả cầu ảnh sau phần Liên hệ ---------- */
  const sphere = new THREE.Group(); rig.add(sphere);
  const M = isMobile ? 30 : 46, RS = isMobile ? 1.9 : 2.9;
  const sGeo = new THREE.PlaneGeometry(0.64, 0.4); const sCards = [];
  for (let k = 0; k < M; k++) {
    const y = 1 - (k / (M - 1)) * 2, r = Math.sqrt(1 - y * y), th = k * 2.399963;
    const p = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).multiplyScalar(RS);
    const m = new THREE.Mesh(sGeo, new THREE.MeshBasicMaterial({ map: textures[(k * 7) % textures.length], side: THREE.DoubleSide, transparent: true, toneMapped: false }));
    m.position.copy(p); m.lookAt(p.clone().multiplyScalar(2)); m.rotateZ((hash(k) - 0.5) * 0.6);
    sphere.add(m); sCards.push(m);
  }

  /* ---------- các phần nội dung (trang web thường) ---------- */
  const secs = SECS.map((s) => $(s));
  const frames = $$('#nghe-si .artist .ph');
  const planEls = $$('#dich-vu .plan');
  const stepEls = $$('#quy-trinh .steps li > span'); // vòng tròn số của từng bước
  const bgStage = $('#bg-stage');
  const knots = [];
  // đổi vị trí cuộn (đã làm mượt) thành mốc u theo vị trí thật của từng phần
  function mapU(raw) {
    const H = innerHeight, s = (raw + MUS) * H;
    knots.length = 0; knots.push([MUS * H, 0]);
    secs.forEach((el, k) => {
      if (!el) return;
      const r = el.getBoundingClientRect(), T = r.top + scrollY, last = k === secs.length - 1;
      const T2 = Math.max(T + H * 0.3, T + r.height - H) + (last ? H * 0.5 : 0);
      if (T > knots[knots.length - 1][0]) knots.push([T, U[k][0]]);
      knots.push([Math.max(T2, knots[knots.length - 1][0] + 1), U[k][1]]);
    });
    if (s <= knots[0][0]) return raw;
    for (let i = 1; i < knots.length; i++) {
      const [s0, u0] = knots[i - 1], [s1, u1] = knots[i];
      if (s <= s1) return u0 + (u1 - u0) * (s - s0) / (s1 - s0);
    }
    return knots[knots.length - 1][1];
  }

  /* bấm vào khung nghệ sĩ → mở website đang nằm trong khung đó */
  $$('#nghe-si .artist').forEach((a, k) => a.addEventListener('click', (e) => {
    const c = cards[k]; if (!c || !c.visible) return;
    e.preventDefault(); onOpen(c.userData.pidx);
  }));

  /* ---------- chọn tranh trên tường để bong ra ---------- */
  let picked = false;
  const _w = new THREE.Vector3(), _dir = new THREE.Vector3();
  function pickSources() {
    camera.getWorldDirection(_dir);
    const list = arts.map((a) => { a.getWorldPosition(_w); const d = _w.sub(camera.position); const dist = d.length(); return { a, s: d.normalize().dot(_dir) * 3 - dist * 0.04 }; })
      .sort((x, y) => y.s - x.s);
    cards.forEach((c, k) => {
      const a = list[k % list.length].a; c.userData.src = a; c.userData.pidx = a.userData.idx;
      c.material.map = textures[a.userData.idx]; c.material.needsUpdate = true;
    });
    picked = true;
  }

  let flow = 0, active = false;
  const pos = new THREE.Vector3(), tgt = new THREE.Vector3(), st = new THREE.Vector3();
  const look = new THREE.Vector3(), straight = new THREE.Vector3();
  const cen = new THREE.Vector3();
  const rectT = (r, out) => toRig(r.left + r.width / 2, r.top + r.height / 2, out);

  function update(raw, dt, time) {
    const u = mapU(raw);
    active = u > 0.002;
    if (!active) {
      if (picked) { arts.forEach((a) => (a.visible = true)); picked = false; }
      cards.forEach((c) => (c.visible = false)); sphere.visible = false;
      if (o.mirror) o.mirror.visible = true;
      return;
    }
    if (!picked) pickSources();

    /* bảo tàng tan vào sương sáng */
    const fogT = smooth(0.05, 1.15, u);
    if (o.fog) { o.fog.near = 0; o.fog.far = 0.6 + 320 * Math.pow(1 - fogT, 3); }
    if (o.mirror) o.mirror.visible = fogT < 0.4;
    if (o.beamMat) o.beamMat.uniforms.uOp.value *= 1 - fogT;
    bgStage.style.opacity = 1 - fogT;
    if (fogT > 0.995) museum.visible = false;
    cards.forEach((c) => { if (c.userData.src) c.userData.src.visible = false; });

    /* máy quay: quay thẳng, khép góc nhìn */
    const e = easeInOut(smooth(0, 1.2, u));
    camera.fov = lerp(museumFov, FOV, e); camera.updateProjectionMatrix();
    camera.position.set(endPos.x + mouseS.x * 0.12 * e * (1 - smooth(2.6, 3.4, u)), endPos.y + mouseS.y * 0.06 * e * (1 - smooth(2.6, 3.4, u)), endPos.z);
    straight.set(endPos.x, endPos.y, endPos.z - 10);
    look.lerpVectors(endLook, straight, e); camera.lookAt(look);

    /* tấm ảnh */
    const bandMix = easeInOut(smooth(2.4, 3.2, u));
    if (u < 3.0) flow += dt * 0.28;
    const sOff = flow + clamp(u, 0, 3.0) * 1.7;
    const twistAmp = (1 - bandMix) * 0.6;
    const fr = u > 2.2 ? frames.map((el) => el.getBoundingClientRect()) : null;
    // từ phần Dịch vụ trở đi không kéo ảnh theo nữa: ảnh nằm yên trong khung nghệ sĩ và trôi đi cùng phần đó
    const pr = null, sr = null;
    // mờ dần khi ảnh đã nằm sau thẻ gói (thẻ đặc), hiện lại khi tách ra, tan vào các bước
    const planHide = 0;
    const stepFade = 1;

    for (const m of cards) {
      const ud = m.userData, i = ud.i, b = ud.base, arr = m.geometry.attributes.position.array;
      const sC = ((((i * STEP - sOff) % L) + L) % L) - L / 2;
      const f = easeInOut(smooth(0.05 + ud.order * 0.3, 0.75 + ud.order * 0.3, u));
      const fi = i < frames.length ? i : -1;
      const am = fi >= 0 ? easeInOut(smooth(2.9 + ud.order * 0.35, 3.6 + ud.order * 0.35, u)) : 0;
      const pm = easeInOut(smooth(5.5 + ud.order * 0.35, 6.15 + ud.order * 0.35, u));
      const sm = easeInOut(smooth(7.9 + ud.order * 0.3, 8.55 + ud.order * 0.3, u));
      let ar = AR;
      // khung nghệ sĩ
      let fw = 0, fh = 0, fc = null;
      if (am > 0 && fr) { const r = fr[fi]; fc = rectT(r, _c).clone(); fw = sx(r.width); fh = sy(r.height); ar = lerp(ar, r.width / r.height, am); }
      // ô trong thẻ gói
      let cw = 0, ch = 0, pc = null;
      if (pm > 0 && pr) {
        const [j, k, n] = PLAN_OF[i], r = pr[j];
        const rows = Math.ceil(n / 2), cx = k % 2, cy = Math.floor(k / 2), span = (n % 2 === 1 && k === n - 1) ? 2 : 1;
        const cellW = r.width / 2, cellH = r.height / rows;
        pc = toRig(span === 2 ? r.left + r.width / 2 : r.left + cellW * (cx + 0.5), r.top + cellH * (cy + 0.5), _d).clone();
        cw = sx(cellW * span) * 0.965; ch = sy(cellH) * 0.965; ar = lerp(ar, (cellW * span) / cellH, pm);
      }
      // bước quy trình
      let qw = 0, qh = 0, qc = null;
      if (sm > 0 && sr) { const r = sr[i % sr.length]; qc = rectT(r, cen).clone(); qw = sx(r.width); qh = sy(r.height); ar = lerp(ar, r.width / r.height, sm); }

      for (let v = 0; v < b.length; v += 3) {
        const lx = b[v], ly = b[v + 1], s = sC + lx;
        ribbonAt(s, bandMix, pos);
        ribbonAt(s + 0.02, bandMix, _p1); ribbonAt(s - 0.02, bandMix, _p2);
        _T.subVectors(_p1, _p2).normalize(); _B.crossVectors(Z, _T).normalize();
        const th = twistAmp * Math.sin(s * 0.42 + time * 0.35);
        _N.crossVectors(_T, _B); _B.multiplyScalar(Math.cos(th)).addScaledVector(_N, Math.sin(th));
        pos.addScaledVector(_B, ly);
        const img = ud.src ? ud.src.children[1] : null;
        if (f < 1 && img) { img.localToWorld(st.set(lx * SA, ly * SA, 0)); rig.worldToLocal(st); pos.lerpVectors(st, pos, f); }
        if (fc) { tgt.set(fc.x + (lx / CW) * fw, fc.y + (ly / CH) * fh, 0); pos.lerp(tgt, am); }
        if (pc) { tgt.set(pc.x + (lx / CW) * cw, pc.y + (ly / CH) * ch, 0); pos.lerp(tgt, pm); }
        if (qc) { tgt.set(qc.x + (lx / CW) * qw, qc.y + (ly / CH) * qh, 0); pos.lerp(tgt, sm); }
        arr[v] = pos.x; arr[v + 1] = pos.y; arr[v + 2] = pos.z;
      }
      m.geometry.attributes.position.needsUpdate = true; m.geometry.computeBoundingSphere();
      // cắt ảnh cho vừa khung (không bị kéo méo)
      if (Math.abs(ar - ud.ar) > 0.002) {
        ud.ar = ar;
        const kx = Math.min(1, ar / AR), ky = Math.min(1, AR / ar), uv = m.geometry.attributes.uv.array, u0 = ud.uv0;
        for (let q = 0; q < uv.length; q += 2) { uv[q] = 0.5 + (u0[q] - 0.5) * kx; uv[q + 1] = 0.5 + (u0[q + 1] - 0.5) * ky; }
        m.geometry.attributes.uv.needsUpdate = true;
      }
      // tấm không có khung nghệ sĩ thì tan đi lúc vào phần Nghệ sĩ, hiện lại khi bay sang thẻ gói
      const spare = fi < 0 ? 1 - smooth(3.0, 3.6, u) : 1;
      // ảnh nằm trong khung nghệ sĩ: khung trôi ra khỏi màn hình thì ảnh mới ẩn (trôi đi cùng nội dung)
      const off = fr && fi >= 0 && am > 0.99 && (fr[fi].bottom < -40 || fr[fi].top > innerHeight + 40) ? 0 : 1;
      const op = (1 - planHide) * stepFade * spare * off * (fi >= 0 || u < 3.7 ? 1 : 0);
      m.material.opacity = op; m.visible = op > 0.01;
    }

    /* liên hệ: ảnh tụ thành quả cầu */
    const sIn = smooth(12.2, 13.0, u);
    sphere.visible = sIn > 0.001;
    sphere.rotation.y = time * 0.14 + u * 1.2 + mouseS.x * 0.3; sphere.rotation.x = 0.25 - mouseS.y * 0.2;
    sphere.scale.setScalar(0.6 + 0.4 * easeOutExpo(sIn));
    sphere.position.set(0, (isMobile ? 0.4 : 0.15) - (1 - sIn) * 0.8, -1.5);
    sCards.forEach((m) => (m.material.opacity = sIn * (isMobile ? 0.3 : 0.5)));
  }

  return { scene, update, active: () => active };
}
