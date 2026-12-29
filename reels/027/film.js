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
const DUR = 37.2, NOFADE = true;
const HOOK = '', HOOK_END = 0, BIG = ['', -9, -9];
const CAP_Y = 250, CREDIT = '', SRC = '';
const CUES = [[0.04, 1.66, "لَا يَعْلَمُونَ", 1, [["لَا", 0.1, 0.5], ["يَعْلَمُونَ", 0.5, 1.7]]], [1.68, 5.84, "إِنَّكَ مَيِّتٌ وَإِنَّهُم مَّيِّتُونَ", 1, [["إِنَّكَ", 1.74, 2.35], ["مَيِّتٌ", 2.35, 3.1], ["وَإِنَّهُم", 3.1, 4.63], ["مَّيِّتُونَ", 4.63, 5.9]]], [5.86, 9.52, "ثُمَّ إِنَّكُمْ يَوْمَ الْقِيَٰمَةِ", 1, [["ثُمَّ", 5.92, 6.64], ["إِنَّكُمْ", 6.64, 7.9], ["يَوْمَ", 7.9, 8.53], ["الْقِيَٰمَةِ", 8.53, 9.6]]], [9.54, 12.88, "عِندَ رَبِّكُمْ تَخْتَصِمُونَ", 1, [["عِندَ", 9.6, 9.88], ["رَبِّكُمْ", 9.88, 11.58], ["تَخْتَصِمُونَ", 11.58, 12.94]]], [12.9, 16.68, "فَمَنْ أَظْلَمُ مِمَّن كَذَبَ عَلَى اللَّهِ", 1, [["فَمَنْ", 12.96, 13.75], ["أَظْلَمُ", 13.75, 14.36], ["مِمَّن", 14.36, 15.1], ["كَذَبَ", 15.1, 16.0], ["عَلَى", 16.0, 16.23], ["اللَّهِ", 16.23, 16.74]]], [16.7, 21.14, "وَكَذَّبَ بِالصِّدْقِ إِذْ جَاءَهُ", 1, [["وَكَذَّبَ", 16.76, 17.93], ["بِالصِّدْقِ", 17.93, 18.77], ["إِذْ", 18.77, 19.1], ["جَاءَهُ", 19.1, 21.2]]], [21.16, 25.46, "أَلَيْسَ فِي جَهَنَّمَ مَثْوًى لِّلْكَٰفِرِينَ", 1, [["أَلَيْسَ", 21.22, 22.08], ["فِي", 22.08, 22.2], ["جَهَنَّمَ", 22.2, 23.38], ["مَثْوًى", 23.38, 23.95], ["لِّلْكَٰفِرِينَ", 23.95, 25.5]]], [25.48, 29.12, "وَالَّذِي جَاءَ بِالصِّدْقِ", 1, [["وَالَّذِي", 25.54, 26.68], ["جَاءَ", 26.68, 27.78], ["بِالصِّدْقِ", 27.78, 29.18]]], [29.14, 30.97, "وَصَدَّقَ بِهِ", 1, [["وَصَدَّقَ", 29.2, 29.98], ["بِهِ", 29.98, 31.0]]], [30.99, 33.22, "أُوْلَٰئِكَ", 1, [["أُوْلَٰئِكَ", 31.05, 33.1]]], [33.24, 37.0, "أُوْلَٰئِكَ هُمُ الْمُتَّقُونَ", 1, [["أُوْلَٰئِكَ", 33.3, 34.96], ["هُمُ", 34.96, 35.36], ["الْمُتَّقُونَ", 35.36, 36.55]]]];
const ENG = [[0.04, 1.66, "they do not know."], [1.68, 5.84, "You will die, and they will die,"], [5.86, 9.52, "then, on the Day of Resurrection,"], [9.54, 12.88, "you will dispute before your Lord."], [12.9, 16.68, "Who is more unjust than one who lies about Allah"], [16.7, 21.14, "and denies the truth when it comes to him?"], [21.16, 25.46, "Is there not a place in Hell for the deniers?"], [25.48, 29.12, "And the one who brought the truth"], [29.14, 30.97, "and the one who believed it,"], [30.99, 33.22, "they are the ones,"], [33.24, 37.0, "they are the ones who are mindful of Him."]];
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
// Az-Zumar 30-33: two shopkeepers quarrel over a line while the seasons pass
const YEL = '#d8a23c', TEA = '#2f7f86';
const cloth = (x, P, c1, c2, t) => { // striped awning cloth: P(u,v) -> point
  for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? c1 : c2; x.beginPath(); for (let j = 0; j <= 8; j++) x.lineTo(...P(i / 12, j / 8)); for (let j = 8; j >= 0; j--) x.lineTo(...P((i + 1) / 12, j / 8)); x.closePath(); x.fill(); } };
