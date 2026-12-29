// القرين — Paper-cut Lightbox, 1080×1920. Canvas 2D: every element is a flat cut sheet,
// back layers bright and translucent, front layers dark; light comes from behind.
const W = 1080, H = 1920;
const cv = document.getElementById('c'), g = cv.getContext('2d');
const Q = new URLSearchParams(location.search);
const NOSUB = Q.get('nosub') === '1';

// ---------- maths ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = x => x * x * (3 - 2 * x);
const eio = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const E = (t, a, b) => eio(seg(t, a, b));
function rng(seed) { let s = seed >>> 0; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let r = Math.imul(s ^ s >>> 15, 1 | s); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }
// keyframe track: [[t, v], ...] eased
function tr(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; return lerp(v0, v1, eio((t - t0) / (t1 - t0))); }
  return keys[keys.length - 1][1];
}

// ---------- paper ----------
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const grain = (() => { const c = mk(256, 256), x = c.getContext('2d'), r = rng(7), d = x.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = r() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 10 + r() * 22; }
  x.putImageData(d, 0, 0);
  for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},.05)`; x.lineWidth = .6; x.beginPath(); const px = r() * 256, py = r() * 256, a = r() * 6.28; x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 18, py + Math.sin(a) * 18); x.stroke(); }
  return c; })();

// one cut sheet: flat colour, fibre grain, warm rim on top edges, dark band on bottom edges, soft cast shadow
function sheet(w, h, color, draw, o = {}) {
  const m = mk(w, h), mx = m.getContext('2d'); mx.fillStyle = '#fff'; draw(mx, w, h);
  const c = mk(w, h), x = c.getContext('2d');
  x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(0, 0, w, h);
  const edge = (dy, col, a) => { const e = mk(w, h), ex = e.getContext('2d'); ex.drawImage(m, 0, 0); ex.globalCompositeOperation = 'destination-out'; ex.drawImage(m, 0, dy);
    ex.globalCompositeOperation = 'source-in'; ex.fillStyle = col; ex.fillRect(0, 0, w, h); x.globalAlpha = a; x.drawImage(e, 0, 0); x.globalAlpha = 1; };
  edge(o.rim ?? 4, o.rimCol || '#ffe2a8', o.rimA ?? .5); edge(-(o.shade ?? 5), '#000', o.shadeA ?? .35);
  let out = c;
  if (o.blur) { out = mk(w, h); const bx = out.getContext('2d'); bx.filter = `blur(${o.blur}px)`; bx.drawImage(c, 0, 0); }
  let sh = null;
  if (o.shadow !== false) { sh = mk(w, h); const sx = sh.getContext('2d'); sx.filter = `blur(${o.sblur || 16}px)`; sx.drawImage(m, 0, 0); sx.filter = 'none'; sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#000'; sx.fillRect(0, 0, w, h); }
  return { c: out, sh, w, h, x: o.x || 0, y: o.y || 0, p: o.p ?? 1, a: o.a ?? 1, sa: o.sa ?? .42, glow: o.glow };
}
function ridge(x, w, h, y0, amp, seed, f = 1) { const r = rng(seed), ph = [r() * 6, r() * 6, r() * 6];
  x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 6) { const u = i / w; x.lineTo(i, y0 + amp * (Math.sin(u * 3.1 * f + ph[0]) * .6 + Math.sin(u * 7.3 * f + ph[1]) * .28 + Math.sin(u * 15 * f + ph[2]) * .12)); } x.lineTo(w, h); x.closePath(); x.fill(); }
function palm(x, px, py, hgt, lean, seed) { const r = rng(seed); const tx = px + lean * hgt, ty = py - hgt;
  x.beginPath(); x.moveTo(px - hgt * .028, py); x.quadraticCurveTo(px + lean * hgt * .3, py - hgt * .5, tx - hgt * .014, ty); x.lineTo(tx + hgt * .014, ty); x.quadraticCurveTo(px + lean * hgt * .3 + hgt * .03, py - hgt * .5, px + hgt * .028, py); x.fill();
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (.05 + i / 8 * .9) + (r() - .5) * .2, L = hgt * (.34 + r() * .12), ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .7 + L * .32;
    x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(tx + Math.cos(a) * L * .55, ty + Math.sin(a) * L * .9 - L * .1, ex, ey); x.quadraticCurveTo(tx + Math.cos(a) * L * .5, ty + Math.sin(a) * L * .55 + L * .1, tx, ty + hgt * .02); x.fill(); } }
function arch(x, cx, by, w, h) { x.beginPath(); x.moveTo(cx - w / 2, by); x.lineTo(cx - w / 2, by - h * .55); x.quadraticCurveTo(cx - w / 2, by - h * .9, cx, by - h); x.quadraticCurveTo(cx + w / 2, by - h * .9, cx + w / 2, by - h * .55); x.lineTo(cx + w / 2, by); x.closePath(); }
function dome(x, cx, by, r) { x.beginPath(); x.moveTo(cx - r, by); x.bezierCurveTo(cx - r * 1.15, by - r * .9, cx - r * .35, by - r * 1.25, cx, by - r * 1.55); x.bezierCurveTo(cx + r * .35, by - r * 1.25, cx + r * 1.15, by - r * .9, cx + r, by); x.fill(); }
const cutOut = (x, fn) => { x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; fn(); x.restore(); };

// ---------- jointed figure (faceless: robe, head-cloth, sleeves) ----------
// f: {x, y (feet), h, face (+1 right / -1 left), lean, sit 0..1, la:[shoulder, elbow], ra:[..], nod, cloth, body}
function figure(x, f) {
  const h = f.h, s = f.face || 1, sit = f.sit || 0;
  x.save(); x.translate(f.x, f.y); x.scale(s, 1); x.rotate(f.lean || 0);
  const top = -h * lerp(.8, .5, sit), hemW = h * lerp(.2, .36, sit), shW = h * .115;
  const part = (p, col) => { x.fillStyle = col; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 22; x.shadowOffsetY = 12; x.fill(p); x.shadowColor = 'transparent';
    x.save(); x.clip(p); const rim = new Path2D(); rim.rect(-h * 2, -h * 2, h * 4, h * 4); rim.addPath(p, new DOMMatrix().translate(0, 3.5)); x.fillStyle = f.rim || 'rgba(255,214,150,.42)'; x.fill(rim, 'evenodd'); x.restore(); };
  const arm = (a, side) => { const [a1, a2] = a, L1 = h * .2, L2 = h * .2, w0 = h * .056, w1 = h * .074;
    const sx = side * shW * .7, sy = top + h * .04, e = [sx + Math.sin(a1) * L1, sy + Math.cos(a1) * L1], hd2 = [e[0] + Math.sin(a1 + a2) * L2, e[1] + Math.cos(a1 + a2) * L2];
    const mid = [.36 * sx + .48 * e[0] + .16 * hd2[0], .36 * sx + .48 * e[1] + .16 * hd2[1]]; mid[1] = .36 * sy + .48 * e[1] + .16 * hd2[1];
    x.lineCap = 'round'; x.lineJoin = 'round';
    const line = (dy, col, sh) => { x.strokeStyle = col; if (sh) { x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 18; x.shadowOffsetY = 10; }
      x.lineWidth = w0 * 2; x.beginPath(); x.moveTo(sx, sy + dy); x.quadraticCurveTo(e[0], e[1] + dy, hd2[0], hd2[1] + dy); x.stroke(); x.shadowColor = 'transparent';
      x.lineWidth = w1 * 2; x.lineCap = 'butt'; x.beginPath(); x.moveTo(mid[0], mid[1] + dy); x.quadraticCurveTo(.5 * (mid[0] + hd2[0]) + (e[0] - .5 * (sx + hd2[0])) * .25, .5 * (mid[1] + hd2[1]) + (e[1] - .5 * (sy + hd2[1])) * .25 + dy, hd2[0], hd2[1] + dy); x.stroke(); x.lineCap = 'round'; };
    const hx = hd2[0] + Math.sin(a1 + a2) * h * .034, hy = hd2[1] + Math.cos(a1 + a2) * h * .034; x.fillStyle = f.skin || f.body; x.beginPath(); x.arc(hx, hy, h * .03, 0, 6.3); x.fill();
    line(-3.5, f.rim || 'rgba(255,214,150,.42)', false); line(0, f.body, true); };
  arm(f.la || [.08, .1], -1);                                   // far arm
  const b = new Path2D(); b.moveTo(-shW, top); b.quadraticCurveTo(0, top - h * .03, shW, top);
  b.bezierCurveTo(shW * 1.25, top + h * .25, hemW * .95, -h * .12, hemW, 0); b.lineTo(-hemW, 0); b.bezierCurveTo(-hemW * .95, -h * .12, -shW * 1.25, top + h * .25, -shW, top); part(b, f.body);
  // head + cloth
  x.save(); x.translate(0, top - h * .01); x.rotate(f.nod || 0);
  const hd = new Path2D(); hd.arc(0, -h * .075, h * .07, 0, 6.3); part(hd, f.skin || f.body);
  const cl = new Path2D(); cl.moveTo(h * .02, -h * .155); cl.bezierCurveTo(-h * .11, -h * .17, -h * .1, -h * .05, -h * .125, h * .075); cl.lineTo(-h * .02, h * .04); cl.lineTo(-h * .012, -h * .06);
  cl.bezierCurveTo(-h * .01, -h * .1, h * .05, -h * .11, h * .078, -h * .1); cl.bezierCurveTo(h * .075, -h * .13, h * .05, -h * .15, h * .02, -h * .155); part(cl, f.cloth);
  x.restore();
  arm(f.ra || [.08, .1], 1);                                    // near arm
  x.restore();
}

const sway = (t, k) => Math.sin(t * 1.3 + k) * 2.2 + Math.sin(t * .47 + k * 2) * 3;
function setCam(x, c, p, t, k) { const z = 1 + (c.z - 1) * p; x.setTransform(z, 0, 0, z, W / 2 - (W / 2) * z - c.x * p * z + sway(t, k) * p * .5, H / 2 - (H / 2) * z - c.y * p * z + sway(t + 9, k) * p * .35); }
function glowAt(x, gx, gy, r, col, i) { const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, `rgba(${col},${i})`); gr.addColorStop(.5, `rgba(${col},${i * .35})`); gr.addColorStop(1, `rgba(${col},0)`); x.fillStyle = gr; x.fillRect(gx - r, gy - r, r * 2, r * 2); }
const bloom = mk(W / 4, H / 4), bl = bloom.getContext('2d');
function emit(x, c, p, t, fn) { setCam(x, c, p, t, 0); fn(x); const m = x.getTransform(); bl.setTransform(m.a / 4, 0, 0, m.d / 4, m.e / 4, m.f / 4); fn(bl); }
function sky(stops, extra) { const c = mk(W + 600, H + 600), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, H + 600); stops.forEach(([s, col]) => gr.addColorStop(s, col)); x.fillStyle = gr; x.fillRect(0, 0, W + 600, H + 600); if (extra) extra(x); return { c, x: -300, y: -300, p: .4, bg: true }; }
function layers(x, L, c, t, o = {}) {
  L.forEach((l, k) => {
    if (l.bg) { setCam(x, c, l.p, t, k); x.drawImage(l.c, l.x, l.y); return; }
    if (l.fn) { setCam(x, c, l.p ?? 1, t, k); l.fn(x, t, c); return; }
    if (l.em) { emit(x, c, l.p ?? 1, t, g2 => l.em(g2, t)); return; }
    setCam(x, c, l.p, t, k);
    if (l.glow) { x.globalCompositeOperation = 'lighter'; glowAt(x, l.glow.x, l.glow.y, l.glow.r, l.glow.col, l.glow.i * (o.light ?? 1)); x.globalCompositeOperation = 'source-over'; }
    if (l.sh) { x.globalAlpha = l.sa; x.drawImage(l.sh, l.x, l.y + 16); }
    x.globalAlpha = l.a; x.drawImage(l.c, l.x, l.y); x.globalAlpha = 1;
  });
  x.setTransform(1, 0, 0, 1, 0, 0);
}
const sh2 = (t, a, b, c, d) => E(t, a, b) * (1 - E(t, c, d));
function crown(x, cx, cy, s, rot) { x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = '#d7ad52'; x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 12; x.shadowOffsetY = 6;
  x.beginPath(); x.moveTo(-s * .5, 0); x.lineTo(-s * .62, -s * 1.1); for (let i = 0; i <= 4; i++) { const px = -s * .62 + i * s * .31; x.lineTo(px, -s * 1.1); x.lineTo(px + s * .155, -s * 1.35); } x.lineTo(s * .62, -s * 1.1); x.lineTo(s * .5, 0); x.closePath(); x.fill();
  x.shadowColor = 'transparent'; x.fillStyle = '#8a2a20'; x.beginPath(); x.arc(0, -s * .55, s * .13, 0, 6.3); x.fill(); x.fillStyle = 'rgba(255,240,190,.55)'; x.fillRect(-s * .6, -s * 1.1, s * 1.2, s * .06); x.restore(); }


// ---------- shared motifs ----------
function datePalm(x, px, py, h, lean, seed, fruit) { palm(x, px, py, h, lean, seed); if (!fruit) return; const tx = px + lean * h, ty = py - h; const r = rng(seed + 9);
  x.save(); x.fillStyle = fruit; for (let k = 0; k < 3; k++) { const cx = tx + (k - 1) * h * .07, cy = ty + h * .07; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(cx + (r() - .5) * h * .05, cy + r() * h * .07, h * .011, 0, 6.3); x.fill(); } } x.restore(); }
function burntPalm(x, px, py, h, lean, seed) { const r = rng(seed); const tx = px + lean * h, ty = py - h;
  x.beginPath(); x.moveTo(px - h * .03, py); x.quadraticCurveTo(px + lean * h * .3, py - h * .5, tx - h * .013, ty); x.lineTo(tx + h * .013, ty); x.quadraticCurveTo(px + lean * h * .3 + h * .03, py - h * .5, px + h * .03, py); x.fill();
  x.lineWidth = h * .012; x.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = -Math.PI * (.15 + i * .18) + (r() - .5) * .3, L = h * (.12 + r() * .14); x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx + Math.cos(a) * L, ty + Math.sin(a) * L * .4 + L * .5); x.stroke(); } }
const GARDEN_ROWS = [[60, 0], [250, 1], [430, 0], [610, 1], [800, 0], [990, 1], [1180, 0], [1370, 1]];
// how burnt the garden is at x (world), 0..1: the fire sweeps right -> left
const burnAt = (t, wx) => E(t, 21.4 + (1400 - wx) / 1400 * 2.6, 22.6 + (1400 - wx) / 1400 * 2.6);


// ================= scene kit: palace / desert / garden / town / cell, plus props =================
const HUES = {
  palace: { sky: [[0, '#0a1e26'], [.6, '#123843'], [1, '#1d4c52']], wall: '#1f5560', col: '#0f3038', floor: '#0b2329', rim: '#e8c070', glow: '120,200,190' },
  gold: { sky: [[0, '#2a1a0a'], [.6, '#4a2c12'], [1, '#6a3e16']], wall: '#7a5226', col: '#3e2610', floor: '#2a180a', rim: '#ffd890', glow: '255,200,120' },
  day: { sky: [[0, '#fff1c8'], [.5, '#f6d58e'], [1, '#e9b166']], far: '#efcf8c', mid: '#b98a44', near: '#7a5424', front: '#2e1c0a', rim: '#fff0c8' },
  dusk: { sky: [[0, '#14304a'], [.35, '#6a5a78'], [.55, '#e2905a'], [.7, '#f6c77a'], [1, '#f6c77a']], far: '#c98a5a', mid: '#9a5a3c', near: '#5e3424', front: '#2a160c', rim: '#ffd29a' },
  night: { sky: [[0, '#060b22'], [.6, '#122050'], [1, '#1e2f66']], far: '#2c3d78', mid: '#22336a', near: '#131c44', front: '#070a1a', rim: '#b9ccff' },
  ash: { sky: [[0, '#5a5f73'], [.45, '#a58c86'], [.62, '#d7b29a'], [1, '#d7b29a']], far: '#6e6260', mid: '#433836', near: '#2a2120', front: '#141010', rim: '#ffd9c0' },
  dawn: { sky: [[0, '#2a3456'], [.5, '#8a7aa0'], [.68, '#e6b49a'], [1, '#e6b49a']], far: '#5a5878', mid: '#3c3858', near: '#242238', front: '#100c16', rim: '#ffd0b0' },
};
const stars = (n, seed) => x => { const r = rng(seed); for (let i = 0; i < n; i++) { x.fillStyle = `rgba(230,236,255,${.3 + r() * .6})`; x.beginPath(); x.arc(r() * 1700, r() * 1100, .8 + r() * 1.6, 0, 6.3); x.fill(); } };
function kHall(o) { const P = HUES[o.hue || 'palace'];
  return [sky(P.sky), sheet(1600, 1500, P.wall, (x, w, h) => { x.fillRect(0, 0, w, h); cutOut(x, () => { [250, 800, 1350].forEach(cx => { arch(x, cx, 1000, 300, 760); x.fill(); }); }); }, { x: -260, y: -60, p: .6, a: .95, blur: 1.5, sa: .25, rimCol: P.rim, rimA: .3, glow: { x: 540, y: 700, r: 900, col: P.glow, i: .25 } }),
    sheet(1700, 1700, P.col, (x, w, h) => { [70, 560, 1050, 1540].forEach(cx => { x.fillRect(cx - 50, 260, 100, h); x.beginPath(); x.moveTo(cx - 120, 300); x.quadraticCurveTo(cx - 140, 210, cx - 70, 200); x.lineTo(cx + 70, 200); x.quadraticCurveTo(cx + 140, 210, cx + 120, 300); x.closePath(); x.fill(); }); x.fillRect(0, 140, w, 70); }, { x: -310, y: 0, p: .82, rimCol: P.rim, rimA: .45 }),
    sheet(1900, 900, P.floor, (x, w, h) => { x.fillRect(0, 90, w, h); }, { x: -410, y: 1220, p: 1, rimCol: P.rim, rimA: .5 }),
    ...(o.braziers === false ? [] : [{ em: (x, t) => { const k = o.fire ? o.fire(t) : 1; [[150, 1060], [930, 1060]].forEach(([bx, by], i) => { const fl = 1 + .1 * Math.sin(9 * t + i * 2) * Math.sin(4.3 * t);
      x.globalCompositeOperation = 'lighter'; glowAt(x, bx, by - 60, 330, '255,170,80', .5 * fl * k); x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgba(255,${190 + 40 * fl | 0},110,${k})`; x.beginPath(); x.moveTo(bx - 34, by - 40); x.quadraticCurveTo(bx, by - 150 * fl, bx + 34, by - 40); x.fill(); }); } },
      { fn: x => { [[150, 1060], [930, 1060]].forEach(([bx, by]) => { x.fillStyle = '#071418'; x.beginPath(); x.moveTo(bx - 70, by - 40); x.lineTo(bx + 70, by - 40); x.lineTo(bx + 30, by + 30); x.lineTo(bx - 30, by + 30); x.fill(); x.fillRect(bx - 12, by + 30, 24, 230); x.fillRect(bx - 60, by + 250, 120, 20); }); } }]),
    { fn: o.props },
    sheet(1900, 2300, '#041013', (x, w, h) => { x.beginPath(); x.moveTo(0, 0); x.lineTo(300, 0); x.bezierCurveTo(230, 600, 340, 1000, 230, h); x.lineTo(0, h); x.fill(); x.beginPath(); x.moveTo(w, 0); x.lineTo(w - 300, 0); x.bezierCurveTo(w - 230, 600, w - 340, 1000, w - 230, h); x.lineTo(w, h); x.fill(); x.fillRect(0, 1990, w, 400); }, { x: -410, y: -200, p: 1.22, blur: 4, sa: .5, rimCol: P.rim, rimA: .3 })];
}
function kLand(o) { const P = HUES[o.hue || 'day'];
  const L = [sky(P.sky, o.sky), ...(o.sun ? [{ em: x => { x.globalCompositeOperation = 'lighter'; glowAt(x, o.sun[0], o.sun[1], 320, '255,236,190', .6); x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(255,244,214,.95)'; x.beginPath(); x.arc(o.sun[0], o.sun[1], 90, 0, 6.3); x.fill(); }, p: .42 }] : []),
    sheet(2000, 900, P.far, (x, w, h) => { ridge(x, w, h, 300, 50, o.seed || 4, .8); if (o.farDraw) o.farDraw(x, w, h); }, { x: -460, y: o.farY || 780, p: .5, a: .92, blur: 2, sa: .2, rimCol: P.rim }),
    sheet(2100, 900, P.mid, (x, w, h) => { ridge(x, w, h, 300, 36, (o.seed || 4) + 1, 1.1); if (o.midDraw) o.midDraw(x, w, h); }, { x: -510, y: o.midY || 900, p: .72, rimCol: P.rim }),
    ...(o.emit ? [{ em: o.emit, p: .8 }] : []),
    sheet(2400, 1000, P.near, (x, w, h) => { ridge(x, w, h, 200, 16, (o.seed || 4) + 2, .9); if (o.nearDraw) o.nearDraw(x, w, h); }, { x: -660, y: 1120, p: 1, rimCol: P.rim, rimA: .5, sblur: 22 }),
    { fn: o.props }];
  if (o.front !== false) L.push(sheet(2400, 800, P.front, (x, w, h) => { ridge(x, w, h, 330, 46, (o.seed || 4) + 3, 1.5); if (o.frontDraw) o.frontDraw(x, w, h); }, { x: -660, y: 1500, p: 1.22, blur: 5, sa: .4 }));
  return L;
}
function kCell(o) { return [sky([[0, '#0b0f1c'], [1, '#141a2c']]),
  sheet(1700, 1900, '#2a2f40', (x, w, h) => { x.fillRect(0, 0, w, h); cutOut(x, () => { x.fillRect(620, 380, 200, 260); }); }, { x: -310, y: -100, p: .9, rimCol: '#9fb0d8', rimA: .3, sa: .3 }),
  { fn: x => { const r = rng(12); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 3; for (let row = 0; row < 26; row++) { const y = -100 + row * 72; x.beginPath(); x.moveTo(-310, y); x.lineTo(1390, y); x.stroke(); for (let c = 0; c < 14; c++) { const bx = -310 + c * 130 + (row % 2) * 65; x.beginPath(); x.moveTo(bx, y); x.lineTo(bx, y + 72); x.stroke(); } }
      x.fillStyle = '#10131e'; for (let i = 0; i < 5; i++) x.fillRect(320 + i * 46, 278, 12, 260); }, p: .9 },
  { em: (x, t) => { const k = o.light ? o.light(t) : 1; x.globalCompositeOperation = 'lighter'; const gr = x.createLinearGradient(400, 300, 260, 1300); gr.addColorStop(0, `rgba(190,210,255,${.38 * k})`); gr.addColorStop(1, 'rgba(190,210,255,0)'); x.fillStyle = gr; x.beginPath(); x.moveTo(310, 290); x.lineTo(520, 290); x.lineTo(700, 1320); x.lineTo(180, 1320); x.fill(); x.globalCompositeOperation = 'source-over'; }, p: .95 },
  sheet(1900, 900, '#161a28', (x, w, h) => { x.fillRect(0, 100, w, h); }, { x: -410, y: 1220, p: 1, rimCol: '#9fb0d8', rimA: .4 }),
  { fn: o.props },
  sheet(2300, 800, '#06080e', (x, w, h) => { ridge(x, w, h, 360, 20, 3, 1); }, { x: -610, y: 1520, p: 1.22, blur: 5, sa: .4 })]; }
function townSkyline(x, w, base, seed, n) { const rr = rng(seed); for (let i = 0; i < n; i++) { const bx = 40 + i * (w / n) + rr() * 30, bw = 110 + rr() * 60, bh = 110 + rr() * 140; x.fillRect(bx, base - bh, bw, bh + 60); if (i % 3 === 0) dome(x, bx + bw / 2, base - bh, bw * .36); if (i === 4) { x.fillRect(bx + bw + 20, base - 380, 26, 400); dome(x, bx + bw + 33, base - 380, 20); } } }
function townWindows(x, w, base, seed, n, a, offX, offY) { const rr = rng(seed); for (let i = 0; i < n; i++) { const bx = 40 + i * (w / n) + rr() * 30, bw = 110 + rr() * 60, bh = 110 + rr() * 140; if (i === 4) rr(); if (a(i) > 0 && (i % 2 === 0 || i === 5)) { x.fillStyle = `rgba(255,186,100,${a(i)})`; x.fillRect(offX + bx + bw * .3, offY + base - bh + 34, 24, 38); if (bw > 140) x.fillRect(offX + bx + bw * .62, offY + base - bh + 60, 20, 32); } } }

// ---------- props ----------
function camel(x, cx, by, s, f, t, load) { x.save(); x.translate(cx, by); x.scale(f * s, s); const st = Math.sin(t * 5);
  x.lineWidth = 16; x.lineCap = 'round'; x.strokeStyle = x.fillStyle; [[-70, st], [-40, -st], [50, -st], [80, st]].forEach(([lx, a]) => { x.beginPath(); x.moveTo(lx, -150); x.lineTo(lx + 14 * a, -60); x.lineTo(lx + 6 * a, 0); x.stroke(); });
  x.beginPath(); x.moveTo(-110, -150); x.bezierCurveTo(-120, -230, -40, -300, 0, -230); x.bezierCurveTo(30, -290, 90, -240, 110, -170); x.quadraticCurveTo(150, -190, 160, -260); x.quadraticCurveTo(170, -320, 210, -320); x.lineTo(232, -300); x.lineTo(196, -290); x.quadraticCurveTo(178, -210, 120, -130); x.lineTo(-100, -120); x.closePath(); x.fill();
  if (load) { x.fillStyle = load; x.fillRect(-80, -300, 150, 60); x.fillStyle = '#d7ad52'; x.fillRect(-80, -280, 150, 8); x.fillRect(-10, -300, 10, 60); } x.restore(); }
function chest(x, cx, by, s, lidA, col) { x.save(); x.translate(cx, by); x.scale(s, s); x.fillStyle = col || '#2b1606'; x.fillRect(-80, -90, 160, 90); x.fillStyle = '#d7ad52'; x.fillRect(-80, -62, 160, 8); x.fillRect(-6, -90, 12, 90);
  x.translate(-80, -90); x.rotate(-1.9 * (lidA || 0)); x.fillStyle = col || '#2b1606'; x.beginPath(); x.moveTo(0, 0); x.lineTo(160, 0); x.quadraticCurveTo(80, -44, 0, 0); x.fill(); x.restore(); }
function coins(x, cx, by, w, h, seed) { const r = rng(seed); x.fillStyle = '#e2b54e'; x.beginPath(); x.moveTo(cx - w / 2, by); x.quadraticCurveTo(cx, by - h * 2, cx + w / 2, by); x.fill(); x.fillStyle = '#fff0b0'; for (let i = 0; i < w / 6; i++) { const px = cx + (r() - .5) * w * .8, py = by - r() * h * .9; x.beginPath(); x.ellipse(px, py, 8, 4, 0, 0, 6.3); x.fill(); } }
function bigKey(x, cx, cy, s, rot) { x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s); x.fillStyle = '#c99a45'; x.beginPath(); x.arc(-140, 0, 50, 0, 6.3); x.fill(); x.fillRect(-100, -14, 260, 28); x.fillRect(110, 14, 22, 40); x.fillRect(146, 14, 22, 30); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(-140, 0, 24, 0, 6.3); x.fill(); x.restore(); }
function rock(x, cx, cy, s) { x.beginPath(); x.moveTo(cx - 140 * s, cy); x.quadraticCurveTo(cx - 170 * s, cy - 120 * s, cx - 60 * s, cy - 160 * s); x.quadraticCurveTo(cx + 60 * s, cy - 200 * s, cx + 150 * s, cy - 90 * s); x.quadraticCurveTo(cx + 170 * s, cy, cx + 40 * s, cy + 20 * s); x.closePath(); x.fill(); }
function lying(x, cx, by, h, cloth, body, rim) { x.save(); x.fillStyle = body; x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 18; x.shadowOffsetY = 8; x.beginPath(); x.ellipse(cx, by - h * .07, h * .42, h * .075, 0, 0, 6.3); x.fill(); x.shadowColor = 'transparent';
  x.fillStyle = cloth; x.beginPath(); x.ellipse(cx - h * .44, by - h * .1, h * .09, h * .08, 0, 0, 6.3); x.fill(); x.fillStyle = rim; x.fillRect(cx - h * .4, by - h * .15, h * .8, 3); x.restore(); }
function houseOfLight(x, cx, cy, s, a) { if (a <= 0) return; x.save(); x.globalAlpha = a; x.globalCompositeOperation = 'lighter'; glowAt(x, cx, cy, 420 * s, '255,226,160', .6); x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(255,246,220,.95)';
  x.beginPath(); x.moveTo(cx - 140 * s, cy + 90 * s); x.lineTo(cx - 140 * s, cy - 40 * s); x.lineTo(cx, cy - 130 * s); x.lineTo(cx + 140 * s, cy - 40 * s); x.lineTo(cx + 140 * s, cy + 90 * s); x.closePath(); x.fill(); dome(x, cx, cy - 120 * s, 50 * s);
  x.globalCompositeOperation = 'destination-out'; arch(x, cx, cy + 90 * s, 70 * s, 140 * s); x.fill(); x.restore(); }
function rat(x, cx, by, s, f, t) { x.save(); x.translate(cx, by); x.scale(f * s, s); x.fillStyle = '#120a06'; x.beginPath(); x.ellipse(0, -16, 34, 16, 0, 0, 6.3); x.fill(); x.beginPath(); x.moveTo(26, -22); x.lineTo(54, -12 + 3 * Math.sin(t * 20)); x.lineTo(28, -6); x.fill(); x.beginPath(); x.arc(20, -30, 7, 0, 6.3); x.fill();
  x.strokeStyle = '#120a06'; x.lineWidth = 3; x.beginPath(); x.moveTo(-32, -14); x.quadraticCurveTo(-70, -10, -80, -34); x.stroke(); x.restore(); }
function thorns(x, cx, by, h, seed) { const r = rng(seed); x.lineWidth = 4; x.lineCap = 'round'; const br = (px, py, a, l, d) => { if (d > 3) return; const ex = px + Math.sin(a) * l, ey = py - Math.cos(a) * l; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke(); for (let k = 0; k < 2; k++) br(ex, ey, a + (r() - .5) * 1.4, l * .62, d + 1); }; br(cx, by, 0, h * .4, 0); }
// ================= character rig v2: a man in a white thobe and ghutra, lit like a painting =================
// Painted in h-units on an offscreen canvas, then lit (ambient tint + key light + rim light) and given a cast shadow.
const FC = mk(1800, 1800), FX = FC.getContext('2d'), RC = mk(1800, 1800), RX = RC.getContext('2d');
const PAL_M = { robe: '#efe9dc', far: '#cfc6b4', head: '#f8f4ea' }, PAL_G = { robe: '#f1e7e4', far: '#cdbfbd', head: '#dba29c', fem: 1 }, PAL_MOM = { robe: '#5a4060', far: '#463049', head: '#7d5a80', fem: 1 };
const PAL_OLD = { robe: '#e4ddcc', far: '#c2b8a4', head: '#f4f0e6', beard: '#d8d3ca' }, PAL_KID = { robe: '#f2ede2', far: '#d2c9b8', head: '#f8f4ea', kid: 1 };
const ROBE_C = '#efe9dc', ROBE_FAR = '#cfc6b4', GHUTRA_C = '#f8f4ea', SKIN_C = '#c99a6c', BEARD_C = '#2e2018', SHOE_C = '#2a1c14';
function smooth(F, pts, sharp = {}) { const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  F.beginPath(); const p0 = sharp[0] ? pts[0] : mid(pts[n - 1], pts[0]); F.moveTo(p0[0], p0[1]);
  for (let i = 0; i < n; i++) { const c = pts[i], nx = pts[(i + 1) % n], e = sharp[(i + 1) % n] ? nx : mid(c, nx);
    if (sharp[i]) { F.lineTo(c[0], c[1]); F.lineTo(e[0], e[1]); } else F.quadraticCurveTo(c[0], c[1], e[0], e[1]); }
  F.closePath(); }
function limb(F, S, J, a, col, shadow) { const [a1, a2] = a, U = .17, L = .16;
  const E2 = [J[0] + U * Math.sin(a1), J[1] + U * Math.cos(a1)], d = [Math.sin(a1 + a2), Math.cos(a1 + a2)], Wr = [E2[0] + L * d[0], E2[1] + L * d[1]];
  F.fillStyle = SKIN_C; F.save(); F.translate(Wr[0] + d[0] * .03, Wr[1] + d[1] * .03); F.rotate(Math.atan2(d[1], d[0])); F.beginPath(); F.ellipse(0, 0, .034, .021, 0, 0, 6.3); F.fill(); F.restore();
  F.strokeStyle = col; F.lineCap = 'round'; F.lineJoin = 'round'; F.lineWidth = .098;
  if (shadow) { F.shadowColor = 'rgba(70,50,30,.38)'; F.shadowBlur = .035 * S; F.shadowOffsetY = .008 * S; }
  F.beginPath(); F.moveTo(J[0], J[1]); F.lineTo(E2[0], E2[1]); F.lineTo(Wr[0] - d[0] * .03, Wr[1] - d[1] * .03); F.stroke(); F.shadowColor = 'transparent';
  F.lineCap = 'butt'; F.lineWidth = .118; F.beginPath(); F.moveTo(Wr[0] - d[0] * .075, Wr[1] - d[1] * .075); F.lineTo(Wr[0], Wr[1]); F.stroke();
  F.strokeStyle = 'rgba(90,70,50,.22)'; F.lineWidth = .006; F.beginPath(); F.moveTo(E2[0] - d[1] * .03, E2[1] + d[0] * .03); F.lineTo(E2[0] + d[0] * .06, E2[1] + d[1] * .06); F.stroke();
  return Wr; }
// ---- side view. p: kneel 0..1, bend, nod, stride, phase, na:[a1,a2] near arm, fa: far arm (angles from straight-down, + = forward)
function sideJ(p) { const k = p.kneel || 0, b = p.bend || 0, L = (a, c) => a + (c - a) * k;
  const P = [L(0, -.07), L(-.47, -.17)], u = [Math.sin(b), -Math.cos(b)], v = [Math.cos(b), Math.sin(b)];
  const at = (o, a, c) => [o[0] + u[0] * a + v[0] * c, o[1] + u[1] * a + v[1] * c]; const S = at(P, .33, 0);
  return { k, b, L, P, u, v, at, S, N: at(S, .035, 0), chest: at(P, .2, .06) }; }
function sidePaint(F, p, S_) { const { k, b, L, P, at, S, N } = sideJ(p), nod = p.nod || 0, C = p.pal || PAL_M;
  const st = (p.stride || 0) * (1 - k), ph = p.phase || 0, f1 = st * Math.sin(ph), f2 = -f1, hf = Math.max(f1, f2) * .75, hb = Math.min(f1, f2) * .75;
  if (k < .9) { F.globalAlpha = 1 - k; F.fillStyle = SHOE_C; [[f2, Math.max(0, -Math.cos(ph))], [f1, Math.max(0, Math.cos(ph))]].forEach(([fx, up]) => { F.beginPath(); F.ellipse(fx + .035, -.014 - up * st * .35, .058, .02, 0, 0, 6.3); F.fill(); }); F.globalAlpha = 1; }
  limb(F, S_, at(S, -.03, .012), p.fa || [.1, .15], C.far, false);
  const pts = [at(S, .035, -.035), at(S, 0, -.088), at(P, .15, -.1), at(P, 0, -.104),
    [L(-.11, -.215), L(-.25, -.1)], [L(-.122 + hb, -.28), L(-.012, 0)], [L(.122 + hf, .28), L(-.012, 0)], [L(.112 + hf * .5, .26), L(-.25, -.105)], [L(.102, .11), L(-.38, -.168)],
    at(P, 0, .1), at(P, .2, .108), at(S, 0, .078), at(S, .035, .036)];
  smooth(F, pts, { 5: 1, 6: 1 }); F.fillStyle = C.robe; F.fill();
  F.save(); F.clip(); F.strokeStyle = 'rgba(96,74,52,.2)'; F.lineWidth = .007; F.lineCap = 'round';
  [[-.03, .25], [.035, .5], [-.07, .75]].forEach(([o, e], i) => { F.beginPath(); F.moveTo(P[0] + o, P[1] + .03); F.quadraticCurveTo(P[0] + o * 1.6 + (i - 1) * .01, (P[1] - .01) * .5, lerp(pts[5][0], pts[6][0], e), -.03); F.stroke(); });
  F.strokeStyle = 'rgba(96,74,52,.16)'; F.beginPath(); F.moveTo(...at(S, -.02, .07)); F.quadraticCurveTo(...at(P, .16, .02), ...at(P, .02, .08)); F.stroke();
  const sg = F.createLinearGradient(0, -.2, 0, 0); sg.addColorStop(0, 'rgba(60,44,30,0)'); sg.addColorStop(1, 'rgba(60,44,30,.22)'); F.fillStyle = sg; F.fillRect(-1, -.2, 2, .2); F.restore();
  if (C.fem) limb(F, S_, at(S, -.03, -.008), p.na || [.08, .12], C.robe, true);
  // head
  F.save(); F.translate(N[0], N[1]); F.rotate(b + nod);
  if (C.fem) { F.fillStyle = SKIN_C; F.beginPath(); F.ellipse(.012, -.078, .05, .062, 0, 0, 6.3); F.fill(); F.fillStyle = C.head; F.shadowColor = 'rgba(70,50,30,.3)'; F.shadowBlur = .02 * S_;
    smooth(F, [[.058, -.112], [.02, -.165], [-.05, -.158], [-.086, -.09], [-.092, 0], [-.14, .2], [-.07, .285], [.06, .262], [.118, .175], [.072, .04], [.034, .0], [.027, -.045], [.047, -.08]]); F.fill(); F.shadowColor = 'transparent';
    F.strokeStyle = 'rgba(80,40,40,.2)'; F.lineWidth = .006; F.lineCap = 'round'; F.beginPath(); F.moveTo(-.03, -.08); F.quadraticCurveTo(-.07, .05, -.09, .22); F.moveTo(.02, .02); F.quadraticCurveTo(.03, .12, .06, .22); F.moveTo(-.02, .03); F.quadraticCurveTo(-.03, .15, -.02, .26); F.stroke(); F.restore(); return; }
  F.fillStyle = SKIN_C; F.beginPath(); F.ellipse(.006, -.078, .055, .066, 0, 0, 6.3); F.fill(); F.fillRect(-.022, -.03, .05, .05);
  F.fillStyle = C.kid ? SKIN_C : (C.beard || BEARD_C); F.beginPath(); F.moveTo(.012, -.062); F.quadraticCurveTo(.04, -.04, .06, -.052); F.quadraticCurveTo(.068, -.01, .04, .012); F.quadraticCurveTo(.02, .02, .008, 0); F.closePath(); F.fill();
  F.fillStyle = GHUTRA_C; F.shadowColor = 'rgba(70,50,30,.3)'; F.shadowBlur = .02 * S_;
  smooth(F, [[.058, -.11], [.02, -.162], [-.05, -.155], [-.082, -.09], [-.086, -.01], [-.128, .11], [-.06, .125], [-.012, .075], [.036, .092], [.03, .0], [.02, -.04], [.046, -.075]], { 5: 1, 8: 1 }); F.fill(); F.shadowColor = 'transparent';
  F.strokeStyle = 'rgba(96,74,52,.2)'; F.lineWidth = .006; F.beginPath(); F.moveTo(-.03, -.1); F.quadraticCurveTo(-.06, -.02, -.09, .09); F.moveTo(.01, -.09); F.quadraticCurveTo(-.01, 0, .01, .07); F.stroke();
  F.strokeStyle = '#17120e'; F.lineWidth = .013; F.lineCap = 'round'; [0, .017].forEach(o => { F.beginPath(); F.moveTo(.057, -.118 + o); F.quadraticCurveTo(.0, -.158 + o, -.078, -.112 + o); F.stroke(); });
  F.restore();
  limb(F, S_, at(S, -.03, -.008), p.na || [.08, .12], C.robe, true); }
// ---- back view. p: sit 0..1, la/ra:[a1,a2] (+ = outward), up (head tilted back 0..1), sway
function backPaint(F, p, S_) { const s = p.sit || 0, L = (a, c) => a + (c - a) * s, up = p.up || 0, C = p.pal || PAL_M;
  const shY = L(-.8, -.47), shW = .134, wY = L(-.5, -.24), wW = L(.12, .155), hY = L(-.28, -.1), hW = L(.13, .235), hemW = L(.152, .27);
  if (s < .9) { F.globalAlpha = 1 - s; F.fillStyle = SHOE_C; [-.06, .06].forEach(fx => { F.beginPath(); F.ellipse(fx, -.012, .04, .018, 0, 0, 6.3); F.fill(); }); F.globalAlpha = 1; }
  const half = [[.07, shY - .048], [shW + .012, shY - .022], [shW + .004, shY + .1], [wW, wY], [hW, hY], [hemW, -.012]];
  const pts = [[0, shY - .052], ...half.map(([a, c]) => [-a, c]), ...half.slice().reverse()];
  smooth(F, pts, { 6: 1, 7: 1 }); F.fillStyle = C.robe; F.fill();
  F.save(); F.clip(); F.strokeStyle = 'rgba(96,74,52,.18)'; F.lineWidth = .007; F.lineCap = 'round';
  [-.06, 0, .07].forEach((o, i) => { F.beginPath(); F.moveTo(o * .5, wY); F.quadraticCurveTo(o * 1.2, wY * .5, o * 1.9, -.03); F.stroke(); });
  const sg = F.createLinearGradient(0, -.22, 0, 0); sg.addColorStop(0, 'rgba(60,44,30,0)'); sg.addColorStop(1, 'rgba(60,44,30,.25)'); F.fillStyle = sg; F.fillRect(-1, -.22, 2, .22); F.restore();
  const armL = limbB(F, S_, [-(shW - .012), shY + .025], p.la || [.1, .08], -1, C.robe), armR = limbB(F, S_, [shW - .012, shY + .025], p.ra || [.1, .08], 1, C.robe);
  const hy = shY - .112 + up * .018;
  F.fillStyle = C.head; F.shadowColor = 'rgba(70,50,30,.32)'; F.shadowBlur = .022 * S_; F.shadowOffsetY = .006 * S_;
  if (C.fem) { const kh = [[.06, hy - .064], [.078, hy], [.115, hy + .09], [.168, shY + .1], [.178, wY + .02]]; smooth(F, [[0, hy - .086], ...kh.map(([a, c]) => [-a, c]), [-.1, wY + .15], [0, wY + .17], [.1, wY + .15], ...kh.slice().reverse()]); F.fill(); F.shadowColor = 'transparent'; F.shadowOffsetY = 0;
    F.strokeStyle = 'rgba(80,40,40,.2)'; F.lineWidth = .006; F.lineCap = 'round'; F.beginPath(); F.moveTo(0, hy + .02); F.lineTo(0, wY + .13); F.moveTo(-.05, hy + .05); F.quadraticCurveTo(-.09, shY + .1, -.1, wY + .1); F.moveTo(.05, hy + .05); F.quadraticCurveTo(.09, shY + .1, .1, wY + .1); F.stroke(); return; }
  const gh = [[.058, hy - .062 + up * .02], [.071, hy], [.088, hy + .085], [.112, shY + .078]]; smooth(F, [[0, hy - .084 + up * .03], ...gh.map(([a, c]) => [-a, c]), [0, shY + .185], ...gh.slice().reverse()], { 5: 1 }); F.fill(); F.shadowColor = 'transparent'; F.shadowOffsetY = 0;
  F.strokeStyle = 'rgba(96,74,52,.18)'; F.lineWidth = .006; F.beginPath(); F.moveTo(0, hy - .02); F.lineTo(0, shY + .16); F.moveTo(-.04, hy + .03); F.quadraticCurveTo(-.06, shY, -.07, shY + .09); F.moveTo(.04, hy + .03); F.quadraticCurveTo(.06, shY, .07, shY + .09); F.stroke();
  F.strokeStyle = '#17120e'; F.lineWidth = .013; F.lineCap = 'round'; [0, .017].forEach(o => { F.beginPath(); F.ellipse(0, hy - .05 + o + up * .03, .06, .016 + up * .014, 0, .12, Math.PI - .12); F.stroke(); }); }
function limbB(F, S_, J, a, side, col) { const [a1, a2] = a, U = .17, Lg = .16;
  const E2 = [J[0] + side * U * Math.sin(a1), J[1] + U * Math.cos(a1)], d = [side * Math.sin(a1 + a2), Math.cos(a1 + a2)], Wr = [E2[0] + Lg * d[0], E2[1] + Lg * d[1]];
  F.fillStyle = SKIN_C; F.save(); F.translate(Wr[0] + d[0] * .03, Wr[1] + d[1] * .03); F.rotate(Math.atan2(d[1], d[0])); F.beginPath(); F.ellipse(0, 0, .034, .022, 0, 0, 6.3); F.fill(); F.restore();
  F.strokeStyle = col || ROBE_C; F.lineCap = 'round'; F.lineJoin = 'round'; F.lineWidth = .094; F.shadowColor = 'rgba(70,50,30,.3)'; F.shadowBlur = .03 * S_;
  F.beginPath(); F.moveTo(J[0], J[1]); F.lineTo(E2[0], E2[1]); F.lineTo(Wr[0] - d[0] * .03, Wr[1] - d[1] * .03); F.stroke(); F.shadowColor = 'transparent';
  F.lineCap = 'butt'; F.lineWidth = .114; F.beginPath(); F.moveTo(Wr[0] - d[0] * .07, Wr[1] - d[1] * .07); F.lineTo(Wr[0], Wr[1]); F.stroke(); return Wr; }
// ---- lighting + compositing. f: {x,y,h,face, view:'side'|'back', pose, lit:{amb:[r,g,b,a], key:{side,col,a}, rims:[{side,dy,col,a,w}]}, shadow:{a,sk,sy,blur}, only:'silh', col}
function hero(x, f) { const m = x.getTransform(), q = Math.min(Math.hypot(m.a, m.b), 1000 / f.h), S = f.h * q, fc = f.face || 1;
  const bx = Math.floor(900 - S * .95), by = Math.floor(1500 - S * 1.2), bw = Math.ceil(S * 1.9), bh = Math.ceil(S * 1.3);
  FX.setTransform(1, 0, 0, 1, 0, 0); FX.globalCompositeOperation = 'source-over'; FX.globalAlpha = 1; FX.shadowColor = 'transparent'; FX.clearRect(bx - 4, by - 4, bw + 8, bh + 8);
  FX.setTransform(S * fc, 0, 0, S, 900, 1500); (f.view === 'back' ? backPaint : sidePaint)(FX, f.pose || {}, S); FX.setTransform(1, 0, 0, 1, 0, 0);
  const mask = col => { RX.setTransform(1, 0, 0, 1, 0, 0); RX.globalCompositeOperation = 'source-over'; RX.clearRect(bx - 4, by - 4, bw + 8, bh + 8); RX.drawImage(FC, bx, by, bw, bh, bx, by, bw, bh); RX.globalCompositeOperation = 'source-in'; RX.fillStyle = col; RX.fillRect(bx, by, bw, bh); RX.globalCompositeOperation = 'source-over'; };
  const put = (a) => { x.globalAlpha = a; x.drawImage(a === -1 ? RC : RC, bx, by, bw, bh, bx - 900, by - 1500, bw, bh); x.globalAlpha = 1; };
  x.save(); x.translate(f.x, f.y); x.scale(1 / q, 1 / q);
  if (f.only === 'silh') { mask(f.col || '#000'); if (f.blur) x.filter = `blur(${f.blur * q}px)`; put(f.a ?? 1); x.filter = 'none'; x.restore(); return; }
  const sh = f.shadow; if (sh && sh.a > 0) { mask('#000'); x.save(); x.transform(1, 0, sh.sk ?? .6, -(sh.sy ?? .22), 0, 0); x.filter = `blur(${(sh.blur ?? 7) * q}px)`; put(sh.a); x.filter = 'none'; x.restore(); }
  const lit = f.lit || {}; FX.globalCompositeOperation = 'source-atop';
  if (lit.amb) { FX.fillStyle = `rgba(${lit.amb[0]},${lit.amb[1]},${lit.amb[2]},${lit.amb[3]})`; FX.fillRect(bx, by, bw, bh); }
  if (lit.key) { const sd = lit.key.side, x0 = 900 + sd * S * (lit.key.edge ?? .22), x1 = 900 - sd * S * (lit.key.far ?? .1), gr = FX.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, `rgba(${lit.key.col},${lit.key.a})`); gr.addColorStop(1, `rgba(${lit.key.col},0)`); FX.fillStyle = gr; FX.fillRect(bx, by, bw, bh); }
  (lit.rims || []).forEach(r => { RX.setTransform(1, 0, 0, 1, 0, 0); RX.globalCompositeOperation = 'source-over'; RX.clearRect(bx - 4, by - 4, bw + 8, bh + 8); RX.drawImage(FC, bx, by, bw, bh, bx, by, bw, bh);
    RX.globalCompositeOperation = 'destination-out'; const w = (r.w ?? .012) * S; RX.drawImage(FC, bx, by, bw, bh, bx - r.side * w, by + (r.dy ?? .3) * w, bw, bh);
    RX.globalCompositeOperation = 'source-in'; RX.fillStyle = `rgba(${r.col},${r.a})`; RX.fillRect(bx, by, bw, bh); RX.globalCompositeOperation = 'source-over';
    FX.globalCompositeOperation = 'source-atop'; FX.drawImage(RC, bx, by, bw, bh, bx, by, bw, bh); });
  FX.globalCompositeOperation = 'source-over';
  x.globalAlpha = f.a ?? 1; x.drawImage(FC, bx, by, bw, bh, bx - 900, by - 1500, bw, bh); x.globalAlpha = 1; x.restore(); }
const DUR = 47.7, NOFADE = true;
const HOOK = '', HOOK_END = 0, BIG = ['', -9, -9];
const CAP_Y = 250, CREDIT = '', SRC = '';
const CUES = [[0.14, 4.82, "أَمَّن يُجِيبُ الْمُضْطَرَّ", 1, [["أَمَّن", 0.2, 1.66], ["يُجِيبُ", 1.66, 3.55], ["الْمُضْطَرَّ", 3.55, 4.85]]], [4.84, 11.77, "إِذَا دَعَاهُ وَيَكْشِفُ السُّوءَ", 1, [["إِذَا", 4.9, 5.75], ["دَعَاهُ", 5.75, 6.78], ["وَيَكْشِفُ", 6.78, 8.03], ["السُّوءَ", 8.03, 11.8]]], [11.79, 15.05, "وَيَجْعَلُكُمْ", 1, [["وَيَجْعَلُكُمْ", 11.85, 14.6]]], [15.44, 21.76, "وَيَجْعَلُكُمْ خُلَفَاءَ الْأَرْضِ", 1, [["وَيَجْعَلُكُمْ", 15.5, 17.05], ["خُلَفَاءَ", 17.05, 20.7], ["الْأَرْضِ", 20.7, 21.8]]], [21.78, 29.85, "أَءِلَٰهٌ مَّعَ اللَّهِ", 1, [["أَءِلَٰهٌ", 21.84, 23.2], ["مَّعَ", 23.2, 24.55], ["اللَّهِ", 24.55, 29.4]]], [30.79, 37.3, "أَءِلَٰهٌ مَّعَ اللَّهِ", 1, [["أَءِلَٰهٌ", 30.85, 32.2], ["مَّعَ", 32.2, 33.38], ["اللَّهِ", 33.38, 36.85]]], [37.59, 47.35, "قَلِيلًا مَّا تَذَكَّرُونَ", 1, [["قَلِيلًا", 37.65, 38.75], ["مَّا", 38.75, 40.9], ["تَذَكَّرُونَ", 40.9, 46.9]]]];
const ENG = [[0.14, 4.82, "Who answers the desperate one"], [4.84, 11.77, "when he calls, and lifts the harm,"], [11.79, 15.05, "and makes you,"], [15.44, 21.76, "and makes you successors on the earth?"], [21.78, 29.85, "Is there any god with Allah?"], [30.79, 37.3, "Is there any god with Allah?"], [37.59, 47.35, "How little you remember."]];
// ---------- helpers ----------
const plate = (w, h, x0, y0, p, draw, blur) => { let c = mk(w, h); const x = c.getContext('2d'); x.translate(-x0, -y0); draw(x); if (blur) { const b = mk(w, h), bx = b.getContext('2d'); bx.filter = `blur(${blur}px)`; bx.drawImage(c, 0, 0); c = b; } return { c, x: x0, y: y0, p, bg: true }; };
const add = (x, fn) => { x.globalCompositeOperation = 'lighter'; fn(); x.globalCompositeOperation = 'source-over'; };
const glow = (x, px, py, r, c, a) => add(x, () => glowAt(x, px, py, r, c, a));
const vgrad = (x, y0, y1, stops) => { const gr = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([s, c]) => gr.addColorStop(s, c)); return gr; };
const cam = (cx, cy, z) => ({ x: cx - 540, y: cy - 960, z });
const camTr = keys => t => cam(tr(t, keys.map(k => [k[0], k[1]])), tr(t, keys.map(k => [k[0], k[2]])), tr(t, keys.map(k => [k[0], k[3]])));
const back = (t, a, b) => { const u = seg(t, a, b), c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
function starsOn(x, n, seed, x0, y0, w, h) { const r = rng(seed); for (let i = 0; i < n; i++) { const big = r() < .06; x.fillStyle = `rgba(${220 + r() * 35 | 0},${225 + r() * 30 | 0},255,${.25 + r() * .7})`; x.beginPath(); x.arc(x0 + r() * w, y0 + r() * h, big ? 2.2 + r() * 1.4 : .7 + r() * 1.3, 0, 6.3); x.fill(); } }
function duneFn(w, y0, amp, seed) { const r = rng(seed), ph = [r() * 6, r() * 6, r() * 6]; return i => y0 + amp * (Math.sin(i / w * 7 + ph[0]) * .6 + Math.sin(i / w * 15 + ph[1]) * .3 + Math.sin(i / w * 29 + ph[2]) * .1); }
function dune(x, x0, w, Y, hgt, top, bot, crest, shadeSeed) { x.fillStyle = vgrad(x, Y(0) - 60, Y(0) + hgt, [[0, top], [1, bot]]); x.beginPath(); x.moveTo(x0, Y(0) + hgt + 400); for (let i = 0; i <= w; i += 8) x.lineTo(x0 + i, Y(i)); x.lineTo(x0 + w, Y(0) + hgt + 400); x.fill();
  if (shadeSeed) { const r = rng(shadeSeed); x.save(); x.beginPath(); x.moveTo(x0, Y(0) + hgt + 400); for (let i = 0; i <= w; i += 8) x.lineTo(x0 + i, Y(i)); x.lineTo(x0 + w, Y(0) + hgt + 400); x.clip(); x.strokeStyle = crest || '#fff'; x.lineWidth = 1.6; for (let k = 1; k < 9; k++) { x.globalAlpha = .16 / k + .02; x.beginPath(); for (let i = 0; i <= w; i += 8) { const yy = Y(i) + k * k * 5 + 10 * Math.sin(i * .011 + k * 1.7 + r()*.0); i ? x.lineTo(x0 + i, yy) : x.moveTo(x0 + i, yy); } x.stroke(); } x.restore(); }
  if (crest) { x.strokeStyle = crest; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= w; i += 8) i ? x.lineTo(x0 + i, Y(i)) : x.moveTo(x0 + i, Y(i)); x.stroke(); } }
function bird(x, bx, by, s, flap, col) { x.strokeStyle = col; x.lineWidth = Math.max(1.5, s * .17); x.lineCap = 'round'; const w = Math.sin(flap); x.beginPath(); x.moveTo(bx - s, by - s * .55 * w); x.quadraticCurveTo(bx - s * .45, by - s * .3 * w - s * .22, bx, by); x.quadraticCurveTo(bx + s * .45, by - s * .3 * w - s * .22, bx + s, by - s * .55 * w); x.stroke(); }
function tanglePts(R, t, seed, n = 1100) { const r = rng(seed), f = [11 + r() * 4, 17 + r() * 5, 29 + r() * 6, 13 + r() * 4, 19 + r() * 5, 31 + r() * 6], ph = f.map(() => r() * 6.3), P = [];
  for (let i = 0; i < n; i++) { const u = i / n * 6.283, env = 1.25 * (.8 + .2 * Math.sin(u * 5 + ph[1]));
    P.push([R * env * (.55 * Math.sin(f[0] * u + ph[0] + t * .7) + .3 * Math.sin(f[1] * u + ph[1] - t * .9) + .15 * Math.sin(f[2] * u + ph[2] + t * 1.3)), R * env * (.55 * Math.cos(f[3] * u + ph[3] - t * .6) + .3 * Math.sin(f[4] * u + ph[4] + t * .8) + .15 * Math.cos(f[5] * u + ph[5] - t * 1.1))]); } return P; }
function strokePts(x, P, cx, cy, n) { x.beginPath(); for (let i = 0; i < Math.min(n ?? P.length, P.length); i++) i ? x.lineTo(cx + P[i][0], cy + P[i][1]) : x.moveTo(cx + P[i][0], cy + P[i][1]); x.stroke(); }
function fanoos(x, cx, top, s, sw) { x.save(); x.translate(cx, top); x.rotate(sw); x.strokeStyle = '#3a2a16'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(0, -700); x.lineTo(0, 0); x.stroke();
  x.fillStyle = '#6b4a1e'; x.beginPath(); x.moveTo(-10 * s, 0); x.quadraticCurveTo(0, -26 * s, 10 * s, 0); x.fill(); x.beginPath(); x.moveTo(-44 * s, 40 * s); x.quadraticCurveTo(-40 * s, 4 * s, 0, 0); x.quadraticCurveTo(40 * s, 4 * s, 44 * s, 40 * s); x.fill();
  x.fillStyle = '#4a3212'; x.beginPath(); x.moveTo(-44 * s, 40 * s); x.lineTo(-58 * s, 110 * s); x.lineTo(-40 * s, 180 * s); x.lineTo(40 * s, 180 * s); x.lineTo(58 * s, 110 * s); x.lineTo(44 * s, 40 * s); x.fill();
  x.fillStyle = '#6b4a1e'; x.fillRect(-46 * s, 176 * s, 92 * s, 14 * s); x.beginPath(); x.moveTo(-22 * s, 190 * s); x.lineTo(0, 222 * s); x.lineTo(22 * s, 190 * s); x.fill(); x.restore(); }
function fanoosGlass(x, cx, top, s, sw, k) { x.save(); x.translate(cx, top); x.rotate(sw); [[-50, -16], [-14, 14], [16, 50]].forEach(([a, b], i) => { x.fillStyle = `rgba(255,${190 + i * 14},${104 + i * 16},${k})`; x.beginPath(); x.moveTo(a * .8 * s, 48 * s); x.lineTo(a * s, 110 * s); x.lineTo(a * .74 * s, 172 * s); x.lineTo(b * .74 * s, 172 * s); x.lineTo(b * s, 110 * s); x.lineTo(b * .8 * s, 48 * s); x.fill(); }); x.restore(); glow(x, cx + sw * 110 * s, top + 110 * s, 300 * s, '255,170,80', .55 * k); }
function motes(x, t, n, seed, bx, by, bw, bh, col, a, rise = 0) { const r = rng(seed); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const px = bx + ((r() * bw + t * (6 + r() * 14) * (r() < .5 ? 1 : -1)) % bw + bw) % bw, ph = r(), py = by + ((r() * bh - t * rise * (.5 + r())) % bh + bh) % bh + 12 * Math.sin(t * (.6 + r()) + i), tw = .5 + .5 * Math.sin(t * (1 + r() * 2) + ph * 6.3);
  x.fillStyle = `rgba(${col},${a * tw})`; x.beginPath(); x.arc(px, py, 1.4 + r() * 2.2, 0, 6.3); x.fill(); } x.globalCompositeOperation = 'source-over'; }

