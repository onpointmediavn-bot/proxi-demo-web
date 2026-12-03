/* Hiệu ứng chuyển động cho các phần sau màn đầu (dùng chung cho cả 2 bản web).
   Về ProXi    : thẻ lật từ dưới lên theo cuộn + chữ nền chạy ngang
   Nghệ sĩ     : máy tính – ghim màn hình, cuộn dọc thành trượt ngang (hiệu ứng băng phim);
                 điện thoại – vuốt ngang, thẻ nghiêng như lật bìa
   Dịch vụ     : 3 thẻ gói chồng lên nhau rồi xoè ra; rê chuột thẻ nghiêng theo
   Quy trình   : đường nối tự vẽ theo cuộn, từng bước sáng lên khi tới
   Liên hệ     : dải chữ chạy theo tốc độ cuộn, tiêu đề phóng lên, nút hút theo chuột */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const canHover = matchMedia('(hover: hover)').matches;

function init() {
  const root = $('#noi-dung');
  if (!root || reduce) return;
  document.body.classList.add('fx');

  /* ---------- 1. Chữ tiêu đề trồi lên từng từ + các dòng hiện dần ---------- */
  function split(el) {
    const nodes = [...el.childNodes]; el.textContent = ''; let i = 0;
    const add = (c) => {
      const wm = document.createElement('span'); wm.className = 'wm';
      const wi = document.createElement('span'); wi.className = 'wi'; wi.style.setProperty('--i', i++);
      if (typeof c === 'string') wi.textContent = c; else wi.appendChild(c);
      wm.appendChild(wi); el.appendChild(wm);
    };
    nodes.forEach((n) => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach((t) => { if (!t) return; if (/^\s+$/.test(t)) el.appendChild(document.createTextNode(' ')); else add(t); });
      else add(n);
    });
  }
  $$('.sec .h2', root).forEach(split);
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }),
    { threshold: 0.15 });
  $$('.sec .h2, .sec .eyebrow, .sec .sub, .meaning, .lead, .slogan, .plan li, .channels li, .contact .pill', root).forEach((el) => {
    el.classList.add('rv');
    const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    el.style.setProperty('--d', `${Math.min(sib, 8) * 70}ms`);
    io.observe(el);
  });

  /* ---------- 2. Về ProXi ---------- */
  const ve = $('#ve-proxi');
  const bgWord = document.createElement('div'); bgWord.className = 'bg-word'; bgWord.setAttribute('aria-hidden', 'true');
  bgWord.textContent = 'PROFILE XỊN · PROFILE XỊN';
  ve.prepend(bgWord);
  const whys = $$('.why', ve), aboutL = $('.about-l', ve);
  const pinVe = matchMedia('(min-width: 900px) and (min-height: 640px)');

  /* ---------- 3. Nghệ sĩ ---------- */
  const ns = $('#nghe-si'), nsWrap = $('.wrap', ns), track = $('.artists', ns), artists = $$('.artist', ns);
  const bar = document.createElement('div'); bar.className = 'ns-bar'; bar.innerHTML = '<i></i>'; track.after(bar);
  const barI = $('i', bar);
  let pinned = false, extra = 0;
  function layoutNS() {
    pinned = innerWidth >= 900;
    ns.classList.toggle('pin', pinned);
    if (pinned) {
      ns.style.height = '';
      extra = Math.max(0, track.scrollWidth - nsWrap.clientWidth);
      ns.style.height = `${innerHeight + extra + innerHeight * 0.2}px`;
    } else { ns.style.height = ''; extra = 0; track.style.transform = ''; }
  }

  /* ---------- 4. Dịch vụ ---------- */
  const dv = $('#dich-vu'), plansBox = $('.plans', dv), plans = $$('.plan', dv);
  const tilt = plans.map(() => ({ x: 0, y: 0, tx: 0, ty: 0 }));
  if (canHover) plans.forEach((pl, i) => {
    pl.addEventListener('pointermove', (e) => {
      const r = pl.getBoundingClientRect();
      tilt[i].tx = ((e.clientX - r.left) / r.width - 0.5) * 10; tilt[i].ty = -((e.clientY - r.top) / r.height - 0.5) * 10;
      pl.style.setProperty('--gx', `${((e.clientX - r.left) / r.width) * 100}%`); pl.style.setProperty('--gy', `${((e.clientY - r.top) / r.height) * 100}%`);
    });
    pl.addEventListener('pointerleave', () => { tilt[i].tx = 0; tilt[i].ty = 0; });
  });
  const ROT = [-2, 7, -7];

  /* ---------- 5. Quy trình ---------- */
  const qt = $('#quy-trinh'), steps = $('.steps', qt), stepLis = $$('li', steps);
  const stTrack = document.createElement('div'); stTrack.className = 'st-track'; stTrack.innerHTML = '<i></i>'; steps.prepend(stTrack);
  const stFill = $('i', stTrack);
  let vertical = false, span = 1;
  function layoutQT() {
    vertical = innerWidth < 900;
    const last = stepLis[stepLis.length - 1];
    span = vertical ? last.offsetTop : last.offsetLeft;
    Object.assign(stTrack.style, vertical
      ? { left: '22px', top: '23px', width: '2px', height: `${span}px` }
      : { left: '23px', top: '22px', height: '2px', width: `${span}px` });
  }

  /* ---------- 6. Liên hệ ---------- */
  const lh = $('#lien-he'), lhH = $('.h2', lh), cta = $('.pill.big', lh);
  const mq = document.createElement('div'); mq.className = 'mq'; mq.setAttribute('aria-hidden', 'true');
  const phrase = 'Profile Xịn ✦ Tạo dấu ấn – Sáng cơ hội ✦ Một đường link ✦ ';
  mq.innerHTML = `<div class="mq-t"><span>${phrase.repeat(3)}</span><span>${phrase.repeat(3)}</span></div>`;
  lh.prepend(mq);
  const mqT = $('.mq-t', mq);
  let mqX = 0, mag = { x: 0, y: 0, tx: 0, ty: 0 };
  if (canHover) {
    lh.addEventListener('pointermove', (e) => {
      const r = lh.getBoundingClientRect();
      lh.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`); lh.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
      const b = cta.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy);
      if (d < 160) { mag.tx = dx * 0.3; mag.ty = dy * 0.35; } else { mag.tx = 0; mag.ty = 0; }
    });
    lh.addEventListener('pointerleave', () => { mag.tx = 0; mag.ty = 0; });
  }

  /* ---------- Vòng lặp ---------- */
  const layout = () => { layoutNS(); layoutQT(); };
  layout(); addEventListener('resize', layout); addEventListener('load', layout);
  document.fonts && document.fonts.ready.then(layout);

  let lastY = scrollY, vel = 0, lastT = performance.now();
  const prog = (el) => { const r = el.getBoundingClientRect(); return { r, p: clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1), vis: r.bottom > -100 && r.top < innerHeight + 100 }; };

  function frame(now) {
    const dt = Math.min((now - lastT) / 1000, 0.05); lastT = now;
    vel = lerp(vel, (scrollY - lastY) / Math.max(dt, 0.001), 0.15); lastY = scrollY;
    const rootR = root.getBoundingClientRect();
    if (rootR.bottom < -50 || rootR.top > innerHeight + 50) { requestAnimationFrame(frame); return; }

    // Về ProXi
    const A = prog(ve);
    if (A.vis) {
      bgWord.style.transform = `translate3d(${(0.5 - A.p) * 60}vw,-50%,0)`;
      aboutL.style.transform = `translate3d(0,${(0.5 - A.p) * 70}px,0)`;
      whys.forEach((w, k) => {
        // bản 3: khi phần này được ghim, 4 khối phải hiện đủ ngay lúc phần đứng lại (không phải lúc sắp trôi đi)
        const e = (innerHeight - A.r.top) / innerHeight;
        const t = pinVe.matches ? smooth(0.3 + k * 0.1, 0.62 + k * 0.1, e) : smooth(0.06 + k * 0.06, 0.36 + k * 0.06, A.p), u = 1 - t;
        w.style.transform = `perspective(900px) translate3d(0,${u * 160}px,${-u * 260}px) rotateX(${u * 55}deg) rotateZ(${u * (k % 2 ? 5 : -5)}deg)`;
        w.style.opacity = t;
      });
    }

    // Nghệ sĩ
    const N = ns.getBoundingClientRect();
    if (N.bottom > -100 && N.top < innerHeight + 100) {
      let q = 0;
      if (pinned) {
        q = clamp(-N.top / Math.max(1, ns.offsetHeight - innerHeight), 0, 1);
        track.style.transform = `translate3d(${-q * extra}px,0,0)`;
      } else {
        q = track.scrollWidth > track.clientWidth ? track.scrollLeft / (track.scrollWidth - track.clientWidth) : 0;
      }
      barI.style.transform = `scaleX(${Math.max(0.04, q)})`;
      const enter = clamp((innerHeight - N.top) / innerHeight, 0, 1);
      const tr = track.getBoundingClientRect(), half = innerWidth / 2;
      artists.forEach((a, k) => {
        const cx = tr.left + a.offsetLeft - (pinned ? 0 : track.scrollLeft) + a.offsetWidth / 2;
        const d = clamp((cx - half) / half, -1.5, 1.5);
        const t = smooth(0.25 + k * 0.05, 0.75 + k * 0.05, enter), u = 1 - t;
        a.style.transform = `translate3d(0,${u * 140}px,0) rotateZ(${u * (k % 2 ? 6 : -6)}deg)` /* bản 3: khung phẳng để ảnh 3D nằm khít trong khung */;
        a.style.opacity = t;
        a.firstElementChild.style.setProperty('--px', `${-d * 22}px`);
      });
    }

    // Dịch vụ
    const D = prog(dv);
    if (D.vis) {
      dv.style.setProperty('--sp', D.p.toFixed(3)); // bản 3: vệt sáng lướt sau các thẻ gói
      const wide = innerWidth >= 900;
      const boxC = plansBox.clientWidth / 2;
      plans.forEach((pl, i) => {
        const tl = tilt[i]; tl.x = lerp(tl.x, tl.tx, 0.12); tl.y = lerp(tl.y, tl.ty, 0.12);
        let tf;
        if (wide) {
          const t = smooth(0.12, 0.42, D.p), u = 1 - t;
          const dx = boxC - (pl.offsetLeft + pl.offsetWidth / 2);
          tf = `translate3d(${dx * u}px,${u * 90}px,0) rotate(${ROT[i] * u}deg) scale(${1 - u * 0.1})`;
          pl.style.zIndex = 3 - i;
        } else {
          const r = pl.getBoundingClientRect();
          const t = smooth(0, 1, (innerHeight - r.top) / (innerHeight * 0.55)), u = 1 - t;
          tf = `translate3d(${(i % 2 ? 1 : -1) * u * 45}%,${u * 60}px,0) rotate(${(i % 2 ? 1 : -1) * u * 8}deg)`;
          pl.style.opacity = t;
        }
        pl.style.transform = `perspective(1000px) ${tf} rotateX(${tl.y}deg) rotateY(${tl.x}deg)`;
      });
    }

    // Quy trình
    const S = steps.getBoundingClientRect();
    if (S.bottom > -100 && S.top < innerHeight + 100) {
      const q = vertical
        ? clamp((innerHeight * 0.62 - (S.top + 23)) / Math.max(1, span), 0, 1)
        : smooth(0.08, 0.85, clamp((innerHeight * 0.85 - S.top) / (innerHeight * 0.6), 0, 1));
      stFill.style.transform = vertical ? `scaleY(${q})` : `scaleX(${q})`;
      stepLis.forEach((li, k) => li.classList.toggle('on', q >= k / (stepLis.length - 1) - 0.02));
    }

    // Liên hệ
    const C = prog(lh);
    if (C.vis) {
      mqX -= dt * 70 + vel * 0.25 * dt * 4;
      const w = mqT.firstElementChild.offsetWidth || 1;
      mqX = ((mqX % w) - w) % w;
      mqT.style.transform = `translate3d(${mqX}px,0,0) skewX(${clamp(-vel * 0.012, -14, 14)}deg)`;
      const t = smooth(0.08, 0.42, C.p);
      lhH.style.transform = `scale(${0.82 + 0.18 * t})`; lhH.style.opacity = 0.2 + 0.8 * t;
      mag.x = lerp(mag.x, mag.tx, 0.15); mag.y = lerp(mag.y, mag.ty, 0.15);
      cta.style.translate = `${mag.x}px ${mag.y}px`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

init();