const LANE0 = plate(2200, 2400, -560, -240, 1, x => { x.fillStyle = vgrad(x, -240, 1300, [[0, '#6f95a8'], [.6, '#c9d2bc'], [1, '#ecd6a4']]); x.fillRect(-560, -240, 2200, 1700); x.fillStyle = '#a9b08a'; x.beginPath(); x.moveTo(-560, 1400); x.lineTo(-560, 1010); x.quadraticCurveTo(500, 860, 1640, 1000); x.lineTo(1640, 1400); x.fill(); });
// ---- the two shops
const SEA = t => t < 9.6 ? tr(t, [[1.5, .2], [2.6, .9], [3.8, 1.8], [5.2, 2.7], [6.4, 3.05], [9.6, 3.2]]) : t < 25 ? .1 : 0;
const GY27 = 1420;
const shop = (x, X, w, col, sh, sign, goods) => { x.fillStyle = vgrad(x, 640, GY27, [[0, mixH(col, '#ffffff', .12)], [1, mixH(col, '#2a1a20', .28)]]); x.fillRect(X, 640, w, GY27 - 640); x.fillStyle = 'rgba(255,240,206,.28)'; x.fillRect(X, 640, w, 6); box(x, X - 10, 620, w + 20, 28, 5, mixH(col, '#1c1414', .5)); box(x, X + w * .14, 700, w * .72, 84, 8, '#f2e4c4'); x.fillStyle = mixH(col, '#1c1414', .35); if (sign) { for (let i = 0; i < 3; i++) { ell(x, X + w * (.32 + .18 * i), 748, 25, 17, ['#c98a42', '#b97a36', '#d99c52'][i]); } } else for (let i = 0; i < 3; i++) { ell(x, X + w * (.32 + .18 * i), 746, 18, 24, ['#a8432e', '#d8a23c', '#5f8a50'][i]); }
  const L = X + w * .1, W0 = w * .8, T = 830; x.fillStyle = '#2b1e26'; x.fillRect(L, T, W0, GY27 - T); x.fillStyle = 'rgba(255,196,120,.16)'; x.fillRect(L, T, W0, GY27 - T); for (let r = 0; r < 2; r++) { box(x, L + 10, 960 + r * 130, W0 - 20, 14, 3, '#6b4630'); for (let i = 0; i < 6; i++) { const gx = L + 40 + i * (W0 - 80) / 5; if (sign) { ell(x, gx, 944 + r * 130, 26, 17, i % 2 ? '#c98a42' : '#d99c52'); } else ell(x, gx, 940 + r * 130, 19, 21, ['#a8432e', '#d8a23c', '#5f8a50'][(i + r) % 3]); } } box(x, L - 8, 1236, W0 + 16, GY27 - 1236, 6, mixH(col, '#1c1414', .3)); box(x, L - 18, 1222, W0 + 36, 24, 6, '#8a5c3c'); if (goods) goods(L, W0);
  if (sh > 0) { const H0 = (GY27 - T) * sh; x.fillStyle = '#7f8a92'; x.fillRect(L, T, W0, H0); for (let y = T; y < T + H0; y += 26) { x.fillStyle = 'rgba(20,26,36,.3)'; x.fillRect(L, y, W0, 7); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(L, y + 9, W0, 4); } box(x, L - 4, T + H0 - 14, W0 + 8, 18, 4, '#56616a'); if (sh > .98) box(x, L + W0 / 2 - 14, GY27 - 40, 28, 30, 5, '#c9a04c'); } };