const FL = 1300;
const winPath = x => { x.beginPath(); x.moveTo(690, 1010); x.lineTo(690, 600); x.quadraticCurveTo(690, 430, 830, 390); x.quadraticCurveTo(970, 430, 970, 600); x.lineTo(970, 1010); x.closePath(); };
const bgA = plate(1700, 2400, -310, -240, 1, x => {
  x.fillStyle = vgrad(x, -240, FL, [[0, '#090b1a'], [.55, '#17172b'], [1, '#261d2c']]); x.fillRect(-310, -240, 1700, FL + 240);
  const r = rng(3); for (let i = 0; i < 70; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,10,.03)' : 'rgba(170,160,220,.014)'; x.beginPath(); x.ellipse(-310 + r() * 1700, -240 + r() * 1540, 80 + r() * 220, 50 + r() * 140, r() * 3, 0, 6.3); x.fill(); }
  glowAt(x, 830, 700, 760, '70,100,190', .22); glowAt(x, 215, 620, 520, '200,120,50', .16);
  // niche with books
  x.fillStyle = '#080914'; x.beginPath(); x.moveTo(110, 1010); x.lineTo(110, 850); x.quadraticCurveTo(110, 760, 215, 740); x.quadraticCurveTo(320, 760, 320, 850); x.lineTo(320, 1010); x.fill();
  [[128, 22, 96, '#4a2626'], [152, 18, 112, '#22393a'], [172, 26, 88, '#57482a'], [200, 16, 104, '#3a2a46'], [250, 60, 30, '#3a3026']].forEach(([bx, bw, bh, c]) => { x.fillStyle = c; x.fillRect(bx, 1006 - bh, bw, bh); });
  x.fillStyle = '#2b2233'; x.fillRect(96, 1006, 238, 14);
  // window: night sky, moon, mashrabiya lattice
  x.save(); winPath(x); x.clip(); x.fillStyle = vgrad(x, 390, 1010, [[0, '#1c3672'], [1, '#7f9bd0']]); x.fillRect(680, 380, 300, 640); starsOn(x, 30, 5, 690, 390, 280, 360);
  glowAt(x, 884, 540, 210, '225,235,255', .7); x.fillStyle = '#f6f9ff'; x.beginPath(); x.arc(884, 540, 46, 0, 6.3); x.fill();
  x.strokeStyle = '#090a16'; x.lineWidth = 9; for (let i = -14; i < 16; i++) { x.beginPath(); x.moveTo(680 + i * 58, 380); x.lineTo(680 + i * 58 + 640, 1020); x.moveTo(980 - i * 58, 380); x.lineTo(980 - i * 58 - 640, 1020); x.stroke(); } x.restore();
  winPath(x); x.strokeStyle = '#231c2c'; x.lineWidth = 30; x.stroke(); winPath(x); x.strokeStyle = 'rgba(150,175,235,.4)'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#2d2437'; x.fillRect(650, 1004, 360, 30); x.fillStyle = 'rgba(160,185,240,.35)'; x.fillRect(650, 1004, 360, 3);
  // tiled dado
  x.fillStyle = 'rgba(6,6,18,.4)'; x.fillRect(-310, 1130, 1700, 170); x.strokeStyle = 'rgba(190,160,110,.11)'; x.lineWidth = 2; for (let i = -6; i < 30; i++) { const cx = -310 + i * 64; x.beginPath(); x.moveTo(cx, 1215); x.lineTo(cx + 32, 1150); x.lineTo(cx + 64, 1215); x.lineTo(cx + 32, 1280); x.closePath(); x.stroke(); }
  x.fillStyle = 'rgba(200,170,110,.22)'; x.fillRect(-310, 1128, 1700, 3);
  // floor
  x.fillStyle = vgrad(x, FL, 2160, [[0, '#1c1725'], [.5, '#0d0b14'], [1, '#050409']]); x.fillRect(-310, FL, 1700, 900); x.fillStyle = 'rgba(170,165,210,.16)'; x.fillRect(-310, FL, 1700, 2);
  // moonlight thrown on the floor, cut by the lattice
  x.save(); x.beginPath(); x.moveTo(520, FL + 8); x.lineTo(860, FL + 8); x.lineTo(640, FL + 330); x.lineTo(120, FL + 330); x.closePath(); x.clip(); x.fillStyle = vgrad(x, FL, FL + 330, [[0, 'rgba(120,150,235,.34)'], [1, 'rgba(120,150,235,.05)']]); x.fillRect(0, FL, 1000, 400);
  x.strokeStyle = 'rgba(8,8,20,.5)'; x.lineWidth = 10; for (let i = -6; i < 16; i++) { x.beginPath(); x.moveTo(100 + i * 74, FL); x.lineTo(100 + i * 74 - 330, FL + 340); x.moveTo(-100 + i * 74, FL); x.lineTo(-100 + i * 74 + 120, FL + 340); x.stroke(); } x.restore();
  // rug
  x.save(); x.translate(500, FL + 20); x.fillStyle = '#1f4a43'; x.beginPath(); x.moveTo(-250, -12); x.lineTo(250, -12); x.lineTo(300, 44); x.lineTo(-300, 44); x.fill(); x.strokeStyle = 'rgba(214,170,92,.7)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-238, -4); x.lineTo(238, -4); x.lineTo(280, 36); x.lineTo(-280, 36); x.closePath(); x.stroke();
  x.fillStyle = 'rgba(214,170,92,.55)'; for (let i = -5; i <= 5; i++) { x.beginPath(); x.moveTo(i * 46, 6); x.lineTo(i * 48 + 14, 16); x.lineTo(i * 50, 27); x.lineTo(i * 48 - 14, 16); x.fill(); } x.restore();
});
const fgA = plate(1900, 2500, -410, -290, 1.28, x => { x.fillStyle = '#04040a'; x.beginPath(); x.moveTo(-410, -290); x.lineTo(-60, -290); x.bezierCurveTo(-140, 500, -30, 1100, -150, 2210); x.lineTo(-410, 2210); x.fill(); x.beginPath(); x.moveTo(1490, -290); x.lineTo(1150, -290); x.bezierCurveTo(1210, 500, 1120, 1100, 1230, 2210); x.lineTo(1490, 2210); x.fill(); }, 14);