const awn = (x, X, w, c, t) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f3e6c8' : c; const a = X + i * w / 8, b = a + w / 8; x.beginPath(); x.moveTo(X + w * .06 + i * w * .88 / 8, 800); x.lineTo(X + w * .06 + (i + 1) * w * .88 / 8, 800); x.lineTo(b, 890 + 5 * Math.sin(t * 2 + i)); x.quadraticCurveTo((a + b) / 2, 922 + 5 * Math.sin(t * 2 + i), a, 890 + 5 * Math.sin(t * 2 + i)); x.fill(); } };
const ground27 = (x, t, sn) => { x.fillStyle = vgrad(x, GY27, 2200, [[0, mixH('#d0ac7c', '#e8eef4', sn)], [1, mixH('#7a5a40', '#9fb0c4', sn)]]); x.fillRect(-900, GY27, 3000, 1000); for (let j = 0; j < 8; j++) for (let i = -8; i < 9; i++) { const w = 110 + 30 * j; x.fillStyle = `rgba(90,56,34,${(.05 + .07 * hsh(i * 3 + j * 7)) * (1 - .8 * sn)})`; x.beginPath(); x.roundRect(540 + (i + (j % 2) * .5) * w, GY27 + 8 + j * j * 7 + j * 12, w - 9, 16 + 9 * j, 7); x.fill(); } };
const G27 = plate(2200, 900, -560, 1400, 1, x => ground27(x, 0, 0)), softA = softOf([LANE0, G27], 10);
const RIP = .32;
const HOOK27 = [softL(softA, 1.3, 0), { em: (x, t) => motes(x, t, 40, 5, -100, 300, 1280, 1300, '255,240,200', .5) }, { fn: (x, t) => { const r = E(t, RIP, RIP + .5), g = 130 * E(t, RIP, RIP + .35) + 40 * E(t, RIP + .35, 1.9), st = 14 * Math.sin(t * 46) * (1 - r); const side = s => { const P = (u, v) => { const e = s > 0 ? u : 1 - u, jag = (s > 0 ? 1 - e : 1 - e) ** 8 * 26 * (hsh(Math.round(v * 8) * 7) - .5) * r; const X = s > 0 ? 540 + g + jag + e * 330 : 540 - g + jag - e * 330, sag = (1 - e) * (70 * r + 24 * Math.sin(t * 9 + v * 6) * r); return [X + st * (1 - e), 780 + v * 460 * (1 - .62 * e ** 1.5) + 142 * e ** 1.5 + sag + 9 * Math.sin(u * 14 + t * 6)]; }; cloth(x, (u, v) => P(s > 0 ? u : u, v), '#f3e6c8', '#c2503a', t); grip(x, 540 + s * (g + 350), 1010, s > 0 ? 3.05 : .09, 1.45, s > 0 ? TEA : YEL, '#c99a6c', s > 0 ? -1 : 1); }; side(-1); side(1); for (let i = 0; i < 22; i++) { const u = seg(t, RIP, RIP + .7 + .6 * hsh(i)); if (u <= 0 || u >= 1) continue; const a = 6.28 * hsh(i * 3), v = 60 + 240 * hsh(i * 5); line(x, [[540 + Math.cos(a) * v * u, 1000 + Math.sin(a) * v * u + 260 * u * u], [540 + Math.cos(a) * v * u + 18, 1000 + Math.sin(a) * v * u + 260 * u * u + 10]], i % 2 ? '#f3e6c8' : '#c2503a', 4); } } }];
const treeMid = (x, t, s) => { const L = ['#6f9a4c', '#c98a34', '#a8612e', '#d6dfe8'], i = clamp(Math.floor(s), 0, 3), k = E(s - i, .2, .9), j = Math.min(3, i + 1); const size = s < 2 ? 1.25 * (1 - .3 * E(s, 1.2, 2)) : 1.25 * .7 * (1 - E(s, 2, 2.7)); tree(x, 540, 1440, 760, 31, '#5a4334', size > .05 ? mixH(L[i], L[j], k) : null, mixH(L[i], '#ffffff', .18), size); if (s > 2.6) { x.save(); x.globalAlpha = E(s, 2.6, 3); tree(x, 540, 1433, 760, 31, 'rgba(240,246,252,.55)', null, null, 1); x.restore(); } };
const fall = (x, t, a) => { for (let i = 0; i < 40; i++) { const u = (t * .32 + hsh(i)) % 1; x.save(); x.globalAlpha = a * sh2(u, 0, .08, .9, 1); x.translate(200 + 700 * hsh(i * 3) + 90 * Math.sin(u * 8 + i), lerp(760, 1560 + 200 * hsh(i * 7), u)); x.rotate(u * 9 + i); ell(x, 0, 0, 15, 7, i % 2 ? '#c98a34' : '#a8612e'); x.restore(); } };
const snow = (x, t, a) => { if (a > 0) for (let q = 0; q < 110; q++) ell(x, -150 + ((hsh(q) * 1400 + t * 70) % 1400), (hsh(q * 3) * 1900 + t * 230 * (.6 + hsh(q * 7))) % 1900, 4 + 5 * hsh(q * 5), 4 + 5 * hsh(q * 5), `rgba(255,255,255,${.85 * a})`); };
const palL = k => ({ robe: '#ead9b4', far: '#c6b288', head: k > .5 ? '#f4f0e6' : '#f8f4ea', beard: k > .4 ? '#d8d3ca' : undefined }), palR = k => ({ robe: '#a9c8c6', far: '#84a5a4', head: '#f8f4ea', beard: k > .4 ? '#d8d3ca' : undefined });
const quar = (x, t, X, f, p, ph, age, lit, al = 1) => { const g = .5 + .5 * Math.sin(t * 5.4 + ph), pp = { ...p }; if (pp.beard === undefined) delete pp.beard; hero(x, { x: X, y: 1560, h: 610, face: f, pose: { pal: pp, bend: .05 + .22 * age + .05 * g, nod: .06 * g + .08 * age, na: [lerp(.7, 1.45, g), lerp(.7, .12, g)], fa: [.2, .4] }, lit, a: al, shadow: { ...SH, a: .4 * al } }); };
const TWO = [LANE0, { fn: (x, t) => { const s = SEA(t), sn = E(s, 2.3, 3); x.fillStyle = `rgba(150,170,196,${.55 * sn})`; x.fillRect(-900, -300, 3000, 1800); ground27(x, t, sn); const c1 = E(t, 4.75, 5.35), c2 = E(t, 5.15, 5.75); shop(x, -120, 520, '#c9973f', c1, true); shop(x, 680, 520, '#3a7f86', c2, false); if (c1 < 1) awn(x, -120, 520, '#c2503a', t); if (c2 < 1) awn(x, 680, 520, '#2f6f7c', t); if (sn > 0) { x.fillStyle = `rgba(244,248,252,${sn})`; [[-130, 540], [670, 540]].forEach(q => { x.beginPath(); x.moveTo(q[0], 622); x.quadraticCurveTo(q[0] + q[1] / 2, 570 - 14 * sn, q[0] + q[1], 622); x.fill(); }); } treeMid(x, t, s); const age = E(t, 3.4, 4.6), out = E(t, 4.7, 5.3), inn = E(t, 3.12, 3.5); if (out < 1 && inn > 0) { x.save(); x.globalAlpha = inn * (1 - out); quar(x, t, 235, 1, palL(age), 0, age, LIT.day, inn * (1 - out)); quar(x, t, 845, -1, palR(age), 2.6, age, LIT.day, inn * (1 - out)); x.restore(); } fall(x, t, sh2(t, 2.2, 2.7, 4.8, 5.6)); snow(x, t, E(t, 4.8, 6)); } }];
// ---- the line on the ground
const chalk = [softL(softA, 1.3, -260), { fn: (x, t) => { ground27(x, t, 0); } }, { fn: (x, t) => { const k = E(t, 9.5, 11.2), g = .5 + .5 * Math.sin(t * 7), P = []; for (let i = 0; i <= 40; i++) { const u = i / 40 * k; P.push([540 + 30 * Math.sin(u * 9) * (1 - u) + 60 * (u - .5), 1960 - 520 * u]); } for (let q = 0; q < 3; q++) line(x, P.map(p => [p[0] + 5 * (q - 1), p[1]]), `rgba(252,248,236,${.5 + .2 * q})`, 24 - 6 * q); const e = P[40].slice(); const ex = E(t, 11.2, 11.9); if (ex < 1) { e[0] += 760 * ex; e[1] -= 900 * ex; box(x, e[0] - 13, e[1] - 56, 26, 60, 6, '#fdfaf0'); grip(x, e[0] + 30, e[1] - 76, 2.2, .9, TEA, '#c99a6c', -1); } const a = E(t, 10.9, 11.4); if (a > 0) { reach(x, lerp(-420, 300, a) + 26 * g, 1010 + 20 * Math.sin(t * 9), .12 + .08 * g, 1.1, .25, YEL, '#c99a6c'); reach(x, lerp(1500, 780, a) - 26 * (1 - g), 1130 + 20 * Math.sin(t * 8), 3.05 - .08 * g, 1.1, .25, TEA, '#c99a6c'); } } }];
// ---- the lie: water in the milk
const INS = plate(2000, 2400, -460, -240, 1, x => { x.fillStyle = vgrad(x, -240, 1360, [[0, '#4f5a50'], [1, '#93906a']]); x.fillRect(-460, -240, 2000, 1640); for (let r = 0; r < 3; r++) { box(x, -460, 620 + r * 240, 2000, 22, 3, '#5a3a28'); for (let i = 0; i < 13; i++) { const X = -420 + i * 150, h = 70 + 70 * hsh(i * 3 + r); box(x, X, 620 + r * 240 - h, 86, h, 14, ['#a4553a', '#d8a23c', '#3f7f86', '#e2d4b0'][Math.floor(hsh(i + r * 7) * 4)]); } } x.fillStyle = '#6b4630'; x.fillRect(-460, 1340, 2000, 900); x.fillStyle = 'rgba(255,220,160,.3)'; x.fillRect(-460, 1340, 2000, 6); });
const softI = softOf([INS], 14);
const jarM = (x, X, Y, s, lvl, col) => { x.save(); x.translate(X, Y); x.scale(s, s); x.save(); x.beginPath(); x.moveTo(-60, -330); x.lineTo(60, -330); x.lineTo(60, -270); x.quadraticCurveTo(130, -230, 130, -150); x.lineTo(118, 0); x.lineTo(-118, 0); x.lineTo(-130, -150); x.quadraticCurveTo(-130, -230, -60, -270); x.closePath(); x.fillStyle = 'rgba(220,236,236,.3)'; x.fill(); x.clip(); x.fillStyle = col; x.fillRect(-140, -270 * lvl, 280, 300); x.restore(); x.strokeStyle = 'rgba(240,250,250,.75)'; x.lineWidth = 7; x.stroke(); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(-100, -170, 14, 130); x.restore(); };
const MILK = [softL(softI, 1.25, 0), { fn: x => { x.fillStyle = vgrad(x, 1400, 2200, [[0, '#8a5c3c'], [1, '#3a2418']]); x.fillRect(-900, 1400, 3000, 1000); } }, { fn: (x, t) => { const k = seg(t, 13.6, 16.2), lv = lerp(.5, .96, k); jarM(x, 480, 1440, 1.5, lv, mixH('#fffdf4', '#cfdfe4', k)); const pr = sh2(t, 13.3, 13.7, 16.1, 16.4), Tl = lerp(.3, 1.25, pr), sy = 1440 - 405 * lv; if (pr > .3) { x.strokeStyle = 'rgba(150,200,220,.85)'; x.lineCap = 'round'; x.lineWidth = 26 * pr + 3 * Math.sin(t * 20); x.beginPath(); x.moveTo(624, 850); x.quadraticCurveTo(500, 860, 484, 1000); x.lineTo(482, sy); x.stroke(); for (let i = 0; i < 6; i++) ell(x, 482 + 60 * Math.sin(t * 9 + i * 2), sy + 6, 14, 5, 'rgba(255,255,255,.6)'); } x.save(); x.translate(750, 830); x.rotate(-Tl); x.fillStyle = '#4f8f97'; x.beginPath(); x.moveTo(-70, -120); x.lineTo(70, -120); x.quadraticCurveTo(110, 20, 70, 120); x.lineTo(-70, 120); x.quadraticCurveTo(-110, 20, -70, -120); x.fill(); x.strokeStyle = '#e8c878'; x.lineWidth = 9; x.beginPath(); x.moveTo(-82, -60); x.lineTo(82, -60); x.stroke(); x.restore(); grip(x, 850, 850, 2.75, 1.25, TEA, '#c99a6c', -1); const h = E(t, 14.6, 15.3); reach(x, lerp(-300, 160, h), 1150, .1, 1, .3, TEA, '#c99a6c'); } }, { em: (x, t) => motes(x, t, 30, 5, 0, 400, 1080, 1000, '255,236,190', .4) }];
// ---- the truth comes to the door; the shutter comes down
const DOOR = [LANE0, { fn: (x, t) => { ground27(x, t, 0); const s = lerp(.0, .955, E(t, 18.9, 19.35)); x.save(); x.translate(540, 1420); x.scale(1.75, 1.75); x.translate(-940, -1420); shop(x, 680, 520, '#3a7f86', s, false); if (s < .1) awn(x, 680, 520, '#2f6f7c', t); x.restore(); const sg = E(t, 18.6, 19.1); if (t < 19.4) { const f = { x: 700, y: 1400, h: 800, face: -1, pose: { pal: palR(0), bend: .1, nod: .05, na: [lerp(.5, 1.3, sh2(t, 17.7, 18.1, 18.5, 18.8)) + .9 * sg, .3], fa: [.3, .4] } }; delete f.pose.pal.beard; x.save(); x.beginPath(); x.rect(180, 390, 730, 800); x.clip(); hero(x, { ...f, lit: LIT.day, shadow: { a: 0 } }); x.restore(); x.save(); x.beginPath(); x.rect(180, 390, 730, 1035); x.clip(); if (s > 0) { x.translate(540, 1420); x.scale(1.75, 1.75); x.translate(-940, -1420); const L = 732, W0 = 416, H0 = 590 * s; x.fillStyle = '#7f8a92'; x.fillRect(L, 830, W0, H0); for (let y = 830; y < 830 + H0; y += 26) { x.fillStyle = 'rgba(20,26,36,.3)'; x.fillRect(L, y, W0, 7); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(L, y + 9, W0, 4); } box(x, L - 4, 830 + H0 - 14, W0 + 8, 18, 4, '#56616a'); } x.restore(); }
   const a = E(t, 16.9, 17.8), dn = E(t, 19.2, 19.7), sl = E(t, 19.7, 20.2), bk = E(t, 20.45, 20.75); const PX = lerp(lerp(-300, 330, a), 470, dn), PY = lerp(1060, 1470, dn) - 44 * sl + 150 * bk + (t < 19 ? 26 * Math.sin(t * 3.4) * (1 - dn) : 0); x.save(); x.translate(PX + 60 * bk, PY); x.rotate(-.1 + .5 * Math.sin(t * 2.6) * (1 - dn) + .12 * dn + .25 * bk); x.scale(1, lerp(1, .5, dn)); box(x, -95, -70, 190, 140, 5, '#fbf3dc'); x.strokeStyle = 'rgba(70,80,120,.55)'; x.lineWidth = 6; for (let i = 0; i < 4; i++) { x.beginPath(); for (let q = 0; q <= 12; q++) x.lineTo(-70 + q * 11.6, -40 + i * 27 + 4 * Math.sin(q * 2 + i)); x.stroke(); } x.restore(); } }];