const G = PAL_G, rimsBoth = (col, a, w = .014) => [{ side: 1, col, a, w }, { side: -1, col, a, w }];
const mixc = (a, b, k) => a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',');
function handS(f) { const p = f.pose, j = sideJ(p), J = j.at(j.S, -.03, -.008), [a1, a2] = p.na || [.08, .12], ex = J[0] + .17 * Math.sin(a1), ey = J[1] + .17 * Math.cos(a1); return [f.x + (f.face || 1) * (ex + .2 * Math.sin(a1 + a2)) * f.h, f.y + (ey + .2 * Math.cos(a1 + a2)) * f.h]; }
function heart(x, cx, cy, s) { x.beginPath(); x.moveTo(cx, cy + s * .9); x.bezierCurveTo(cx - s * 1.5, cy - s * .2, cx - s * .6, cy - s * 1.15, cx, cy - s * .35); x.bezierCurveTo(cx + s * .6, cy - s * 1.15, cx + s * 1.5, cy - s * .2, cx, cy + s * .9); x.fill(); }
function pearl(x, px, py, k, t) { const fl = 1 + .08 * Math.sin(t * 5); glow(x, px, py, 85 * k * fl, '255,226,170', .32 * k); x.fillStyle = `rgba(255,248,226,${Math.min(1, k)})`; x.beginPath(); x.arc(px, py, 9 * Math.min(1.3, k), 0, 6.3); x.fill(); }


const skyB = plate(1700, 2500, -310, -300, .35, x => { x.fillStyle = vgrad(x, -300, 1300, [[0, '#03061a'], [.55, '#0c1c46'], [1, '#2f4c80']]); x.fillRect(-310, -300, 1700, 2500);
  const r = rng(77); x.save(); x.translate(540, 500); x.rotate(-.5); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(150,170,240,${.012 + r() * .02})`; x.beginPath(); x.ellipse((r() - .5) * 1700, (r() - .5) * 170, 120 + r() * 200, 40 + r() * 60, 0, 0, 6.3); x.fill(); } x.restore(); starsOn(x, 620, 21, -310, -300, 1700, 1500); });
const YB1 = duneFn(1900, 1000, 80, 31), YB2 = duneFn(2000, 1120, 70, 37), YB3 = duneFn(2200, 1290, 44, 35);
const dB1 = plate(1900, 1500, -410, 800, .55, x => dune(x, -410, 1900, YB1, 500, '#32497f', '#17254e', 'rgba(170,195,250,.35)', 4), 1.2);
const dB2 = plate(2000, 1500, -460, 900, .78, x => dune(x, -460, 2000, YB2, 500, '#213462', '#0e1838', 'rgba(160,185,245,.4)', 5));
const dB3 = plate(2200, 1500, -560, 1100, 1, x => dune(x, -560, 2200, YB3, 600, '#16224a', '#05070f', 'rgba(170,195,255,.55)', 6));
const gB = wx => YB3(wx + 560);

function bigStar(x, sx, sy, k, t) { if (k <= 0) return; const tw = 1 + .12 * Math.sin(t * 7); glow(x, sx, sy, 200 * k * tw, '255,226,160', .45 * k); x.globalCompositeOperation = 'lighter'; x.fillStyle = `rgba(255,244,214,${k})`;
  [[1, .03], [.03, 1], [.45, .022], [.022, .45]].forEach(([a, b], i) => { x.save(); x.translate(sx, sy); if (i > 1) x.rotate(.785); x.beginPath(); x.ellipse(0, 0, 150 * a * k * tw, 150 * b * k * tw, 0, 0, 6.3); x.fill(); x.restore(); }); x.beginPath(); x.arc(sx, sy, 12 * k, 0, 6.3); x.fill(); x.globalCompositeOperation = 'source-over'; }

const shk = (t, T, amp) => sh2(t, T - .02, T + .03, T + .08, T + .6) * amp;
const SH = { a: .4, sk: .6, sy: .15, blur: 6 };
function coin(x, cx, cy, r, a = 1) { x.save(); x.globalAlpha *= a; x.fillStyle = '#b98a2e'; x.beginPath(); x.ellipse(cx, cy, r, r * .9, 0, 0, 6.3); x.fill(); x.fillStyle = '#f0c865'; x.beginPath(); x.ellipse(cx - r * .12, cy - r * .12, r * .72, r * .62, 0, 0, 6.3); x.fill(); x.restore(); }
function pouch(x, cx, by, s, full, tip = 0) { x.save(); x.translate(cx, by); x.rotate(tip); x.scale(s, s); const w = 30 + 16 * full, h = 44 + 22 * full; x.fillStyle = '#5b3a1e'; x.beginPath(); x.moveTo(-w, 0); x.quadraticCurveTo(-w - 8, -h * .6, -12, -h); x.lineTo(12, -h); x.quadraticCurveTo(w + 8, -h * .6, w, 0); x.closePath(); x.fill();
  x.fillStyle = '#7a5230'; x.beginPath(); x.moveTo(-16, -h); x.lineTo(-22, -h - 16); x.lineTo(22, -h - 16); x.lineTo(16, -h); x.fill(); x.strokeStyle = '#d6aa5c'; x.lineWidth = 4; x.beginPath(); x.moveTo(-14, -h); x.lineTo(14, -h); x.stroke(); x.restore(); }
function openPalm(x, cx, cy, dir, tilt) { x.save(); x.translate(cx, cy); x.scale(dir * 1.7, 1.7); x.rotate(tilt);
  // sleeve
  x.fillStyle = '#e9e2cf'; x.beginPath(); x.moveTo(-700, -90); x.lineTo(-150, -62); x.lineTo(-138, 70); x.lineTo(-700, 190); x.fill(); x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.moveTo(-700, 80); x.lineTo(-138, 26); x.lineTo(-138, 70); x.lineTo(-700, 190); x.fill(); x.fillStyle = 'rgba(214,170,92,.7)'; x.fillRect(-150, -62, 10, 132);
  const sk = '#d9a878', sd = '#b5814f';
  // far fingers behind
  x.fillStyle = sd; x.beginPath(); x.moveTo(20, 22); x.quadraticCurveTo(170, 6, 222, -52); x.quadraticCurveTo(240, -70, 228, -84); x.quadraticCurveTo(214, -92, 200, -74); x.quadraticCurveTo(150, -24, 74, -16); x.quadraticCurveTo(30, -10, -14, 4); x.fill();
  // palm and near fingers, cupped
  x.fillStyle = sk; x.beginPath(); x.moveTo(-150, -44); x.quadraticCurveTo(-60, -40, -20, -8); x.quadraticCurveTo(60, 22, 150, 4); x.quadraticCurveTo(196, -10, 214, -44); x.quadraticCurveTo(226, -64, 244, -54); x.quadraticCurveTo(256, -40, 240, -8); x.quadraticCurveTo(200, 58, 110, 70); x.quadraticCurveTo(0, 82, -70, 60); x.quadraticCurveTo(-120, 52, -150, 50); x.closePath(); x.fill();
  x.fillStyle = 'rgba(90,50,24,.1)'; x.beginPath(); x.moveTo(-10, -2); x.quadraticCurveTo(60, 26, 150, 8); x.quadraticCurveTo(120, 40, 40, 38); x.quadraticCurveTo(0, 30, -10, -2); x.fill();
  x.strokeStyle = 'rgba(120,70,36,.45)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(150, 30); x.quadraticCurveTo(206, 10, 236, -30); x.moveTo(120, 52); x.quadraticCurveTo(190, 40, 232, -6); x.stroke();
  // thumb, nearest the eye
  x.fillStyle = sk; x.beginPath(); x.moveTo(-70, -30); x.quadraticCurveTo(-30, -70, 30, -74); x.quadraticCurveTo(52, -72, 50, -56); x.quadraticCurveTo(46, -42, 20, -40); x.quadraticCurveTo(-10, -34, -30, 0); x.closePath(); x.fill(); x.restore(); }
function tangle(x, cx, cy, R, t, n, a, seed) { if (a <= 0) return; const q = rng(seed); x.save(); x.globalAlpha *= a; x.lineJoin = 'round'; for (let i = 0; i < n; i++) { const ph = q() * 6.283, w1 = .5 + q() * .9, sx = .75 + q() * .5, sy = .6 + q() * .5, rot = q() * 3.14 + t * (q() - .5) * 1.4, k = 2 + Math.floor(q() * 3); x.beginPath(); for (let j = 0; j <= 60; j++) { const th = j / 60 * 6.283, r = R * (.62 + .38 * Math.sin(k * th + ph + t * w1)) * (1 + .12 * Math.sin(7 * th + ph * 2 - t * 2)); const px = r * Math.cos(th) * sx, py = r * Math.sin(th) * sy, X = cx + px * Math.cos(rot) - py * Math.sin(rot), Y = cy + px * Math.sin(rot) + py * Math.cos(rot); j ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.closePath(); x.strokeStyle = '#090a14'; x.lineWidth = 6; x.stroke(); x.strokeStyle = 'rgba(150,162,215,.4)'; x.lineWidth = 1.6; x.stroke(); } x.restore(); }

function birds(x, t, n, seed, a) { if (a <= 0) return; const q = rng(seed); x.save(); x.strokeStyle = `rgba(14,16,30,${a})`; x.lineWidth = 4; x.lineCap = 'round'; for (let i = 0; i < n; i++) { const px = -500 + ((q() * 2200 + t * (120 + q() * 80)) % 2200), py = 200 + q() * 700 + 30 * Math.sin(t * 1.3 + i), w = 14 + q() * 12, f = Math.sin(t * 9 + i * 2) * .6; x.beginPath(); x.moveTo(px - w, py - w * f); x.quadraticCurveTo(px - w * .4, py - w * .2, px, py); x.quadraticCurveTo(px + w * .4, py - w * .2, px + w, py - w * f); x.stroke(); } x.restore(); }

const litK = (k, side = 1) => ({ amb: [lerp(16, 60, k) | 0, lerp(16, 40, k) | 0, lerp(44, 36, k) | 0, lerp(.5, .25, k)], key: { side, col: mixc([150, 175, 235], [255, 208, 150], k), a: .65 }, rims: [{ side, col: mixc([170, 190, 240], [255, 214, 160], k), a: .6, w: .013 }, { side: -side, col: mixc([120, 140, 200], [200, 170, 150], k), a: .35, w: .012 }] });
const WARM = '255,200,130';
const bgE = plate(1700, 2400, -310, -240, 1, x => { x.drawImage(bgA.c, -310, -240);
  x.fillStyle = vgrad(x, FL, 2160, [[0, '#1c1725'], [.5, '#0d0b14'], [1, '#050409']]); x.fillRect(-310, FL, 1700, 900); x.fillStyle = 'rgba(170,165,210,.16)'; x.fillRect(-310, FL, 1700, 2);
  x.save(); x.beginPath(); x.moveTo(520, FL + 8); x.lineTo(860, FL + 8); x.lineTo(640, FL + 330); x.lineTo(120, FL + 330); x.closePath(); x.clip(); x.fillStyle = vgrad(x, FL, FL + 330, [[0, 'rgba(120,150,235,.34)'], [1, 'rgba(120,150,235,.05)']]); x.fillRect(0, FL, 1000, 400);
  x.strokeStyle = 'rgba(8,8,20,.5)'; x.lineWidth = 10; for (let i = -6; i < 16; i++) { x.beginPath(); x.moveTo(100 + i * 74, FL); x.lineTo(100 + i * 74 - 330, FL + 340); x.moveTo(-100 + i * 74, FL); x.lineTo(-100 + i * 74 + 120, FL + 340); x.stroke(); } x.restore(); });
function rugRoll(x) { x.save(); x.translate(60, FL + 6); x.rotate(-.14); x.fillStyle = '#1f4a43'; x.beginPath(); x.roundRect(-34, -380, 68, 380, 30); x.fill(); x.fillStyle = '#183a35'; x.beginPath(); x.ellipse(0, -376, 34, 13, 0, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(214,170,92,.75)'; x.lineWidth = 4; [-290, -100].forEach(y => { x.beginPath(); x.moveTo(-34, y); x.quadraticCurveTo(0, y + 12, 34, y); x.stroke(); }); x.restore(); }
function winLight(x, k, rgb) { if (k <= 0) return; x.save(); winPath(x); x.clip(); x.globalCompositeOperation = 'overlay'; x.fillStyle = `rgba(${rgb},${k})`; x.fillRect(680, 380, 300, 640); x.globalCompositeOperation = 'lighter'; x.fillStyle = `rgba(${rgb},${.22 * k})`; x.fillRect(680, 380, 300, 640); x.restore();
  x.save(); x.globalCompositeOperation = 'lighter'; glowAt(x, 830, 700, 760, rgb, .16 * k); x.beginPath(); x.moveTo(520, FL + 8); x.lineTo(860, FL + 8); x.lineTo(640, FL + 330); x.lineTo(120, FL + 330); x.closePath(); x.fillStyle = `rgba(${rgb},${.16 * k})`; x.fill(); x.restore(); }
const RGC = 550, RHW = 250, KY = FL + 14;
function rugPersp(x, clipX) { x.save(); if (clipX != null) { x.beginPath(); x.rect(-400, FL - 40, clipX + 400, 200); x.clip(); } x.translate(RGC, FL + 20); x.fillStyle = '#1f4a43'; x.beginPath(); x.moveTo(-RHW, -12); x.lineTo(RHW, -12); x.lineTo(RHW + 50, 44); x.lineTo(-RHW - 50, 44); x.fill(); x.strokeStyle = 'rgba(214,170,92,.7)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-RHW + 12, -4); x.lineTo(RHW - 12, -4); x.lineTo(RHW + 30, 36); x.lineTo(-RHW - 30, 36); x.closePath(); x.stroke();
  x.fillStyle = 'rgba(214,170,92,.55)'; for (let i = -5; i <= 5; i++) { x.beginPath(); x.moveTo(i * 46, 6); x.lineTo(i * 48 + 14, 16); x.lineTo(i * 50, 27); x.lineTo(i * 48 - 14, 16); x.fill(); } x.restore(); }
// ---- helper A shared toolbox
const hsh = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const shakeC = (c, s, t) => { c.x += s * Math.sin(t * 71); c.y += s * Math.cos(t * 83); return c; };
function glideP(K, t, s) { let a = [0, 0, 0], w = 0; const L = u => { if (u <= K[0][0]) return K[0].slice(1); for (let i = 1; i < K.length; i++) if (u < K[i][0]) { const k = (u - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return [1, 2, 3].map(j => lerp(K[i - 1][j], K[i][j], k)); } return K[K.length - 1].slice(1); }; for (let i = -12; i <= 12; i++) { const u = i / 4, q = Math.exp(-u * u / 2), v = L(t + u * s); v.forEach((n, j) => a[j] += n * q); w += q; } return a.map(v => v / w); }
const camG = (K, s = .3) => t => { const S = glideP(K, t, s); return cam(S[0], S[1], S[2]); };
const poly = (x, P) => { x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); };
const line = (x, P, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); };
const box = (x, X, Y, w, h, r, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); };
const ell = (x, X, Y, a, b, f, r = 0) => { x.fillStyle = f; x.beginPath(); x.ellipse(X, Y, a, b, r, 0, 6.3); x.fill(); };
const arN = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const mixH = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return `rgb(${mixc(p(a), p(b), k)})`; };
// skies: stops [[0,'#..'],..]; o: stars, moon [x,y,r], sun [x,y,r,'r,g,b'], clouds {n,seed,y,h,col,a}
const skyPl = (stops, o = {}) => plate(1700, 2500, -310, -300, o.p ?? .35, x => { x.fillStyle = vgrad(x, -300, o.y1 ?? 1400, stops); x.fillRect(-310, -300, 1700, 2500); if (o.stars) starsOn(x, o.stars, 21, -310, -300, 1700, 1300); if (o.sun) { const [a, b, r, c] = o.sun; glowAt(x, a, b, r * 7, c, .5); ell(x, a, b, r, r, `rgba(${c},1)`); } if (o.moon) { const [a, b, r] = o.moon; glowAt(x, a, b, r * 6, '190,210,255', .3); ell(x, a, b, r, r, '#eef3ff'); ell(x, a - r * .3, b - r * .2, r * .2, r * .2, 'rgba(170,186,226,.45)'); ell(x, a + r * .3, b + r * .3, r * .26, r * .26, 'rgba(170,186,226,.4)'); }
  (o.clouds || []).forEach(c => { const r = rng(c.seed); for (let i = 0; i < c.n; i++) { const X = -310 + r() * 1700, Y = c.y + r() * c.h, W0 = 150 + r() * 300; for (let j = 0; j < 9; j++) ell(x, X + (r() - .5) * W0, Y + (r() - .5) * W0 * .12, W0 * (.18 + .24 * r()), W0 * (.03 + .06 * r()), `rgba(${c.col},${c.a})`); } }); });
const hill = (y0, amp, seed, top, bot, p, crest, extra, blur) => { const Y = duneFn(2300, y0, amp, seed), q = plate(2300, 1700, -610, 500, p, x => { dune(x, -610, 2300, Y, 520, top, bot, crest, crest ? seed + 1 : 0); if (extra) extra(x, X => Y(X + 610)); }, blur); q.Y = X => Y(X + 610); return q; };
function tree(x, X, Y, h, seed, trunk, leaf, leaf2, k = 1) { const r = rng(seed), br = (a, b, l, w, ang, d) => { const c = a + Math.sin(ang) * l, e = b - Math.cos(ang) * l; line(x, [[a, b], [c, e]], trunk, w); if (d > 3) { P.push([c, e]); return; } for (let i = 0; i < (d ? 2 : 3); i++) br(c, e, l * (.62 + .16 * r()), w * .62, ang + (r() - .5) * 1.7, d + 1); }, P = []; br(X, Y, h * .34, h * .055, (r() - .5) * .1, 0); if (leaf) P.forEach((p, i) => { const s = h * (.07 + .06 * r()) * k; if (s > 0) ell(x, p[0], p[1], s, s * .8, i % 3 ? leaf : leaf2); }); return P; }
const softOf = (L, blur = 16, tint) => { const c = mk(1080, 1920), x = c.getContext('2d'), b = mk(1080, 1920), y = b.getContext('2d'); L.forEach(l => l.c && x.drawImage(l.c, l.x, l.y)); if (tint) { x.fillStyle = tint; x.fillRect(0, 0, 1080, 1920); } y.filter = `blur(${blur}px)`; y.drawImage(c, -30, -50, 1140, 2020); return b; };
const softL = (img, z = 1.25, dy = 0) => ({ p: .5, fn: x => x.drawImage(img, 540 - 640 * z, 960 - 1138 * z + dy, 1280 * z, 2276 * z) });
const rimL = (a, k1, a1, k2, a2, sd = 1, am = .3) => ({ amb: [...a, am], key: { side: sd, col: k1, a: a1 }, rims: [{ side: sd, col: k1, a: Math.min(1, a1 + .1), w: .013 }, { side: -sd, col: k2, a: a2, w: .012 }] });
const LIT = { morn: rimL([90, 60, 50], '255,222,170', .5, '190,205,240', .35, 1, .16), day: rimL([80, 80, 90], '255,244,214', .4, '200,220,240', .35, 1, .1), grey: rimL([44, 54, 72], '220,230,240', .35, '170,184,204', .3, 1, .3), dusk: rimL([60, 36, 60], '255,190,130', .5, '160,160,220', .4, 1, .32), night: rimL([18, 20, 54], '255,206,150', .5, '160,182,240', .5, 1, .42), cold: rimL([14, 20, 48], '170,195,250', .5, '120,140,200', .35, 1, .5) };
// a hand that grips: comes from angle a (sleeve end), fingers wrap over (X,Y)
function grip(x, X, Y, a, s = 1, slv = '#e9e2cf', sk = '#d9a878', flip = 1) { const sd = '#b5814f'; x.save(); x.translate(X, Y); x.rotate(a); x.scale(s, s * flip); x.fillStyle = slv; poly(x, [[-1700, -154], [-150, -72], [-140, 74], [-1700, 231]]); x.fillStyle = 'rgba(0,0,0,.14)'; poly(x, [[-1700, 56], [-142, 24], [-140, 74], [-1700, 231]]); x.fillStyle = 'rgba(214,170,92,.75)'; poly(x, [[-160, -73], [-148, -72], [-138, 74], [-150, 75]]);
  x.fillStyle = sk; x.beginPath(); x.moveTo(-146, -50); x.quadraticCurveTo(-90, -60, -40, -66); x.quadraticCurveTo(20, -70, 40, -46); x.lineTo(48, 54); x.quadraticCurveTo(-10, 74, -70, 60); x.quadraticCurveTo(-110, 52, -146, 50); x.closePath(); x.fill(); for (let i = 0; i < 4; i++) { const y = -52 + i * 29; x.fillStyle = sk; x.beginPath(); x.roundRect(-12 + (i === 3 ? -8 : 0), y - 15, 74 - (i % 3 ? 0 : 8), 30, 15); x.fill(); x.strokeStyle = 'rgba(110,62,30,.45)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-6, y + 15); x.lineTo(50, y + 15); x.stroke(); } x.fillStyle = sk; x.beginPath(); x.moveTo(-80, -52); x.quadraticCurveTo(-30, -104, 26, -92); x.quadraticCurveTo(46, -84, 34, -70); x.quadraticCurveTo(0, -66, -30, -40); x.closePath(); x.fill(); x.strokeStyle = 'rgba(110,62,30,.4)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-34, -46); x.quadraticCurveTo(0, -70, 34, -72); x.stroke(); x.restore(); }
// a reaching open hand, seen from the side; o = fingers open 0..1; origin at the palm, fingers toward +x
function reach(x, X, Y, a, s = 1, o = 1, slv = '#e9e2cf', sk = '#d9a878') { x.save(); x.translate(X, Y); x.rotate(a); x.scale(s, s); x.fillStyle = slv; poly(x, [[-1000, -120], [-150, -70], [-140, 70], [-1000, 150]]); x.fillStyle = 'rgba(0,0,0,.14)'; poly(x, [[-1000, 40], [-142, 20], [-140, 70], [-1000, 150]]); x.fillStyle = 'rgba(214,170,92,.75)'; poly(x, [[-160, -71], [-148, -70], [-138, 70], [-150, 71]]);
  const fing = (bx, by, l, an, w, c) => { x.save(); x.translate(bx, by); x.rotate(an); x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-14, 0); x.lineTo(l * .5, 0); x.lineTo(l * .5 + l * .5 * Math.cos(.9 * (1 - o)), l * .5 * Math.sin(.9 * (1 - o))); x.stroke(); x.restore(); };
  fing(-30, 30, 105, .75 + .2 * o, 32, '#b5814f'); x.fillStyle = sk; x.beginPath(); x.moveTo(-148, -48); x.quadraticCurveTo(-60, -56, 34, -52); x.quadraticCurveTo(56, -10, 40, 36); x.quadraticCurveTo(-40, 66, -146, 48); x.closePath(); x.fill(); fing(34, 26, 92, .26 * o + .1, 25, sk); fing(40, 8, 114, .12 * o + .06, 27, sk); fing(42, -14, 122, -.02 * o, 28, sk); fing(36, -36, 108, -.16 * o, 27, sk); x.strokeStyle = 'rgba(110,62,30,.35)'; x.lineWidth = 3; [[20, -1, 74, 2], [20, 17, 70, 22], [22, -24, 74, -26]].forEach(q => { x.beginPath(); x.moveTo(q[0] + 24, q[1]); x.lineTo(q[2], q[3]); x.stroke(); }); x.restore(); }
// a seated elder (side view, facing face) and a covered woman from behind use hero(); chair:
const dampEm = Ls => Ls.forEach(L => L.forEach(l => { if (l.em && !l.dm) { const f = l.em; l.dm = 1; l.em = (x, t) => { if (x === bl) { x.save(); x.globalAlpha = .3; f(x, t); x.restore(); } else f(x, t); }; } }));
const gTop = (cl = '4,4,16', a = .84) => (g, t) => { const col = typeof cl === 'function' ? cl(t) : cl, gr = g.createLinearGradient(0, 0, 0, 580); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(.6, `rgba(${col},${a * .82})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, W, 580); };
const gGrain = (g, t) => { g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .45; const f = Math.floor(t * 30); g.translate(-((f * 73) % 256), -((f * 151) % 256)); g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W + 256, H + 256); g.restore(); };
const gEng = (g, t) => { if (NOSUB) return; for (const [a, b, s] of ENG) { const k = E(t, a, a + .2) * (1 - E(t, b - .15, b)); if (k <= 0) continue; g.save(); g.globalAlpha = k; g.direction = 'ltr'; g.font = 'italic 500 42px Lora'; g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 14; g.fillStyle = '#f3ead6'; const w = g.measureText(s).width; if (w > 980) g.font = `italic 500 ${42 * 980 / w}px Lora`; g.fillText(s, W / 2, 342); g.restore(); } };
const card = (g, X, Y, w, h, a, title, big, sz = 82) => { if (a <= 0 || NOSUB) return; g.save(); g.globalAlpha *= a; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; box(g, X, Y, w, h, 22, 'rgba(10,12,34,.74)'); g.strokeStyle = 'rgba(232,192,112,.65)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#e9dcbb'; g.font = '700 38px Amiri'; g.fillText(title, X + w / 2, Y + 40); g.fillStyle = '#ffd98a'; g.font = `700 ${sz}px Amiri`; g.fillText(big, X + w / 2, Y + h * .66); g.restore(); };
// An-Naml 62: the oar breaks in the fog; he calls; the shore was right there
const seaY = (X, t, a = 1) => a * (13 * Math.sin(X / 130 + t * 1.5) + 6 * Math.sin(X / 47 - t * 2.1));
const sea = (x, t, y0, c1, c2, n = 9) => { for (let j = 0; j < n; j++) { const y = y0 + j * j * 7 + j * 22, k = j / (n - 1); x.fillStyle = mixH(c1, c2, k); x.beginPath(); x.moveTo(-900, 2600); for (let X = -900; X <= 2000; X += 36) x.lineTo(X, y + seaY(X + j * 170, t * (1 - .04 * j), .35 + k * .9)); x.lineTo(2000, 2600); x.fill(); x.strokeStyle = `rgba(255,255,255,${.1 + .12 * k})`; x.lineWidth = 2 + 2 * k; x.beginPath(); for (let X = -900 + 200 * hsh(j); X < 2000; X += 330) { for (let q = 0; q <= 4; q++) { const xx = X + q * 30; q ? x.lineTo(xx, y + 5 + seaY(xx + j * 170, t * (1 - .04 * j), .35 + k * .9)) : x.moveTo(xx, y + 5 + seaY(xx + j * 170, t * (1 - .04 * j), .35 + k * .9)); } } x.stroke(); } };
const fogB = (x, t, y0, y1, a, sh = 0, col = '222,228,230', n = 16) => { if (a <= 0) return; for (let i = 0; i < n; i++) { const Y = lerp(y0, y1, (i + .5) / n), dir = i % 2 ? 1 : -1, X = 540 + dir * sh * (900 + 500 * hsh(i)) + 260 * Math.sin(t * .14 + i * 2.1), w = 900 + 300 * hsh(i * 3), h = (y1 - y0) / n * 2.6, gr = x.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(.55, `rgba(${col},${a * .72})`); gr.addColorStop(1, `rgba(${col},0)`); x.save(); x.translate(X, Y); x.scale(w, h); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 1, 0, 6.3); x.fill(); x.restore(); } };
const FOGSKY = skyPl([[0, '#8fa0ac'], [.6, '#c4ced2'], [1, '#d8dedd']]);
const oarS = (x, L, cut) => { x.fillStyle = vgrad(x, -15, 15, [[0, '#c99658'], [1, '#7c5026']]); x.beginPath(); x.moveTo(-L, -13); x.lineTo(cut ? -6 : L, -13); if (cut) { [[14, -8], [-4, -3], [22, 2], [2, 6], [12, 13]].forEach(p => x.lineTo(...p)); } else x.lineTo(L, 13); x.lineTo(-L, 13); x.fill(); x.fillStyle = 'rgba(255,232,190,.4)'; x.fillRect(-L, -10, L * (cut ? 1 : 2), 4); };
const boat = (x, X, Y, s, a, front) => { x.save(); x.translate(X, Y); x.rotate(a); x.scale(s, s); if (!front) { x.fillStyle = '#3a2416'; x.beginPath(); x.moveTo(-330, -96); x.quadraticCurveTo(0, -56, 340, -110); x.quadraticCurveTo(0, -20, -330, -96); x.fill(); } else { x.fillStyle = vgrad(x, -100, 90, [[0, '#3f7f86'], [.45, '#2f646c'], [.5, '#8a5a34'], [1, '#4c2f1c']]); x.beginPath(); x.moveTo(-332, -98); x.quadraticCurveTo(0, -30, 342, -112); x.quadraticCurveTo(300, 60, 170, 84); x.lineTo(-180, 84); x.quadraticCurveTo(-300, 60, -332, -98); x.fill(); x.strokeStyle = '#e8d3a4'; x.lineWidth = 11; x.beginPath(); x.moveTo(-332, -98); x.quadraticCurveTo(0, -30, 342, -112); x.stroke(); x.strokeStyle = 'rgba(20,10,10,.3)'; x.lineWidth = 4; [16, 46].forEach(q => { x.beginPath(); x.moveTo(-310 + q, -60 + q); x.quadraticCurveTo(0, 6 + q * .8, 322 - q, -70 + q); x.stroke(); }); } x.restore(); };
const SNAP = .3;
const seaL = { fn: (x, t) => sea(x, t, 1240, '#a3b4ba', '#4d6a74') };
const HOOK22 = [FOGSKY, seaL, { fn: (x, t) => fogB(x, t, 700, 1500, .5) }, { fn: (x, t) => { const b = seg(t, SNAP, SNAP + .16), u = Math.max(0, t - SNAP), a = -.32 + .03 * Math.sin(t * 40) * (1 - b) * E(t, 0, .2), sp = 60 * E(u, 0, .5) + 16 * u; x.save(); x.translate(520 - sp, 1000 + 40 * E(u, 0, .7)); x.rotate(a + .34 * E(u, 0, .6)); if (b > 0) oarS(x, 620, true); else { x.save(); x.beginPath(); x.rect(-700, -60, 705, 120); x.clip(); x.transform(1, .05, 0, 1, 0, 0); oarS(x, 620, false); x.restore(); } grip(x, -230, 2, 1.35, 1.15, '#b9c9c6', '#c08a5c'); x.restore(); x.save(); x.translate(560 + sp, 990 + 30 * E(u, 0, .7) + 160 * u * u * 0); x.rotate(a - .42 * E(u, 0, .6)); if (b > 0) { x.scale(-1, 1); oarS(x, 620, true); x.scale(-1, 1); } else { x.save(); x.beginPath(); x.rect(-42, -60, 800, 120); x.clip(); x.transform(1, -.05, 0, 1, 0, 0); oarS(x, 620, false); x.restore(); } grip(x, 230, 2, 1.75, 1.15, '#b9c9c6', '#c08a5c', -1); x.restore(); for (let i = 0; i < 26; i++) { const v = u / (.7 + .5 * hsh(i)); if (u <= 0 || v >= 1) continue; const g = 6.28 * hsh(i * 3), r = 420 * hsh(i * 5) + 80; x.save(); x.translate(545 + Math.cos(g) * r * v, 995 + Math.sin(g) * r * v * .8 + 420 * v * v); x.rotate(g + 7 * v); box(x, -20, -4, 22 + 26 * hsh(i * 7), 7, 3, i % 2 ? '#e3bd84' : '#a8713c'); x.restore(); } } }];
const bob = t => ({ y: 1430 + 14 * Math.sin(t * 1.3), a: .035 * Math.sin(t * 1.1 + 1) });
const manB = (x, t, f, o = {}) => { const b = bob(t); x.save(); x.translate(540, b.y); x.rotate(b.a); x.translate(-540, -b.y); boat(x, 540, b.y, 1.2, 0, false); hero(x, { ...f(t, b.y), lit: o.lit || LIT.grey, shadow: { a: 0 } }); if (o.ex) o.ex(x, f(t, b.y), b.y); boat(x, 540, b.y, 1.2, 0, true); x.restore(); };
const LOST = [FOGSKY, seaL, { fn: (x, t) => { fogB(x, t, 600, 1350, .75); manB(x, t, (t, y) => ({ x: 500, y: y + 20, h: 620, face: Math.sin(t * 1.2) > 0 ? 1 : 1, pose: { bend: .06 + .06 * Math.sin(t * 1.4), nod: .1 + .1 * Math.sin(t * 1.7), na: [.9 + .15 * Math.sin(t * 2), .5], fa: [.5, .4] } }), { ex: (x, f) => { const h = handS(f); x.save(); x.translate(h[0], h[1]); x.rotate(.9); x.scale(.42, .42); x.translate(300, 0); oarS(x, 380, true); x.restore(); } }); fogB(x, t, 1300, 1900, .42); } }];
const CALL = [FOGSKY, seaL, { fn: (x, t) => { fogB(x, t, 500, 1350, .8); manB(x, t, (t, y) => { const k = E(t, 4.9, 6); return { x: 470, y: y + 6, h: 720, face: 1, pose: { kneel: 1, bend: .05 - .06 * k, nod: lerp(.4, -.12, k), na: [lerp(.7, 1.0, k), lerp(.8, 1.35, k)], fa: [lerp(.6, .92, k), lerp(.8, 1.45, k)] } }; }); fogB(x, t, 1380, 1900, .5); } }];
// ---- the shore, there all along
const VK = plate(2300, 1500, -610, 500, .9, x => { x.fillStyle = '#7f9a8a'; x.beginPath(); x.moveTo(-610, 1260); x.lineTo(-610, 900); x.quadraticCurveTo(0, 660, 420, 840); x.quadraticCurveTo(900, 640, 1690, 900); x.lineTo(1690, 1260); x.fill(); x.fillStyle = '#93ad74'; x.beginPath(); x.moveTo(-610, 1280); x.lineTo(-610, 1050); x.quadraticCurveTo(300, 900, 760, 1010); x.quadraticCurveTo(1200, 960, 1690, 1060); x.lineTo(1690, 1280); x.fill(); for (let i = 0; i < 14; i++) { const X = -420 + i * 135, h = 110 + 90 * hsh(i * 3), y = 1190 - 40 * hsh(i * 7); box(x, X, y - h, 120, h + 60, 4, ['#f2e4c8', '#e8cfa4', '#dfe6e0', '#f0d6b8'][i % 4]); x.fillStyle = ['#b8583c', '#3f7f86', '#a8683c'][i % 3]; poly(x, [[X - 10, y - h], [X + 60, y - h - 50], [X + 130, y - h]]); box(x, X + 24, y - h + 34, 24, 34, 3, '#40606c'); box(x, X + 72, y - h + 34, 24, 34, 3, '#40606c'); } x.fillStyle = '#f2e4c8'; x.fillRect(884, 760, 46, 460); x.fillRect(872, 850, 70, 14); x.fillStyle = '#3f8f94'; dome(x, 907, 762, 30); tree(x, 260, 1200, 300, 5, '#5a4030', '#5f8a50', '#86ac5c', 1.2); tree(x, 1180, 1210, 340, 9, '#5a4030', '#5f8a50', '#86ac5c', 1.2); x.fillStyle = '#e8d6a8'; x.beginPath(); x.moveTo(-610, 1290); x.lineTo(-610, 1230); x.quadraticCurveTo(500, 1190, 1690, 1236); x.lineTo(1690, 1290); x.fill(); });
const pier = x => { for (let i = 0; i < 6; i++) box(x, 700 + i * 130, 1330, 24, 260, 5, '#54382a'); box(x, 680, 1296, 1100, 42, 6, '#8f6844'); for (let i = 0; i < 22; i++) line(x, [[690 + i * 46, 1298], [690 + i * 46, 1336]], 'rgba(40,20,14,.4)', 4); x.fillStyle = 'rgba(255,240,206,.4)'; x.fillRect(680, 1296, 1100, 5); };
const DAYSKY = skyPl([[0, '#4f93bc'], [.6, '#a9d0d8'], [1, '#ecebcf']], { clouds: [{ n: 9, seed: 5, y: 420, h: 330, col: '255,255,250', a: .16 }] });
const FOGL = { fn: (x, t) => { const n = 7, c = '226,231,233'; for (let i = 0; i < n; i++) { const u = E(t, 8.1 + i * .42, 9.5 + i * .42); if (u >= 1) continue; const y0 = 380 + i * 175; x.save(); x.globalAlpha = 1 - .6 * u; fogB(x, t + i * 3, y0 - 40, y0 + 240, .95, u * 1.5, c, 4); x.restore(); } } };
const LIFT = [DAYSKY, VK, { fn: (x, t) => sea(x, t, 1262, '#7fb8bc', '#2f6f7c') }, { fn: (x, t) => { pier(x); } }, FOGL, { fn: (x, t) => { const k = E(t, 9.4, 12.2); x.save(); x.translate(lerp(-250, -120, E(t, 11.6, 15)), 40); manB(x, t, (t, y) => ({ x: 470, y: y + lerp(6, 20, k), h: 560, face: 1, pose: { kneel: 1 - k, bend: 0, nod: lerp(-.1, -.02, k), na: [lerp(1.0, 1.45, k), lerp(1.35, .15, k)], fa: [lerp(.9, .3, k), lerp(1.4, .3, k)] } }), { lit: LIT.day }); x.restore(); fogB(x, t, 1330, 1720, .55 * (1 - E(t, 9, 11.4))); const p = 1; birds(x, t, 6, 8, .4 * E(t, 10, 11)); } }];
// ---- successors: the mended oar goes from hand to hand
const SH22 = softOf([DAYSKY, VK], 16);
const PASS = [softL(SH22, 1.3, 60), { fn: (x, t) => sea(x, t, 1330, '#8cc0c0', '#2f6f7c', 7) }, { em: (x, t) => motes(x, t, 40, 5, -100, 400, 1280, 1200, '255,250,220', .5) }, { fn: (x, t) => { const G = [[15.0, 16.9, '#d8cdb6', '#a8774e', 1.25], [16.9, 18.7, '#3f7f86', '#c08a5c', 1.2], [18.7, 23, '#d9803c', '#dba87c', .86]]; const st = i => E(t, G[i][0] + (i ? -.55 : -.4), G[i][0] + (i ? .1 : 0)), en = i => i < 2 ? E(t, G[i + 1][0] + .05, G[i + 1][0] + .7) : 0; const dx = 26 * Math.sin(t * 1.4); x.save(); x.translate(540 + dx * .3, 1010 + 10 * Math.sin(t * 1.9)); x.rotate(-.14 + .03 * Math.sin(t * 1.3)); oarS(x, 760, false); x.fillStyle = '#7c5026'; x.beginPath(); x.ellipse(800, 0, 170, 54, 0, 0, 6.3); x.fill(); for (let i = 0; i < 7; i++) line(x, [[-36 + i * 12, -16], [-30 + i * 12, 16]], '#e9dcbb', 7); G.forEach((q, i) => { const a = st(i), b = en(i), o = Math.max(1 - a, b); if (a <= 0 || b >= 1) return; const X = [-250, 210, -210][i], dn = i === 1 ? -1 : 1; grip(x, X + (i === 1 ? 1 : -1) * 90 * o * 0, 2 + 1450 * o, i === 1 ? -1.9 : -1.25, q[4], q[2], q[3], dn); }); x.restore(); } }];
// ---- what he had leaned on, sinking
const UND = { fn: (x, t) => { x.fillStyle = vgrad(x, 200, 1900, [[0, '#6fb0b0'], [.4, '#2f7280'], [1, '#0a2636']]); x.fillRect(-700, -300, 2500, 2600); for (let i = 0; i < 26; i++) { const Y = 1900 - ((t * (90 + 80 * hsh(i)) + 1900 * hsh(i * 3)) % 1900), X = 60 + 960 * hsh(i * 7) + 16 * Math.sin(t * 3 + i); x.strokeStyle = 'rgba(220,250,250,.4)'; x.lineWidth = 3; x.beginPath(); x.arc(X, Y, 5 + 12 * hsh(i * 5), 0, 6.3); x.stroke(); } x.strokeStyle = 'rgba(230,255,250,.5)'; x.lineWidth = 7; for (let j = 0; j < 3; j++) { x.beginPath(); for (let X = -600; X < 1700; X += 30) x.lineTo(X, 430 + j * 30 + 16 * Math.sin(X / 90 + t * 2 + j)); x.stroke(); } } };
const things = [(x, t) => { ell(x, 0, 0, 120, 120, '#c9a04c'); ell(x, 0, 0, 98, 98, '#f3ead2'); for (let i = 0; i < 12; i++) line(x, [[Math.cos(i * .5236) * 80, Math.sin(i * .5236) * 80], [Math.cos(i * .5236) * 92, Math.sin(i * .5236) * 92]], '#4a3a2a', 5); x.save(); x.rotate(t * 7 + 3 * Math.sin(t * 2)); poly((x.fillStyle = '#c0402e', x), [[-13, 0], [0, -76], [13, 0]]); poly((x.fillStyle = '#33506a', x), [[-13, 0], [0, 76], [13, 0]]); x.restore(); },
 (x, t) => { box(x, -76, -140, 152, 280, 24, '#14181f'); box(x, -66, -122, 132, 236, 10, '#24414e'); for (let i = 0; i < 4; i++) box(x, -44 + i * 24, 14 - 18 * i, 16, 26 + 18 * i, 3, 'rgba(220,235,240,.25)'); line(x, [[-46, -50], [48, 50]], '#e2604a', 11); },
 (x, t) => { box(x, -34, -150, 68, 34, 6, '#8a6a34'); x.fillStyle = '#c2954a'; poly(x, [[-60, 110], [60, 110], [44, 60], [-44, 60]]); box(x, -52, -120, 104, 182, 34, 'rgba(210,236,236,.45)'); line(x, [[0, 50], [0, 14]], '#2a2018', 9); x.strokeStyle = '#8a6a34'; x.lineWidth = 8; x.beginPath(); x.arc(0, -160, 46, 3.3, 6.1); x.stroke(); },
 (x, t) => { x.strokeStyle = '#c9a878'; x.lineWidth = 24; x.lineCap = 'round'; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(0, i * 22 - 20, 110 - i * 6, 44, 0, 0, 6.3); x.stroke(); } x.lineWidth = 16; x.beginPath(); x.moveTo(96, 20); x.quadraticCurveTo(150, 90, 120 + 10 * Math.sin(t * 3), 170); x.stroke(); for (let i = 0; i < 4; i++) line(x, [[120, 170], [104 + i * 12, 206]], '#c9a878', 4); }];