// ---- an empty, cold shop
const EMPT = plate(2000, 2400, -460, -240, 1, x => { x.fillStyle = vgrad(x, -240, 1360, [[0, '#1e2836'], [1, '#4a5868']]); x.fillRect(-460, -240, 2000, 1640); const r = rng(7); for (let i = 0; i < 70; i++) ell(x, -460 + 2000 * r(), 200 + 1100 * r(), 30 + 110 * r(), 14 + 50 * r(), i % 2 ? 'rgba(200,220,240,.04)' : 'rgba(0,0,10,.1)'); box(x, 360, 640, 360, 300, 4, '#26303e'); x.fillStyle = vgrad(x, 660, 920, [[0, '#6f8296'], [1, '#a4b2bc']]); x.fillRect(380, 660, 320, 260); line(x, [[540, 660], [540, 920]], '#26303e', 12); line(x, [[380, 790], [700, 790]], '#26303e', 10); [[-100, 1030, 420, .04], [700, 1060, 460, -.09]].forEach(q => { x.save(); x.translate(q[0], q[1]); x.rotate(q[3]); box(x, 0, 0, q[2], 22, 3, '#3a2e2c'); x.restore(); }); x.fillStyle = vgrad(x, 1360, 2200, [[0, '#4a5058'], [1, '#14181f']]); x.fillRect(-460, 1360, 2000, 900); x.strokeStyle = 'rgba(10,14,20,.5)'; x.lineWidth = 5; [[200, 1360, 90, 1900], [600, 1360, 640, 1900], [980, 1360, 1160, 1900]].forEach(q => { x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(q[2], q[3]); x.stroke(); }); });
const COLD = [EMPT, { fn: (x, t) => { x.save(); x.beginPath(); x.rect(380, 660, 320, 260); x.clip(); x.strokeStyle = 'rgba(220,232,244,.5)'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 40; i++) { const X = 360 + ((hsh(i * 3) * 380 + t * 160) % 380), Y = 640 + ((hsh(i * 7) * 300 + t * 800) % 300); x.moveTo(X, Y); x.lineTo(X + 8, Y + 34); } x.stroke(); x.restore(); for (let i = 0; i < 3; i++) { const u = (t * .9 + i * .37) % 1; ell(x, 540, lerp(960, 1640, u * u), 6, 13, 'rgba(190,214,236,.8)'); const v = (t * .9 + i * .37 + .05) % 1; x.strokeStyle = `rgba(190,214,236,${.7 * (1 - v)})`; x.lineWidth = 4; x.beginPath(); x.ellipse(540, 1662, 20 + 130 * v, 5 + 22 * v, 0, 0, 6.3); x.stroke(); } const rl = 120 * (t - 21), sw = .1 * Math.sin(t * 1.5); x.save(); x.translate(820, -200); x.rotate(sw); line(x, [[0, 0], [0, 900]], '#2a2420', 7); box(x, -110, 900, 220, 100, 6, '#6a5a4c'); x.strokeStyle = 'rgba(30,20,20,.6)'; x.lineWidth = 5; x.strokeRect(-98, 912, 196, 76); ell(x, 0, 950, 40, 22, 'rgba(120,96,70,.9)'); x.restore(); x.save(); x.translate(260 + 60 * Math.sin((t - 21) * .7), 1560); x.rotate((t - 21) * .5); box(x, -62, -62, 124, 124, 24, '#5a4a3e'); x.strokeStyle = '#2f2622'; x.lineWidth = 8; x.beginPath(); x.arc(0, 0, 40, 0, 6.3); x.stroke(); x.restore(); for (let i = 0; i < 8; i++) { const u = (t * .3 + hsh(i)) % 1; x.save(); x.translate(-100 + 1300 * u, 1500 + 200 * hsh(i * 3) - 60 * Math.sin(u * 9)); x.rotate(t * 3 + i); ell(x, 0, 0, 16, 7, '#6a5038'); x.restore(); } } }, { em: (x, t) => motes(x, t, 60, 5, 0, 500, 1080, 1100, '190,206,226', .35) }];
// ---- morning on the shelf: bread, water, sprouts (no person here)
const BRSH = plate(2000, 2400, -460, -240, 1, x => { x.fillStyle = vgrad(x, -240, 1500, [[0, '#8a6a4c'], [1, '#e2c08c']]); x.fillRect(-460, -240, 2000, 1800); for (let i = 0; i < 60; i++) ell(x, -460 + 2000 * hsh(i), 100 + 1300 * hsh(i * 3), 60 + 80 * hsh(i * 5), 20 + 30 * hsh(i * 7), i % 2 ? 'rgba(255,244,210,.06)' : 'rgba(90,50,24,.05)'); [860, 1180, 1500].forEach(y => { x.fillStyle = 'rgba(70,40,20,.25)'; x.fillRect(-460, y + 26, 2000, 20); box(x, -460, y, 2000, 28, 3, '#7a4c2e'); x.fillStyle = 'rgba(255,226,170,.4)'; x.fillRect(-460, y, 2000, 4); }); x.fillStyle = vgrad(x, 1560, 2200, [[0, '#a87c50'], [1, '#5a3c26']]); x.fillRect(-460, 1546, 2000, 800); });
const loaf = (x, X, Y, s, c) => { ell(x, X, Y, 92 * s, 48 * s, c); ell(x, X - 8 * s, Y - 10 * s, 72 * s, 30 * s, 'rgba(255,226,160,.35)'); for (let j = 0; j < 9; j++) ell(x, X - 54 * s + j * 13 * s, Y - 12 * s + 9 * s * Math.sin(j * 2.3), 5 * s, 3 * s, '#fff0c8'); };
const BREAD = [BRSH, { fn: (x, t) => { [0, 1, 2].forEach(r => { for (let i = 0; i < 6; i++) { const T = 25.5 + r * .5 + i * .16, k = back(t, T, T + .5); if (t < T) continue; loaf(x, -20 + i * 215 + (r % 2) * 60, [860, 1180, 1500][r] - 44 * clamp(k, 0, 1.1), .98 * clamp(k, 0, 1.1), ['#c98a42', '#d99c52', '#b97a36'][(i + r) % 3]); if (r > 0 && i % 2 === 0) for (let q = 0; q < 2; q++) { const u = (t * .45 + q * .5 + i * .2) % 1; ell(x, -20 + i * 215 + (r % 2) * 60 + 16 * Math.sin(u * 7), [860, 1180, 1500][r] - 100 - 130 * u, 14 + 20 * u, 18 + 22 * u, `rgba(255,255,246,${.22 * (1 - u)})`); } } }); } }, { em: (x, t) => motes(x, t, 60, 5, 0, 500, 1080, 1100, '255,240,200', .55) }];
// ---- a full, level measure
const LEVEL = [softL(softOf([BRSH], 14), 1.25, 0), { fn: x => { x.fillStyle = vgrad(x, 1420, 2200, [[0, '#9a6a42'], [1, '#4a2e1c']]); x.fillRect(-900, 1420, 3000, 1000); } }, { fn: (x, t) => { ell(x, 540, 1500, 330, 40, 'rgba(50,28,14,.4)'); const f = E(t, 29.2, 30.2), lv = E(t, 30.2, 31.1); x.fillStyle = '#e8c478'; x.beginPath(); x.moveTo(290, 1150); x.quadraticCurveTo(540, 1150 - 170 * f * (1 - lv) - 8, 790, 1150); x.fill(); for (let i = 0; i < 90; i++) { const u = hsh(i * 3), hh = 80 * f * (1 - lv) * Math.sin(u * 3.14); ell(x, 305 + 470 * u, 1144 - hh * hsh(i * 7), 10, 6, i % 2 ? '#d8a850' : '#f4dc9c', hsh(i) * 3); } x.fillStyle = vgrad(x, 1140, 1500, [[0, '#a8743f'], [1, '#6a4224']]); x.beginPath(); x.moveTo(280, 1146); x.lineTo(800, 1146); x.lineTo(760, 1500); x.lineTo(320, 1500); x.fill(); [1200, 1420].forEach(y => { x.fillStyle = '#c9a04c'; x.fillRect(288 + (y - 1146) * .1, y, 504 - (y - 1146) * .2, 22); }); if (t < 30.4) for (let i = 0; i < 40; i++) { const u = (t * 2.4 + hsh(i)) % 1; ell(x, 540 + 60 * (hsh(i * 3) - .5), lerp(640, 1090, u * u), 9, 6, '#f0d08a', i); } const sx = lerp(180, 930, lv); if (t > 29.9) { x.save(); x.globalAlpha = E(t, 29.9, 30.2); box(x, sx - 16, 1118, 34, 40, 5, '#6a3e22'); box(x, sx - 24, 1070, 50, 52, 8, '#8a5632'); reach(x, sx + 130, 1050, 2.9, 1.1, .35, '#e9e2cf', '#c08a5c'); x.restore(); for (let i = 0; i < 24; i++) { const u = seg(t, 30.5 + .02 * i, 31.2 + .02 * i); if (u > 0 && u < 1 && lv > .5) ell(x, 800 + 160 * hsh(i) * u, 1150 + 320 * u * u, 9, 6, '#f0d08a', i); } } } }, { em: (x, t) => motes(x, t, 60, 5, 0, 500, 1080, 1100, '255,240,200', .5) }];
// ---- the cloth is sewn; one awning for both
const ONE27 = [LANE0, { fn: (x, t) => { ground27(x, t, 0); shop(x, -120, 520, '#c9973f', 1 - E(t, 31.0, 31.9), true); shop(x, 680, 520, '#3a7f86', 1 - E(t, 31.3, 32.2), false); treeMid(x, t, .1); const k = E(t, 32.0, 33.4), n = 18; x.save(); x.beginPath(); x.rect(-140, 600, 1360 * k, 500); x.clip(); for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; const X = u => -130 + 1340 * u, Y = u => 826 + 44 * Math.sin(u * 3.14) + 5 * Math.sin(t * 2 + u * 9); x.fillStyle = i % 2 ? '#f3e6c8' : i < n / 2 ? '#c2503a' : '#2f6f7c'; x.beginPath(); x.moveTo(X(u0), Y(u0)); x.lineTo(X(u1), Y(u1)); x.lineTo(X(u1), Y(u1) + 116); x.quadraticCurveTo((X(u0) + X(u1)) / 2, Y(u0) + 150, X(u0), Y(u0) + 116); x.fill(); } x.restore(); const s = E(t, 33.4, 34.6); for (let i = 0; i < 7; i++) if (s > i / 7) line(x, [[524, 880 + i * 17], [558, 890 + i * 17]], '#ffe2a0', 6); box(x, 60, 1500, 960, 30, 8, '#8a5c3c'); [[90], [970]].forEach(q => box(x, q[0], 1526, 26, 180, 4, '#6a4228')); for (let i = 0; i < 9; i++) { const X = 130 + i * 103, a = E(t, 32.6 + i * .1, 33 + i * .1); if (a <= 0) continue; if (i % 2) loaf(x, X, 1476, .55 * a, '#d99c52'); else { ell(x, X, 1470, 28 * a, 30 * a, ['#a8432e', '#d8a23c', '#5f8a50'][i % 3]); ell(x, X - 8, 1460, 8 * a, 9 * a, 'rgba(255,255,255,.3)'); } } } }, { fn: (x, t) => { const w = Math.sin(t * 2.2); [[200, 1, palL(0), 0], [880, -1, palR(0), 2]].forEach((q, i) => { const p = { ...q[2] }; delete p.beard; const k = E(t, 33.6 + i * .5, 34.6 + i * .5); hero(x, { x: q[0], y: 1660, h: 700, face: q[1], pose: { pal: p, nod: .05 + .04 * Math.sin(t * 2 + q[3]), bend: .04, na: [lerp(.4, 1.1, k) + .06 * w, lerp(.7, .4, k)], fa: [.3, .4] }, lit: LIT.morn, shadow: { a: 0 } }); }); } }, { fn: (x, t) => { box(x, 60, 1500, 960, 30, 8, '#8a5c3c'); for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#f0e2c2' : '#7fa79c'; x.fillRect(74 + i * 77.7, 1528, 78, 150); } x.fillStyle = 'rgba(40,24,16,.2)'; x.fillRect(74, 1528, 932, 16); for (let i = 0; i < 9; i++) { const X = 130 + i * 103, a = E(t, 32.6 + i * .1, 33 + i * .1); if (a <= 0) continue; if (i % 2) loaf(x, X, 1476, .55 * a, '#d99c52'); else { ell(x, X, 1470, 28 * a, 30 * a, ['#a8432e', '#d8a23c', '#5f8a50'][i % 3]); ell(x, X - 8, 1460, 8 * a, 9 * a, 'rgba(255,255,255,.3)'); } } if (t > 32.4) hero(x, { x: 545, y: 1810, h: 640, view: 'back', a: E(t, 32.4, 33), pose: { la: [.14, .2], ra: [lerp(.2, .7, E(t, 34, 35)), lerp(.2, .9, E(t, 34, 35))] }, lit: LIT.morn, shadow: { ...SH, a: .4 * E(t, 32.4, 33) } }); } }, { em: (x, t) => motes(x, t, 50, 5, 0, 500, 1080, 1100, '255,240,200', .5) }];
dampEm([HOOK27, MILK, COLD, BREAD, LEVEL, ONE27]);
const SHOTS = [[0, 1.72, HOOK27, t => shakeC(camG([[-1, 540, 1010, 1.4], [.3, 540, 1010, 1.32], [1.9, 540, 1000, 1.0]], .2)(t), 12 * sh2(t, RIP - .03, RIP + .03, RIP + .12, RIP + .6), t)],
 [1.52, 9.65, TWO, camG([[1.7, 540, 1220, 1.14], [4, 540, 1160, 1.02], [5.6, 540, 1100, 1.0], [9.6, 540, 1140, 1.2]], .5)], [9.45, 13.1, chalk, camG([[9.4, 540, 1420, 1.25], [11.2, 540, 1200, 1.02], [13, 540, 1130, 1.1]])], [12.9, 16.9, MILK, camG([[12.9, 580, 1020, 1.0], [16.8, 520, 1110, 1.2]])],
 [16.7, 21.35, DOOR, t => shakeC(camG([[16.7, 480, 1040, 1.02], [18.6, 540, 1040, 1.02], [19.6, 500, 1200, 1.2], [21.3, 520, 1270, 1.35]])(t), 9 * sh2(t, 19.25, 19.33, 19.4, 19.8), t)], [21.15, 25.6, COLD, camG([[21.1, 540, 1150, 1.0], [25.6, 540, 1080, 1.25]])],
 [25.4, 29.3, BREAD, camG([[25.4, 440, 1300, 1.35], [29.3, 560, 1080, 1.02]])], [29.1, 31.2, LEVEL, camG([[29.1, 540, 1130, 1.15], [31.2, 560, 1160, 1.05]])], [31.0, DUR + 1, ONE27, camG([[31, 540, 1080, 1.12], [33, 540, 1140, 1.0], [37.2, 540, 1190, 1.05]], .5)]];
const GRADES = [gTop(t => mixc([26, 22, 26], [12, 20, 36], sh2(t, 4.6, 6, 9.4, 9.7) + sh2(t, 21, 21.4, 25.4, 25.7)), .84), gGrain, gEng];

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