const SINK = [UND, { fn: (x, t) => { things.forEach((f, i) => { const T = 21.7 + i * .75, u = t - T; if (u < 0) return; const Y = 420 + 210 * u + 40 * Math.sin(u), X = [330, 720, 440, 800][i] + 30 * Math.sin(u * 1.6 + i); x.save(); x.globalAlpha = E(u, 0, .25); x.translate(X, Y); x.rotate(.5 * Math.sin(u * .9 + i)); x.scale(1.15, 1.15); f(x, t); x.restore(); for (let q = 0; q < 6; q++) { const v = (u * .9 + q * .17) % 1; x.strokeStyle = `rgba(230,250,250,${.6 * (1 - v)})`; x.lineWidth = 3; x.beginPath(); x.arc(X + 60 * (hsh(q + i) - .5), Y - 150 - 170 * v, 8 + 8 * hsh(q), 0, 6.3); x.stroke(); } }); } }];
// ---- every desperate one: three places
const PAN = [(x, t) => { x.fillStyle = vgrad(x, 0, 480, [[0, '#d8a45c'], [1, '#f2d9a0']]); x.fillRect(0, 0, 1080, 480); x.fillStyle = '#c98f50'; x.beginPath(); x.moveTo(0, 500); x.lineTo(0, 330); x.quadraticCurveTo(340, 250, 620, 340); x.quadraticCurveTo(900, 400, 1080, 310); x.lineTo(1080, 500); x.fill(); box(x, 560, 280, 330, 92, 22, '#4f7f86'); x.fillStyle = '#3c666e'; x.beginPath(); x.moveTo(630, 284); x.lineTo(670, 216); x.lineTo(800, 216); x.lineTo(840, 284); x.fill(); x.fillStyle = '#4f7f86'; x.save(); x.translate(880, 286); x.rotate(-.8); x.fillRect(0, -8, 110, 14); x.restore(); [630, 820].forEach(X => { ell(x, X, 374, 38, 38, '#231c1c'); ell(x, X, 374, 16, 16, '#9aa4a4'); }); for (let i = 0; i < 6; i++) { const u = (t * .5 + i / 6) % 1; ell(x, 900 + 40 * Math.sin(u * 5 + i), 250 - 190 * u, 18 + 50 * u, 16 + 40 * u, `rgba(240,240,236,${.4 * (1 - u)})`); } hero(x, { x: 300, y: 440, h: 330, face: 1, pose: { nod: -.12, na: [1.0, 1.4], fa: [.9, 1.5] }, lit: LIT.day, shadow: { a: .3, sk: .8, sy: .2, blur: 5 } }); },
 (x, t) => { x.fillStyle = vgrad(x, 0, 480, [[0, '#6f8f98'], [1, '#a9c0c0']]); x.fillRect(0, 0, 1080, 480); x.fillStyle = '#7a949a'; x.fillRect(0, 390, 1080, 100); box(x, 90, 70, 210, 210, 8, '#dce9ea'); x.fillStyle = '#8fb8cc'; x.fillRect(104, 84, 182, 182); x.fillStyle = '#dce9ea'; x.fillRect(190, 84, 10, 182); box(x, 540, 300, 430, 44, 10, '#eef3f2'); box(x, 540, 340, 24, 100, 4, '#5f7a82'); box(x, 940, 260, 24, 180, 4, '#5f7a82'); box(x, 850, 262, 96, 44, 18, '#ffffff'); x.fillStyle = '#e0a05c'; x.beginPath(); x.moveTo(560, 304); x.quadraticCurveTo(690, 232, 850, 290); x.lineTo(850, 306); x.lineTo(560, 306); x.fill(); line(x, [[820, 60], [820, 200]], '#5f7a82', 7); box(x, 800, 60, 40, 66, 10, 'rgba(230,245,250,.8)'); hero(x, { x: 420, y: 470, h: 370, view: 'back', pose: { pal: PAL_MOM, la: [.5, 1.8], ra: [.5, 1.8] }, lit: LIT.grey, shadow: { a: .2, sk: .6, sy: .2, blur: 5 } }); },
 (x, t) => { x.fillStyle = vgrad(x, 0, 480, [[0, '#111a3c'], [1, '#33406e']]); x.fillRect(0, 0, 1080, 480); starsOn(x, 40, 5, 0, 0, 1080, 260); x.fillStyle = '#1c2448'; x.beginPath(); x.moveTo(0, 480); x.lineTo(0, 300); x.lineTo(180, 150); x.lineTo(330, 280); x.lineTo(520, 110); x.lineTo(760, 300); x.lineTo(900, 200); x.lineTo(1080, 330); x.lineTo(1080, 480); x.fill(); x.fillStyle = '#0e1430'; x.beginPath(); x.moveTo(0, 480); x.lineTo(0, 400); x.quadraticCurveTo(500, 340, 1080, 420); x.lineTo(1080, 480); x.fill(); hero(x, { x: 640, y: 452, h: 400, face: -1, pose: { kneel: 1, nod: -.05, na: [.85, 1.5], fa: [.75, 1.6] }, lit: LIT.night, shadow: { a: 0 } }); box(x, 420, 366, 40, 54, 8, '#ffcf86'); box(x, 414, 356, 52, 12, 4, '#6b4a1e'); }];
const TRIO = [{ p: 0, fn: (x, t) => { x.fillStyle = '#0d1424'; x.fillRect(-200, -200, 1500, 2400); PAN.forEach((f, i) => { const k = E(t, 25.55 + i * .45, 26.15 + i * .45), y = 440 + i * 456; if (k <= 0) return; x.save(); x.translate((i % 2 ? 1 : -1) * 1100 * (1 - k), y); x.beginPath(); x.rect(0, 0, 1080, 444); x.clip(); const z = 1.02 + .012 * (t - 25.5); x.translate(540, 240); x.scale(z, z); x.translate(-540, -250); f(x, t); x.restore(); }); } }, { p: 0, em: (x, t) => glow(x, 440 - 1100 * (1 - E(t, 26.45, 27.05)), 440 + 912 + 390, 190, '255,180,96', .4) }];
// ---- from above: one small boat
const TOP = [{ fn: (x, t) => { x.fillStyle = '#2f7f8a'; x.fillRect(-2200, -2200, 5500, 6300); const r = 34; x.lineCap = 'round'; for (let j = 0; j < 40; j++) for (let i = 0; i < 26; i++) { const X = -1500 + i * 160 + 60 * hsh(i * 3 + j * 7) + 30 * Math.sin(t * .8 + j), Y = -1000 + j * 100 + 40 * hsh(i * 7 + j), w = 40 + 60 * hsh(i + j * 3); x.strokeStyle = (i + j) % 3 ? 'rgba(20,80,96,.5)' : 'rgba(190,232,226,.4)'; x.lineWidth = 7; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + w * .5, Y - 22 - 8 * Math.sin(t * 1.6 + i), X + w, Y); x.stroke(); } } }, { fn: (x, t) => { x.save(); x.translate(540 + 20 * Math.sin(t * .7), 1000); x.rotate(.5 + .07 * Math.sin(t * .9)); for (let i = 1; i < 4; i++) { const u = (t * .3 + i / 3) % 1; x.strokeStyle = `rgba(230,250,246,${.45 * (1 - u)})`; x.lineWidth = 6; x.beginPath(); x.ellipse(0, 0, 210 + 230 * u, 100 + 180 * u, 0, 0, 6.3); x.stroke(); } x.fillStyle = 'rgba(8,40,56,.4)'; x.beginPath(); x.ellipse(20, 34, 220, 88, 0, 0, 6.3); x.fill(); x.fillStyle = '#8a5a34'; x.beginPath(); x.moveTo(-210, -50); x.quadraticCurveTo(-60, -108, 230, 0); x.quadraticCurveTo(-60, 108, -210, 50); x.closePath(); x.fill(); x.fillStyle = '#4c2f1c'; x.beginPath(); x.moveTo(-190, -36); x.quadraticCurveTo(-60, -84, 190, 0); x.quadraticCurveTo(-60, 84, -190, 36); x.closePath(); x.fill(); [-110, 40].forEach(X => box(x, X, -70 + Math.abs(X) * .1, 30, 140 - Math.abs(X) * .2, 4, '#a9743f')); ell(x, -34, 0, 54, 74, '#e9e2d2'); ell(x, -26, -62, 30, 17, '#e9e2d2', .9); ell(x, -26, 62, 30, 17, '#e9e2d2', -.9); ell(x, 6, -52, 13, 11, '#c99a6c'); ell(x, 6, 52, 13, 11, '#c99a6c'); ell(x, -30, 0, 37, 37, '#f8f4ea'); x.strokeStyle = '#17120e'; x.lineWidth = 6; x.beginPath(); x.arc(-30, 0, 24, 0, 6.3); x.stroke(); x.restore(); } }, { fn: (x, t) => { for (let i = 0; i < 18; i++) { const a = i * .35, R = 1050 + 160 * hsh(i) + 26 * (t - 30.6), X = 540 + Math.cos(a) * R + 40 * Math.sin(t * .3 + i), Y = 1000 + Math.sin(a) * R * 1.5, gr = x.createRadialGradient(X, Y, 0, X, Y, 620); gr.addColorStop(0, 'rgba(226,232,234,.75)'); gr.addColorStop(1, 'rgba(226,232,234,0)'); x.fillStyle = gr; x.fillRect(X - 620, Y - 620, 1240, 1240); } } }];
// ---- the hut wall: the broken oar is slowly covered
const HUT = plate(1900, 2400, -410, -240, 1, x => { for (let i = 0; i < 16; i++) { x.fillStyle = ['#7fa6a4', '#8db1ad', '#759c9b'][i % 3]; x.fillRect(-410 + i * 120, -240, 118, 1700); for (let j = 0; j < 7; j++) line(x, [[-400 + i * 120 + 100 * hsh(i * 3 + j), -240 + 1700 * hsh(i + j * 5)], [-396 + i * 120 + 100 * hsh(i * 3 + j), -100 + 1700 * hsh(i + j * 5)]], 'rgba(40,70,74,.22)', 3); } x.fillStyle = '#5f8280'; x.fillRect(-410, 1440, 1900, 24); x.fillStyle = vgrad(x, 1460, 2160, [[0, '#d8bc8a'], [1, '#8a6a44']]); x.fillRect(-410, 1464, 1900, 800); [[180, 700], [900, 620]].forEach(q => { ell(x, q[0], q[1], 9, 9, '#4a3a30'); }); });
const wallOar = (x) => { x.save(); x.translate(330, 960); x.rotate(-.5); oarS(x, 250, true); x.fillStyle = '#7c5026'; x.beginPath(); x.ellipse(-300, 0, 120, 44, 0, 0, 6.3); x.fill(); x.restore(); x.save(); x.translate(640, 820); x.rotate(-.3 + 3.14); oarS(x, 270, true); x.restore(); };
const net = (x, X, Y, w, h, a, dr = 0) => { if (a <= 0) return; x.save(); x.globalAlpha *= a; x.strokeStyle = '#e8dcb8'; x.lineWidth = 5; x.lineWidth = 4; const NP = (u, v) => [X + w * u + 16 * Math.sin(v * 5 + u * 4) + (.5 - u) * 90 * v, Y + 40 * Math.sin(u * 3.14) * (1 - v) + h * v * (.8 + .3 * Math.sin(u * 3.1))]; for (const sg of [1, -1]) for (let i = -8; i <= 16; i++) { x.beginPath(); let on = 0; for (let q = 0; q <= 20; q++) { const v = q / 20, u = i / 9 + sg * v * .8 - (sg < 0 ? 0 : .8) * 0; if (u < 0 || u > 1) { on = 0; continue; } const p = NP(u, v); on ? x.lineTo(...p) : x.moveTo(...p); on = 1; } x.stroke(); } x.lineWidth = 12; x.strokeStyle = '#b89a64'; x.beginPath(); x.moveTo(X - 10, Y); x.quadraticCurveTo(X + w / 2, Y + 50, X + w + 10, Y - 10); x.stroke(); for (let i = 0; i < 6; i++) ell(x, X + 40 + i * w / 6, Y + 18 + 14 * Math.sin(i), 20, 15, '#d9703c'); x.restore(); };
const clutter = [[38.6, x => { x.strokeStyle = '#d98a3c'; x.lineWidth = 42; x.beginPath(); x.arc(330, 860, 104, 0, 6.3); x.stroke(); x.strokeStyle = '#f4ecd8'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(330, 860, 104, i * 1.57, i * 1.57 + .5); x.stroke(); } }], [39.6, x => net(x, 420, 690, 480, 460, 1)], [40.5, x => { ell(x, 300, 1130, 150, 44, '#d9b872'); ell(x, 300, 1100, 84, 62, '#e8cc8a'); x.fillStyle = '#a8432e'; x.fillRect(218, 1116, 164, 14); }]];
const FORGET = [HUT, { em: (x, t) => motes(x, t, 40, 5, 0, 500, 1080, 1000, '255,250,220', .45) }, { fn: (x, t) => { x.save(); x.shadowColor = 'rgba(20,40,44,.4)'; x.shadowBlur = 14; x.shadowOffsetY = 12; wallOar(x); clutter.forEach(q => { const k = E(t, q[0], q[0] + .5), o = E(t, 42.7 + (q[0] - 38.6) * .3, 43.5 + (q[0] - 38.6) * .3); if (k <= 0 || o >= 1) return; x.save(); x.globalAlpha = k * (1 - o); x.translate(0, -240 * (1 - k) + 500 * o * o); q[1](x); x.restore(); }); x.restore(); const w = Math.sin(t * 6.4), p1 = seg(t, 38.0, 41.6), bk = E(t, 42.2, 43.2); if (t < 41.8) hero(x, { x: lerp(-320, 1420, p1), y: 1700, h: 760, face: 1, pose: { stride: .12, phase: p1 * 1740 / (2 * .12 * 760) * 3.14, bend: .06, na: [.25 + .3 * w, .3], fa: [.25 - .3 * w, .3] }, lit: LIT.day, shadow: { a: .3, sk: -.6, sy: .18, blur: 7 } }); else hero(x, { x: lerp(1420, 640, bk), y: 1720, h: 800, view: 'back', pose: { up: .12, la: [lerp(.14, 1.7, E(t, 42.9, 43.8)) - 1.1 * E(t, 44.6, 45.8), lerp(.16, .5, E(t, 42.9, 43.8)) + 1.1 * E(t, 44.6, 45.8)], ra: [lerp(.14, .55, E(t, 44.6, 45.8)), lerp(.16, 1.75, E(t, 44.6, 45.8))] }, lit: LIT.day, shadow: { a: .3, sk: -.6, sy: .18, blur: 7 } }); } }];
dampEm([PASS, TRIO, FORGET]);
const SHOTS = [[0, 1.75, HOOK22, t => shakeC(camG([[-1, 540, 1000, 1.45], [.3, 540, 1000, 1.36], [1.7, 540, 1040, 1.0]], .15)(t), 13 * sh2(t, SNAP - .02, SNAP + .03, SNAP + .12, SNAP + .55), t)], [1.55, 4.95, LOST, camG([[1.5, 540, 1180, 1.15], [4.9, 530, 1150, 1.32]])],
 [4.75, 8.1, CALL, camG([[4.7, 540, 1220, 1.08], [8, 500, 1180, 1.32]])], [7.9, 15.4, LIFT, camG([[7.9, 440, 1200, 1.15], [11, 560, 1090, 1.0], [15.3, 620, 1130, 1.1]], .5)], [15.2, 21.95, PASS, camG([[15.2, 420, 1040, 1.08], [17.6, 600, 1040, 1.12], [21.9, 500, 1060, 1.02]], .4)],
 [21.75, 25.75, SINK, camG([[21.7, 540, 900, 1.0], [25.7, 560, 1110, 1.05]])], [25.55, 30.85, TRIO, () => cam(540, 960, 1)], [30.65, 37.65, TOP, t => { const z = Math.exp(lerp(Math.log(1.9), Math.log(.52), ss(seg(t, 30.4, 38)))); return cam(540, 1000 - 60 / z, z); }],
 [37.45, DUR + 1, FORGET, camG([[37.4, 500, 1000, 1.12], [41.5, 540, 1130, 1.0], [44, 560, 1120, 1.0], [47.7, 540, 1060, 1.16]], .5)]];
const GRADES = [gTop('18,34,46', .84), gGrain, gEng];

// ================= generic reel frame (needs: DUR, SHOTS, CUES, HOOK, BIG, CREDIT, SRC, GRADES) =================
const QUOTE = '#ffd98a', TXT = '#fbf3e4';
function paperStrip(x, text, y, a, size) { x.font = `700 ${size}px Amiri`; while (x.measureText(text).width > 960 && size > 40) { size -= 2; x.font = `700 ${size}px Amiri`; } const tw = x.measureText(text).width + 90, x1 = W / 2 + tw / 2, w = tw * a;
  x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 26; x.shadowOffsetY = 14; x.fillStyle = '#f6e7c6'; x.beginPath(); x.rect(x1 - w, y - size, w, size * 2); x.fill(); x.shadowColor = 'transparent';
  x.clip(); x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(x1 - w, y - size, w, size * 2); x.fillStyle = '#b84a35'; x.fillRect(x1 - 12, y - size, 12, size * 2); x.fillStyle = '#2c190a'; x.fillText(text, W / 2, y + 4); x.restore(); }

// Title card (v3 default): cream paper top third on frame 1 = hook + grid cover. TITLE = {lead, punch:[l1,l2], q, part}
function titleCard(x, a, t) {
  const Hc = 760, y0 = -Hc * (1 - a) * .0, sl = (1 - a) * -Hc;  // slides up when it leaves
  x.save(); x.translate(0, sl);
  x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 40; x.shadowOffsetY = 18; x.fillStyle = '#f3e4c3';
  x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, Hc);
  for (let i = 40; i >= 0; i--) { const px = W * i / 40; x.lineTo(px, Hc + 9 * Math.sin(i * 2.3) + 6 * Math.sin(i * 5.1)); }
  x.closePath(); x.fill(); x.shadowColor = 'transparent'; x.save(); x.clip(); x.globalAlpha = .55; x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(0, 0, W, Hc + 20); x.restore();
  x.strokeStyle = 'rgba(122,31,26,.35)'; x.lineWidth = 3; x.strokeRect(40, 150, W - 80, Hc - 190);
  x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const fit = (s, size, max) => { x.font = `700 ${size}px Amiri`; while (x.measureText(s).width > max && size > 30) { size -= 3; x.font = `700 ${size}px Amiri`; } return size; };
  fit(TITLE.lead, 46, 900); x.fillStyle = '#8a5a2b'; x.fillText(TITLE.lead, W / 2, 222);
  const P = TITLE.punch; let ps = Math.min(fit(P[0], 128, 940), P[1] ? fit(P[1], 128, 940) : 999); x.font = `700 ${ps}px Amiri`; x.fillStyle = '#7a1f1a';
  if (P[1]) { x.fillText(P[0], W / 2, 350); x.fillText(P[1], W / 2, 350 + ps * 1.08); } else x.fillText(P[0], W / 2, 400);
  const qy = P[1] ? 350 + ps * 2.05 : 520; fit(TITLE.q, 52, 900); x.fillStyle = '#3a2412'; x.fillText(TITLE.q, W / 2, qy);
  if (TITLE.part) { x.font = '700 40px Amiri'; const tw = x.measureText(TITLE.part).width + 60; x.fillStyle = '#7a1f1a'; x.beginPath(); x.roundRect(W / 2 - tw / 2, qy + 52, tw, 64, 32); x.fill(); x.fillStyle = '#f3e4c3'; x.fillText(TITLE.part, W / 2, qy + 86); }
  x.restore();
}
function texts(x, t) {
  x.setTransform(1, 0, 0, 1, 0, 0); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const ha = 1 - E(t, HOOK_END, HOOK_END + .45); const TC = typeof TITLE !== 'undefined'; if (ha > .001 && HOOK) { if (TC) titleCard(x, ha, t); else paperStrip(x, HOOK, 420, ha, 68); }  // hook on screen from frame 1
  const B0 = Math.min(BIG[1], .4); const qa = (TC ? 0 : 1) * E(t, B0, B0 + .25) * (1 - E(t, BIG[2] - .3, BIG[2])); if (qa > .001) { x.save(); x.globalAlpha = qa; x.translate(W / 2, 760); const s = 1 + .06 * (1 - qa); x.scale(s, s); x.font = `700 ${BIG[3] || 150}px Amiri`; let tw = x.measureText(BIG[0]).width; if (tw > 980) { const k = 980 / tw; x.scale(k, k); } x.fillStyle = '#ffe3a0'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 30; x.fillText(BIG[0], 0, 0); x.restore(); }
  if (NOSUB) return;
  for (const [t0, t1, s, q] of CUES) { if (t < t0 || t > t1 || !s.trim()) continue; if (qa > .5) continue; const a = seg(t, t0, t0 + .1) * (1 - seg(t, t1 - .08, t1));
    x.font = '700 64px Amiri'; const tw = x.measureText(s).width, sc = Math.min(1, 940 / tw);
    x.save(); x.translate(W / 2, typeof CAP_Y !== 'undefined' ? CAP_Y : 1505); x.scale(sc, sc); x.globalAlpha = a * .5; x.fillStyle = '#080503'; x.filter = 'blur(22px)'; x.beginPath(); x.roundRect(-tw / 2 - 40, -54, tw + 80, 112, 30); x.fill(); x.filter = 'none';
    x.globalAlpha = a; x.shadowColor = 'rgba(0,0,0,.9)'; x.shadowBlur = 12; x.shadowOffsetY = 3;
    const KW = CUES.find(c => c[0] === t0 && c[2] === s)[4];
    if (KW) { // karaoke: words [[w,s,e]...] right-to-left; current word gold, unspoken words dimmed
      const sp = x.measureText(' ').width; let px = tw / 2; x.textAlign = 'right';
      for (const [w, ws, we] of KW) { const ww = x.measureText(w).width; const cur = t >= ws - .03 && t < we + .12, done = t >= we + .12;
        x.globalAlpha = a * (cur || done ? 1 : .42); x.fillStyle = cur ? '#f2c25c' : (q ? QUOTE : TXT); x.fillText(w, px, 0); px -= ww + sp; }
      x.textAlign = 'center';
    } else { x.fillStyle = q ? QUOTE : TXT; x.fillText(s, 0, 0); }
    x.restore(); }
  const c0 = CUES[CUES.length - 1][1] + .05, ca = E(t, c0, c0 + .35); if (ca > .001) { x.globalAlpha = ca; x.font = '700 52px Amiri'; x.fillStyle = '#f3dfb4'; x.shadowColor = 'rgba(0,0,0,.95)'; x.shadowBlur = 12; x.fillText(CREDIT, W / 2, 1490); x.font = '700 38px Amiri'; x.fillText(SRC, W / 2, 1560); x.shadowColor = 'transparent'; x.globalAlpha = 1; }
}
window.TEXTS = t => { const o = []; for (const [t0, t1, s] of CUES) if (t >= t0 && t <= t1) o.push({ id: 'sub', text: s, x0: 100, y0: 1450, x1: 980, y1: 1560, pass: true }); return o; };
const bufA = mk(W, H), bufB = mk(W, H);
function shot(buf, s, t) { const x = buf.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, W, H); layers(x, s[2], s[3](t), t, { light: s[4] ? s[4](t) : 1 }); }
function render(t) {
  bl.setTransform(1, 0, 0, 1, 0, 0); bl.clearRect(0, 0, W / 4, H / 4);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const on = SHOTS.filter(s => t >= s[0] && t < s[1]);
  on.forEach((s, i) => { const buf = i ? bufB : bufA; shot(buf, s, t); g.globalAlpha = i ? ss(seg(t, s[0], on[0][1])) : 1; const z = 1 + .12 * (1 - ss(seg(t, 0, 1.4))); g.drawImage(buf, W / 2 * (1 - z), H / 2 * (1 - z), W * z, H * z); g.globalAlpha = 1; });
  g.globalCompositeOperation = 'lighter'; g.filter = 'blur(26px)'; g.globalAlpha = .9; g.drawImage(bloom, 0, 0, W, H); g.filter = 'blur(60px)'; g.globalAlpha = .5; g.drawImage(bloom, 0, 0, W, H); g.filter = 'none'; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  (typeof GRADES !== 'undefined' ? GRADES : []).forEach(fn => fn(g, t));
  const vg = g.createRadialGradient(W / 2, H * .5, H * .32, W / 2, H * .5, H * .72); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  const fin = 0, fout = (typeof NOFADE !== "undefined" && NOFADE) ? 0 : seg(t, DUR - .4, DUR) * .85; if (fin > 0 || fout > 0) { g.fillStyle = `rgba(0,0,0,${Math.max(fin, fout)})`; g.fillRect(0, 0, W, H); }
  texts(g, t);
}
window.DUR = DUR; window.render = render;
document.fonts.load('700 64px Amiri').then(() => { render(0); window.READY = true; });
