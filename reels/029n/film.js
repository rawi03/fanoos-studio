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
const DUR = 12.1, NOFADE = true;
const HOOK = '', HOOK_END = 0, BIG = ['', -9, -9];
const CAP_Y = 250, CREDIT = '', SRC = '';
const CUES = [[0, 1.4, "وخلاصة القول", 0, [["وخلاصة", 0.05, 0.42], ["القول", 0.42, 0.95]]], [3.04, 5.25, "وَأَمَّا مَنْ خَافَ مَقَامَ رَبِّهِ", 1, [["وَأَمَّا", 3.1, 3.38], ["مَنْ", 3.38, 3.51], ["خَافَ", 3.51, 3.81], ["مَقَامَ", 3.81, 4.22], ["رَبِّهِ", 4.22, 4.8]]], [5.34, 7.64, "وَنَهَى النَّفْسَ عَنِ الْهَوَىٰ", 1, [["وَنَهَى", 5.4, 5.82], ["النَّفْسَ", 5.82, 6.2], ["عَنِ", 6.2, 6.42], ["الْهَوَىٰ", 6.42, 7.3]]], [7.66, 10.95, "فَإِنَّ الْجَنَّةَ هِيَ الْمَأْوَىٰ", 1, [["فَإِنَّ", 7.72, 8.57], ["الْجَنَّةَ", 8.57, 9.38], ["هِيَ", 9.38, 9.6], ["الْمَأْوَىٰ", 9.6, 10.5]]]];
const ENG = [[0, 1.4, "In short:"], [3.04, 5.25, "But whoever feared standing before his Lord"], [5.34, 7.64, "and held himself back from desire,"], [7.66, 10.95, "then Paradise is his home."]];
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
  x.fillStyle = sd; x.beginPath(); x.moveTo(60, -4); x.quadraticCurveTo(170, -6, 222, -52); x.quadraticCurveTo(240, -70, 228, -84); x.quadraticCurveTo(214, -92, 200, -74); x.quadraticCurveTo(150, -30, 60, -34); x.fill();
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
const hsh = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const shakeC = (c, s, t) => { c.x += s * Math.sin(t * 71); c.y += s * Math.cos(t * 83); return c; };
function glideP(K, t, s) { let a = [0, 0, 0], w = 0; const L = u => { if (u <= K[0][0]) return K[0].slice(1); for (let i = 1; i < K.length; i++) if (u < K[i][0]) { const k = (u - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return [1, 2, 3].map(j => lerp(K[i - 1][j], K[i][j], k)); } return K[K.length - 1].slice(1); }; for (let i = -12; i <= 12; i++) { const u = i / 4, q = Math.exp(-u * u / 2), v = L(t + u * s); v.forEach((n, j) => a[j] += n * q); w += q; } return a.map(v => v / w); }
const camK = (K, s = .3) => t => cam(...glideP(K, t, s));
const poly = (x, P) => { x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); };
// catmull-rom through points; returns even samples [x, y, angle] every `step` px
function route(P, step) { const c = (a, b, d, e, u) => .5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u * u * u), F = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < 60; j++) F.push([0, 1].map(k => c(a[k], b[k], d[k], e[k], j / 60))); } F.push(P[P.length - 1]);
  const O = [[...F[0], Math.atan2(F[1][1] - F[0][1], F[1][0] - F[0][0])]]; let acc = 0; for (let i = 1; i < F.length; i++) { acc += Math.hypot(F[i][0] - F[i - 1][0], F[i][1] - F[i - 1][1]); if (acc >= step) { acc -= step; O.push([...F[i], Math.atan2(F[i][1] - F[i - 1][1], F[i][0] - F[i - 1][0])]); } } return O; }
const at = (R, u) => { const f = Math.max(0, Math.min(R.length - 1.001, u)), i = Math.floor(f), k = f - i, a = R[i], b = R[i + 1]; let d = b[2] - a[2]; d = Math.atan2(Math.sin(d), Math.cos(d)); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), a[2] + d * k]; };
// wind: long soft streaks running left (dir -1) or right
function wind(x, t, n, seed, X0, Y0, w, h, v, col, a) { x.save(); x.lineCap = 'round'; for (let i = 0; i < n; i++) { const s = .5 + hsh(seed + i * 3), l = 70 + 170 * hsh(seed + i * 7), px = X0 + ((((hsh(seed + i) * w + t * v * s) % w) + w) % w), py = Y0 + hsh(seed + i * 5) * h + 16 * Math.sin(t * 2 + i), e = Math.min(1, (px - X0) / 200, (X0 + w - px) / 200); x.strokeStyle = `rgba(${col},${a * s * Math.max(0, e)})`; x.lineWidth = 1.5 + 2.5 * hsh(seed + i * 11); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l / 2, py - 10 * Math.sin(t * 3 + i), px + l, py + 4); x.stroke(); } x.restore(); }
// bloom of each shot fades with its cross-dissolve; call EMFIX(SHOTS) after SHOTS
const EMFIX = SH => SH.forEach((s, i) => { const nx = SH[i + 1], pv = SH[i - 1], kf = t => (pv ? ss(seg(t, s[0], pv[1])) : 1) * (nx ? 1 - ss(seg(t, nx[0], s[1])) : 1); s[2].forEach(l => { if (l.em) { const f = l.em; l.em = (x, t) => { if (x === bl) { x.save(); x.globalAlpha = .3 * kf(t); f(x, t); x.restore(); } else f(x, t); }; } }); });
const GR = [(g, t) => { const gr = g.createLinearGradient(0, 0, 0, 560); gr.addColorStop(0, 'rgba(4,4,12,.78)'); gr.addColorStop(.6, 'rgba(4,4,12,.5)'); gr.addColorStop(1, 'rgba(4,4,12,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 560); },
 (g, t) => { g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .5; const f = Math.floor(t * 30); g.translate(-((f * 73) % 256), -((f * 151) % 256)); g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W + 256, H + 256); g.restore(); },
 (g, t) => { if (NOSUB) return; for (const [a, b, s] of ENG) { const k = E(t, a, a + .2) * (1 - E(t, b - .15, b)); if (k <= 0) continue; g.save(); g.globalAlpha = k; g.direction = 'ltr'; g.font = 'italic 500 42px Lora'; g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 14; g.fillStyle = '#f3ead6'; g.fillText(s, W / 2, 342); g.restore(); } }];

// a man seen from straight above, facing angle a
function topMan(x, px, py, a, s, arm, ph, lit = 1, teal = 1, Cx) { x.save(); x.translate(px, py); x.save(); x.translate(-46 * s, 66 * s); x.rotate(a + Math.PI / 2); x.fillStyle = 'rgba(2,4,16,.5)'; x.beginPath(); x.ellipse(0, 0, 66 * s, 44 * s, 0, 0, 6.3); x.fill(); x.restore(); x.rotate(a + Math.PI / 2); x.scale(s, s); x.lineCap = 'round';
  const c = Cx || (lit > .5 ? ['#e4dfd4', '#b9b5b4', '#f6f1e6'] : ['#8d96b4', '#646d8e', '#b4bcd6']); x.fillStyle = c[1]; x.beginPath(); x.ellipse(0, 12, 50, 44, 0, 0, 6.3); x.fill(); [-1, 1].forEach(d => { const w = 10 * Math.sin(ph + d), ex = d * lerp(62, 80, arm), ey = lerp(18, -14, arm), hx = d * lerp(58, 74, arm) , hy = lerp(-10, -76, arm) + w * arm; x.strokeStyle = c[0]; x.lineWidth = 34; x.lineJoin = 'round'; x.beginPath(); x.moveTo(d * 42, 2); x.lineTo(ex, ey); x.lineTo(hx, hy); x.stroke(); x.fillStyle = '#b88a62'; x.beginPath(); x.ellipse(hx, hy - 17, 9, 13, 0, 0, 6.3); x.fill(); });
  x.fillStyle = c[0]; x.beginPath(); x.ellipse(0, 4, 62, 34, 0, 0, 6.3); x.fill(); if (teal) { x.fillStyle = '#1f5f68'; x.beginPath(); x.ellipse(0, 2, 44, 36, 0, 0, 6.3); x.fill(); } x.fillStyle = c[2]; x.beginPath(); x.moveTo(-30, -10); x.quadraticCurveTo(-46, 40, -30, 60); x.quadraticCurveTo(0, 74, 30, 60); x.quadraticCurveTo(46, 40, 30, -10); x.fill(); x.beginPath(); x.arc(0, -4, 31, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(80,70,90,.3)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-10, 26); x.lineTo(-14, 62); x.moveTo(10, 26); x.lineTo(14, 62); x.stroke(); x.strokeStyle = '#17120e'; x.lineWidth = 6; x.beginPath(); x.arc(0, -5, 23, 0, 6.3); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(0, -5, 16, 0, 6.3); x.stroke(); x.restore(); }

// a sandal print, pointing to angle a; s = 1 is 92 px long
function print(x, px, py, a, s, side, al, sq = 1, col = '52,33,22') { if (al <= 0) return; x.save(); x.translate(px, py); x.scale(1, sq); x.rotate(a + Math.PI / 2); x.translate(side * 21 * s, 0); x.rotate(side * .1); x.scale(s * side, s); x.fillStyle = `rgba(${col},${al})`; x.beginPath(); x.moveTo(-4, -46); x.bezierCurveTo(16, -46, 21, -26, 17, -8); x.quadraticCurveTo(14, 2, 10, 6); x.lineTo(-12, 6); x.bezierCurveTo(-20, -10, -20, -44, -4, -46); x.fill(); x.beginPath(); x.ellipse(-1, 28, 13, 17, 0, 0, 6.3); x.fill();
  x.strokeStyle = `rgba(190,205,240,${al * .32})`; x.lineWidth = 2.4; x.beginPath(); x.moveTo(-15, -30); x.bezierCurveTo(-13, -42, -4, -45, 6, -41); x.stroke(); x.fillStyle = `rgba(${col},${al * .8})`; [[24, -30, 3], [-22, 14, 3.5], [17, 40, 2.4]].forEach(q => { x.beginPath(); x.arc(...q, 0, 6.3); x.fill(); }); x.restore(); }
const FG = [[-84, 176, -.13], [-28, 206, -.035], [28, 194, .05], [80, 146, .17]], INKC = '#0d1836';
function hand(x, t, wx, wy, d, op, ink) { x.save(); x.translate(wx, wy); x.rotate(d * lerp(-.12, .1, op)); x.scale(d * 1.42, 1.42); x.lineCap = x.lineJoin = 'round';
  // drawn with the thumb on the right (+x): little finger is on the left
  x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(-26, -110, 170, 200, 0, 0, 6.3); x.fill();
  const sl = x.createLinearGradient(-110, 0, 110, 0); sl.addColorStop(0, '#b8ab9c'); sl.addColorStop(.5, '#efe5d2'); sl.addColorStop(1, '#a99c98'); x.fillStyle = '#b98457'; x.beginPath(); x.moveTo(-70, -10); x.lineTo(-66, 130); x.lineTo(70, 130); x.lineTo(74, -10); x.fill(); x.fillStyle = sl; poly(x, [[-104, 78], [106, 78], [170, 900], [-170, 900]]); x.fill(); x.fillStyle = 'rgba(40,24,30,.35)'; x.fillRect(-104, 78, 210, 9); x.strokeStyle = 'rgba(70,50,50,.25)'; x.lineWidth = 6; [-50, 10, 60].forEach(q => { x.beginPath(); x.moveTo(q, 100); x.lineTo(q * 1.5, 800); x.stroke(); });
  const sk = x.createLinearGradient(-120, 0, 130, 0); sk.addColorStop(0, '#d39b6b'); sk.addColorStop(.5, '#c98f61'); sk.addColorStop(1, '#a3694a');
  // thumb behind when open
  const th = () => { const a = lerp(-2.5, -.75, op), b = lerp(-3.0, -1.05, op), x0 = 66, y0 = -58, x1 = x0 + 84 * Math.cos(a), y1 = y0 + 84 * Math.sin(a), x2 = x1 + 72 * Math.cos(b), y2 = y1 + 72 * Math.sin(b); x.strokeStyle = 'rgba(70,34,20,.55)'; x.lineWidth = 68; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.lineTo(x2, y2 + 5); x.stroke(); x.strokeStyle = '#c58b5e'; x.lineWidth = 60; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.lineTo(x2, y2); x.stroke(); x.save(); x.globalAlpha *= clamp(ink * 7); x.strokeStyle = INKC; x.lineWidth = 54 * ss(clamp(ink * 2)); x.beginPath(); x.moveTo(lerp(x1, x2, .75), lerp(y1, y2, .75)); x.lineTo(x2, y2); x.stroke(); x.restore(); };
  x.fillStyle = sk; x.beginPath(); x.moveTo(-72, 14); x.bezierCurveTo(-112, -50, -122, -130, -112, -206); x.quadraticCurveTo(-100, -238, -50, -240); x.lineTo(56, -236); x.quadraticCurveTo(108, -226, 108, -170); x.bezierCurveTo(116, -100, 104, -40, 76, 14); x.closePath(); x.fill();
  // palm shading, creases; the ink runs along the creases
  x.fillStyle = 'rgba(255,214,160,.22)'; x.beginPath(); x.ellipse(-62, -86, 40, 84, .1, 0, 6.3); x.fill(); x.fillStyle = 'rgba(90,40,24,.2)'; x.beginPath(); x.ellipse(4, -128, 60, 56, 0, 0, 6.3); x.fill();
  const CR = [[[92, -168], [40, -176], [-40, -140], [-86, -96]], [[-108, -178], [-60, -196], [10, -200], [50, -226]], [[84, -160], [30, -130], [14, -60], [30, 0]]]; CR.forEach((c, i) => { x.beginPath(); x.moveTo(...c[0]); x.bezierCurveTo(...c[1], ...c[2], ...c[3]); x.strokeStyle = 'rgba(96,46,28,.6)'; x.lineWidth = 5; x.stroke(); x.save(); x.setLineDash([260, 900]); x.lineDashOffset = 260 * (1 - E(ink, .2 + i * .1, .75 + i * .1)); x.strokeStyle = INKC; x.lineWidth = 9 + i * 2; x.stroke(); x.restore(); });
  x.save(); x.globalAlpha = E(ink, .1, .8); x.fillStyle = INKC; [[-20, -120, 46, 32, .4], [-52, -96, 26, 18, 1], [22, -140, 24, 20, 0], [-78, -36, 13, 9, 0], [58, -30, 10, 13, 0], [-4, -70, 11, 9, 0], [44, -92, 8, 7, 0]].forEach(q => { x.beginPath(); x.ellipse(q[0], q[1], q[2] * (.5 + .5 * ink), q[3] * (.5 + .5 * ink), q[4], 0, 6.3); x.fill(); }); x.fillStyle = 'rgba(130,160,240,.3)'; x.beginPath(); x.ellipse(-28, -132, 20, 8, .4, 0, 6.3); x.fill(); x.restore();
  
  FG.forEach(([fx, L, lean], i) => { const o = back2(clamp((op * 1.35 - i * .1))), c = 1 - o, a1 = lean, by = -222 + (i == 0 ? 12 : i == 3 ? 14 : 0), l = [L * .42, L * .32, L * .26], fo = [.75 * c, 1.9 * c, 2.75 * c]; let px = fx, py = by; const P = [[px, py + 10 * o]]; l.forEach((q, j) => { const f = Math.cos(fo[j]); px += Math.sin(a1) * q * f; py -= q * f; P.push([px, py]); });
    x.lineCap = 'butt'; x.strokeStyle = 'rgba(70,34,20,.6)'; x.lineWidth = 57; x.beginPath(); P.forEach((q, j) => j ? x.lineTo(q[0], q[1] + 4) : x.moveTo(q[0], q[1] + 4)); x.stroke(); x.lineCap = 'round'; { x.strokeStyle = `rgba(70,34,20,${.5 * E(o, .4, .9)})`; x.beginPath(); x.moveTo(P[2][0], P[2][1]); x.lineTo(...P[3]); x.stroke(); } const gr = x.createLinearGradient(fx - 26, 0, fx + 26, 0); gr.addColorStop(0, '#d6a070'); gr.addColorStop(1, '#bd8459'); x.strokeStyle = gr; x.lineWidth = 50; x.beginPath(); P.forEach((q, j) => j ? x.lineTo(...q) : x.moveTo(...q)); x.stroke();
    x.save(); x.globalAlpha = clamp(ink * 7); const ik = ss(ink); x.strokeStyle = INKC; const vx = P[3][0] - P[2][0], vy = P[3][1] - P[2][1], vl = Math.hypot(vx, vy) || 1, nx = -vy / vl, ny = vx / vl; for (let q = -2; q <= 2; q++) { const e = 1 - (.25 + .95 * hsh(i * 9 + q + 31)) * ik, X = P[3][0] + nx * q * 9.6, Y = P[3][1] + ny * q * 9.6; x.lineWidth = q % 2 ? 13 : 12; x.beginPath(); x.moveTo(X - vx * (1 - e) , Y - vy * (1 - e)); x.lineTo(X, Y); x.stroke(); } x.lineWidth = 50 * ss(clamp(ink * 3)); x.beginPath(); x.moveTo(P[3][0] - vx * .12 * ik, P[3][1] - vy * .12 * ik); x.lineTo(...P[3]); x.stroke(); x.fillStyle = INKC; [[-9, .1, 6], [12, -.3, 4.5], [2, -.62, 5]].forEach(q => { x.beginPath(); x.ellipse(P[2][0] + nx * q[0] + vx * q[1], P[2][1] + ny * q[0] + vy * q[1], q[2] * E(ink, .5, .9), q[2] * 1.4 * E(ink, .5, .9), 0, 0, 6.3); x.fill(); }); x.restore(); x.strokeStyle = `rgba(96,46,28,${.5 * o})`; x.lineWidth = 3.5; [1, 2].forEach(j => { x.beginPath(); x.moveTo(P[j][0] - 20, P[j][1] + 3); x.quadraticCurveTo(P[j][0], P[j][1] + 9, P[j][0] + 20, P[j][1] + 3); x.stroke(); }); });
  th(); x.restore(); }
const back2 = u => { const c = .9; u = clamp(u) - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

// ---- short painters
const RR = (x, c, X, Y, w, h, r = 0) => { x.fillStyle = c; x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); };
const OV = (x, c, X, Y, a, b = a, r = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, Math.max(0, a), Math.max(0, b), r, 0, 6.2832); x.fill(); };
const PG = (x, c, P) => { x.fillStyle = c; poly(x, P); x.fill(); };
const LN = (x, c, w, P, close) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); if (close) x.closePath(); x.stroke(); };
const SM = (x, c, P, sharp) => { smooth(x, P, sharp); x.fillStyle = c; x.fill(); };
const CV = (x, c, w, a, b, d, e) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(...a); e ? x.bezierCurveTo(...b, ...d, ...e) : x.quadraticCurveTo(...b, ...d); x.stroke(); };
const AT = (x, X, Y, s, r, fn, a = 1) => { if (a <= 0) return; x.save(); x.translate(X, Y); x.rotate(r); Array.isArray(s) ? x.scale(s[0], s[1]) : x.scale(s, s); x.globalAlpha *= a; fn(x); x.restore(); };
const CL = (x, X, Y, w, h, r, fn) => { x.save(); x.beginPath(); x.roundRect(X, Y, w, h, r); x.clip(); fn(x); x.restore(); };
const rgbm = (a, b, k) => `rgb(${mixc(a, b, clamp(k))})`;
const arD = n => String(Math.round(n)).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const TXA = (x, s, X, Y, size, c, al = 'center') => { x.save(); x.direction = 'rtl'; x.textAlign = al; x.textBaseline = 'middle'; x.font = `700 ${size}px Amiri`; x.fillStyle = c; x.fillText(s, X, Y); x.restore(); };
// sky plate: gradient, optional sun or moon {X,Y,r,c,g}, clouds [n, colour, alpha], stars
const skyP = (st, o = {}) => plate(1900, 2700, -410, -400, o.p ?? .3, x => { x.fillStyle = vgrad(x, -400, o.h ?? 1500, st); x.fillRect(-410, -400, 1900, 2700); if (o.stars) starsOn(x, o.stars, 5, -410, -400, 1900, 1500); if (o.sun) { const q = o.sun; glowAt(x, q[0], q[1], q[2] * 7, q[4], .7); OV(x, q[3], q[0], q[1], q[2]); } const r = rng(o.seed || 3); for (let i = 0; i < (o.cl ? o.cl[0] : 0); i++) { const X = -410 + r() * 1900, Y = (o.cl[3] ?? 100) + r() * (o.cl[4] ?? 700), s = .5 + r(); for (let j = 0; j < 9; j++) { x.fillStyle = `rgba(${o.cl[1]},${o.cl[2] * (.5 + .5 * r())})`; x.beginPath(); x.ellipse(X + (j - 4) * 48 * s, Y - 26 * s * Math.sin(j / 8 * 3.14) + 10 * r(), 74 * s, 24 * s, 0, 0, 6.3); x.fill(); } } });
// leafy tree, side view. c = [dark rgb, light rgb]; leaf 0..1; sway px
function treeS(x, X, Y, h, c, seed, leaf = 1, sw = 0, tr0 = '#4a3222') { const r = rng(seed), top = [X + sw * .6, Y - h * .62]; x.fillStyle = tr0; x.beginPath(); x.moveTo(X - h * .055, Y); x.quadraticCurveTo(X - h * .02, Y - h * .3, top[0] - h * .02, top[1]); x.lineTo(top[0] + h * .02, top[1]); x.quadraticCurveTo(X + h * .03, Y - h * .3, X + h * .06, Y); x.fill(); const tips = []; for (let i = 0; i < 9; i++) { const a = -Math.PI * (.08 + .84 * i / 8) + (r() - .5) * .2, L = h * (.24 + .16 * r()), b = [top[0] + Math.cos(a) * L + sw, top[1] + Math.sin(a) * L * .85 + h * .04]; CV(x, tr0, h * .014, top, [top[0] + Math.cos(a) * L * .4, top[1] + Math.sin(a) * L * .7], b); tips.push(b); }
  if (leaf > 0) for (let i = 0; i < 120; i++) { const q = tips[i % 9], k = r(), a = r() * 6.3, d = h * .13 * Math.sqrt(r()), px = lerp(top[0], q[0], .45 + .6 * r()) + d * Math.cos(a), py = lerp(top[1], q[1], .45 + .6 * r()) + d * Math.sin(a) * .8, R = h * (.03 + .045 * r()) * clamp(leaf * 1.8 - k * .8); if (R > 1) { x.fillStyle = rgbm(c[0], c[1], clamp(.55 - (py - top[1]) / h * 1.4 + (px - top[0]) / h * .6 + .3 * (r() - .5))); x.beginPath(); x.ellipse(px + sw * .5 * r(), py, R, R * .78, a, 0, 6.3); x.fill(); } } }
// flat-roofed house; w = window colour(s)
function houseS(x, X, Y, w, h, c, win, seed, o = {}) { const r = rng(seed); x.fillStyle = vgrad(x, Y - h, Y, [[0, c[0]], [1, c[1]]]); x.fillRect(X, Y - h, w, h); RR(x, c[2] || c[0], X - 8, Y - h - 14, w + 16, 20, 3); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(X + w * .8, Y - h + 6, w * .2, h - 6); const nx = Math.max(1, Math.floor(w / 120)), ny = Math.max(1, Math.floor((h - (o.door ? 190 : 60)) / 150)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = X + (i + .5) * w / nx - 27, b = Y - h + 50 + j * 150, on = r() < (o.lit ?? .5); x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.roundRect(a - 7, b - 7, 68, 96, [34, 34, 4, 4]); x.fill(); x.fillStyle = on ? win[0] : win[1]; x.beginPath(); x.roundRect(a, b, 54, 82, [27, 27, 0, 0]); x.fill(); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(a + 25, b, 4, 82); x.fillRect(a, b + 40, 54, 4); } if (o.door) { const dx = X + w * (o.dx ?? .5); x.fillStyle = 'rgba(0,0,0,.35)'; arch(x, dx, Y, 126, 196); x.fill(); x.fillStyle = o.door; arch(x, dx, Y, 106, 180); x.fill(); OV(x, '#d9b060', dx + 32, Y - 80, 6); } }
const rainB = (x, t, n, X0, Y0, w, h, sl, c, a) => { x.strokeStyle = `rgba(${c},${a})`; x.lineCap = 'round'; for (let i = 0; i < n; i++) { const v = 1300 + 700 * hsh(i * 3), l = 34 + 40 * hsh(i * 5), y = Y0 + ((hsh(i) * h + t * v) % h), X = X0 + ((hsh(i * 7 + 1) * w + sl * (y - Y0) + w * 4) % w); x.lineWidth = 1.5 + 2 * hsh(i * 9); x.beginPath(); x.moveTo(X, y); x.lineTo(X + sl * l, y + l); x.stroke(); } };
const ringW = (x, X, Y, r, a, sq, c = '235,250,255', w = 6) => { if (a <= 0 || r <= 0) return; x.strokeStyle = `rgba(${c},${a})`; x.lineWidth = w; x.beginPath(); x.ellipse(X, Y, r, r * sq, 0, 0, 6.3); x.stroke(); };
const PALC = { brown: { robe: '#a97e58', far: '#83603f', head: '#f4ecdc' }, green: { robe: '#5f8a72', far: '#456a56', head: '#f4ecdc' }, blue: { robe: '#5d7fa6', far: '#456184', head: '#f4ecdc' }, grey: { robe: '#7e8290', far: '#5f6370', head: '#e8e4da' }, sand: { robe: '#d9bd8d', far: '#b3976a', head: '#fbf6ea' }, dark: { robe: '#3b4052', far: '#2b2f3e', head: '#6a6f82' }, white: PAL_M, old: PAL_OLD };
const DAYL = (side = 1, k = 1) => ({ amb: [70, 60, 60, .1], key: { side, col: '255,240,205', a: .4 * k }, rims: [{ side, col: '255,248,222', a: .75 * k, w: .012 }, { side: -side, col: '110,130,170', a: .4, w: .012 }] });
const DUSKL = (side = 1) => ({ amb: [70, 44, 86, .3], key: { side, col: '255,190,130', a: .5 }, rims: [{ side, col: '255,214,160', a: .8, w: .012 }, { side: -side, col: '130,120,200', a: .5, w: .012 }] });
const NIGHTL = (side = 1, warm = 0) => ({ amb: [16, 20, 56, .5], key: { side, col: warm ? '255,190,110' : '150,178,240', a: .5 }, rims: [{ side, col: warm ? '255,210,140' : '176,200,255', a: .8, w: .013 }, { side: -side, col: '110,132,205', a: .45, w: .012 }] });
// man(x, X, Y, h, face, pal, pose, lit, o)
const man = (x, X, Y, h, face, pal, pose, lit, o = {}) => hero(x, { x: X, y: Y, h, face, view: o.back ? 'back' : 'side', pose: { ...pose, pal: PALC[pal] || PAL_KID }, lit, shadow: o.sh === 0 ? null : { a: .28, sk: o.sk ?? -.5, sy: .15, blur: 6 }, a: o.a ?? 1 });
// walking pose: X = travelled distance, h = height
const walk = (X, h, st = .13, o = {}) => ({ stride: st, phase: X / (2 * Math.max(.02, st) * h) * Math.PI, bend: .05, na: [.35 * Math.sin(X / (2 * .13 * h) * Math.PI), .25], fa: [-.35 * Math.sin(X / (2 * .13 * h) * Math.PI), .25], ...o });
// a fist from the side of the frame gripping something at (X, Y); arm runs to the lower right (dir 1) or left (-1)
function grip(x, X, Y, s, dir, rot, sl = ['#efe5d2', '#b8ab9c'], skin = ['#c98f61', '#d9a573', '#8a553a'], back0) { x.save(); x.translate(X, Y); x.scale(dir * s, s); x.rotate(rot); if (back0) back0(x); PG(x, sl[0], [[96, -62], [900, -120], [900, 190], [96, 74]]); PG(x, sl[1], [[96, 30], [900, 90], [900, 190], [96, 74]]); RR(x, 'rgba(60,40,30,.35)', 90, -64, 12, 140); SM(x, skin[0], [[110, -54], [40, -74], [-34, -62], [-58, -10], [-44, 58], [30, 72], [110, 62]]); for (let i = 0; i < 4; i++) { const y = -46 + i * 33; x.strokeStyle = skin[2]; x.lineWidth = 36; x.lineCap = 'round'; x.beginPath(); x.moveTo(-8, y + 3); x.quadraticCurveTo(-70, y - 4, -52 + i * 3, y + 6); x.stroke(); x.strokeStyle = skin[1]; x.lineWidth = 30; x.beginPath(); x.moveTo(-8, y); x.quadraticCurveTo(-70, y - 6, -52 + i * 3, y + 4); x.stroke(); } x.strokeStyle = skin[2]; x.lineWidth = 42; x.beginPath(); x.moveTo(58, -52); x.quadraticCurveTo(10, -92, -40, -74); x.stroke(); x.strokeStyle = skin[1]; x.lineWidth = 36; x.beginPath(); x.moveTo(58, -52); x.quadraticCurveTo(10, -92, -40, -76); x.stroke(); x.restore(); }
// ===== Al Imran 152, modern and darker: he was given what he loves, and looked away =====
// palette: 043's opening. Navy night, white robe gone lavender, TEAL scarf with a gold line, tiny amber windows. Cold phone light is the "sin" colour (pale ice blue). Never red, never a beam.
function vgradX(x, a, b, c) { const g = x.createLinearGradient(a, 0, b, 0); c.forEach((q, i) => g.addColorStop(i / (c.length - 1), q)); return g; }
const TEAL = ['#22666f', '#123c44'], GOLDL = '#d6a552', AMB = '#ffc678', ICE = '#bcd6ff';
// darker sky than skyB, with the soft violet cloud band of 043
const NSK = skyP([[0, '#02040f'], [.5, '#09143a'], [1, '#1b2c5c']], { h: 1400, stars: 60, cl: [9, '96,104,170', .13, 60, 700], seed: 8 });
// light on people: night = blue rim; warm(k) adds an amber rim from one side; ice(k) = cold phone light from the front side
const LN1 = (side = 1, warm = 0, ice = 0) => ({ amb: [14, 18, 54, .54], key: { side, col: ice ? '170,205,255' : '255,190,110', a: ice ? .5 * ice : .45 * warm }, rims: [{ side, col: warm ? '255,206,140' : ice ? '200,222,255' : '170,196,255', a: .8, w: .013 }, { side: -side, col: '110,130,205', a: .5, w: .012 }] });
const PALV = { robe: '#ded9dc', far: '#b3aebd', head: '#f2eef0' };
function scarfOn(x, f, d, t) { const J = sideJ(f.pose), N = J.N; x.save(); x.translate(f.x, f.y); x.scale(f.h * (f.face || 1), f.h); x.translate(...N); x.rotate(f.pose.bend + f.pose.nod); x.fillStyle = `rgb(${mixc([34, 104, 112], [16, 48, 62], d)})`; smooth(x, [[.05, -.1], [.076, -.06], [.072, 0], [.03, .045], [-.07, .066], [-.11, .05], [-.1, -.01], [0, -.068]]); x.fill(); x.strokeStyle = '#a98446'; x.lineWidth = .006; x.beginPath(); x.moveTo(.055, .024); x.quadraticCurveTo(-.03, .05, -.1, .046); x.stroke(); x.fillStyle = `rgb(${mixc([29, 90, 96], [14, 42, 54], d)})`; const A = [], B = []; for (let i = 0; i <= 12; i++) { const u = i / 12, Y = .03 + .05 * u + .05 * u * Math.sin(u * 5 - t * 8); A.push([-.09 - .36 * u, Y - .025]); B.unshift([-.09 - .36 * u, Y + .025]); } poly(x, [...A, ...B]); x.fill(); x.restore(); }
// the scarf on a back-view figure: band round the neck, one tail over the shoulder. hang = 0 tail flies left, 1 hangs
function scarfBk(x, X, Y, h, t, d = 0, hang = 1) { x.save(); x.translate(X, Y); x.scale(h, h); const c0 = `rgb(${mixc([34, 104, 112], [16, 48, 62], d)})`, c1 = `rgb(${mixc([26, 82, 90], [13, 40, 52], d)})`; const sw = .012 * Math.sin(t * 2.1);
  const A = [], B = []; for (let i = 0; i <= 10; i++) { const u = i / 10, a = [lerp(-.07 - .34 * u, .055 + sw * u, hang), lerp(-.8 + .05 * u + .04 * u * Math.sin(u * 5 - t * 8), -.8 + .33 * u, hang)]; const nx = lerp(0, .03, hang), ny = lerp(.026, 0, hang); A.push([a[0] - nx, a[1] - ny]); B.unshift([a[0] + nx, a[1] + ny]); } x.fillStyle = c1; poly(x, [...A, ...B]); x.fill(); x.strokeStyle = '#a98446'; x.lineWidth = .005; x.beginPath(); B.slice().forEach((p, i) => i ? x.lineTo(p[0] - lerp(0, .009, hang), p[1] - lerp(.009, 0, hang)) : x.moveTo(p[0] - lerp(0, .009, hang), p[1] - lerp(.009, 0, hang))); x.stroke();
  x.fillStyle = c0; smooth(x, [[-.085, -.845], [0, -.825], [.085, -.845], [.1, -.8], [.05, -.77], [-.05, -.77], [-.1, -.8]]); x.fill(); x.strokeStyle = '#a98446'; x.lineWidth = .005; x.beginPath(); x.moveTo(-.088, -.793); x.quadraticCurveTo(0, -.765, .088, -.793); x.stroke(); x.restore(); }
// OUR MAN. f = { x, y, h, face, pose, lit, d (0 lit .. 1 dark scarf), back:1, hang } : use him everywhere so he looks the same
function me(x, t, f) { const pose = { bend: .03, nod: 0, ...f.pose, pal: PALV }, g = { x: f.x, y: f.y, h: f.h, face: f.face || 1, view: f.back ? 'back' : 'side', pose, lit: f.lit || LN1(1), shadow: f.sh === 0 ? null : { a: .3, sk: -.5, sy: .15, blur: 6 } }; hero(x, g); f.back ? scarfBk(x, f.x, f.y, f.h, t, f.d ?? .3, f.hang ?? 1) : scarfOn(x, g, f.d ?? .3, t); return g; }
// modern flats at night: w x h block standing on Y, small rectangular windows; lit = share of amber windows, seed
function flatsN(x, X, Y, w, h, seed, lit = .22, c = ['#1c2a56', '#0b1331']) { const r = rng(seed); x.fillStyle = vgrad(x, Y - h, Y, [[0, c[0]], [1, c[1]]]); x.fillRect(X, Y - h, w, h); RR(x, '#26366a', X - 4, Y - h - 10, w + 8, 14, 2); const nx = Math.max(1, Math.floor(w / 78)), ny = Math.max(1, Math.floor((h - 50) / 96)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = X + (i + .5) * w / nx - 19, b = Y - h + 40 + j * 96, on = r() < lit; RR(x, on ? (r() < .7 ? AMB : '#ffe0a8') : '#0a1230', a, b, 38, 54, 3); RR(x, 'rgba(8,12,34,.6)', a + 17, b, 4, 54); if (on) RR(x, 'rgba(255,190,110,.16)', a - 12, b - 12, 62, 78, 14); } }
// a modern phone: centre (X, Y), s = 1 is 200 x 410, r = rotation. scr(y) paints the screen in a clipped box x -88..88, y -190..190; on 0..1
function phoneN(x, X, Y, s, r, on = 1, scr) { AT(x, X, Y, s, r, y => { RR(y, 'rgba(0,0,12,.45)', -96, -192, 204, 410, 30); RR(y, '#0c1124', -100, -205, 200, 410, 30); y.strokeStyle = 'rgba(150,175,230,.55)'; y.lineWidth = 3; y.beginPath(); y.roundRect(-100, -205, 200, 410, 30); y.stroke(); CL(y, -90, -194, 180, 388, 22, z => { RR(z, '#060a18', -90, -194, 180, 388); if (on > 0) { z.save(); z.globalAlpha *= on; z.fillStyle = vgrad(z, -194, 194, [[0, '#dbe9ff'], [1, '#8fb4ee']]); z.fillRect(-90, -194, 180, 388); scr && scr(z); z.restore(); } }); RR(y, '#0c1124', -26, -186, 52, 13, 7); }); }
// phone from behind (camera side), same size
const phoneBk = (x, X, Y, s, r) => AT(x, X, Y, s, r, y => { RR(y, '#1b2340', -100, -205, 200, 410, 30); RR(y, 'rgba(150,175,230,.25)', -96, -201, 10, 400, 6); RR(y, '#0c1228', -84, -188, 76, 92, 20); [[-62, -162], [-30, -162], [-62, -124]].forEach(q => { OV(y, '#05070f', ...q, 14); OV(y, 'rgba(150,180,240,.5)', q[0] - 4, q[1] - 4, 4); }); });
// prayer rug: teal with gold border. rolled, leaning or lying (r), length 420 at s = 1
const rugRollN = (x, X, Y, s, r = 0) => AT(x, X, Y, s, r, y => { RR(y, 'rgba(0,0,12,.4)', -40, -412, 96, 424, 30); y.fillStyle = vgradX(y, -44, 44, ['#0f3a3c', '#2b7a74', '#154a4a']); y.beginPath(); y.roundRect(-44, -420, 88, 420, 20); y.fill(); [-372, -60].forEach(v => RR(y, GOLDL, -44, v, 88, 9)); OV(y, '#0c2c30', 0, -412, 42, 15); y.strokeStyle = GOLDL; y.lineWidth = 3; [30, 19, 9].forEach(a => { y.beginPath(); y.ellipse(0, -412, a, a * .36, 0, 0, 6.3); y.stroke(); }); for (let i = -4; i <= 4; i++) LN(y, '#c9b88c', 3, [[i * 9, -4], [i * 9, 10]]); });
// flat rug seen from above: 420 x 700 at s = 1, centre (X, Y); k = unrolled share from the bottom (0..1). No mosque picture, plain lines
const rugFlatN = (x, X, Y, s, r = 0, k = 1) => AT(x, X, Y, s, r, y => { const L = 700 * k; RR(y, 'rgba(0,0,12,.4)', -202, 356 - L, 424, L + 8, 6); RR(y, '#174f50', -210, 350 - L, 420, L, 4); CL(y, -210, 350 - L, 420, L, 4, z => { z.strokeStyle = GOLDL; z.lineWidth = 7; z.strokeRect(-184, -324, 368, 648); z.lineWidth = 3; z.strokeRect(-164, -304, 328, 608); RR(z, '#1d6361', -140, -280, 280, 560, 4); for (let i = 0; i < 7; i++) for (let j = 0; j < 13; j++) OV(z, 'rgba(214,165,82,.28)', -120 + i * 40, -258 + j * 43, 5); }); for (let i = 0; i < 27; i++) LN(y, '#c9b88c', 3, [[-206 + i * 16, 350], [-206 + i * 16, 364]]); if (k < .995) { const R = 46 - 22 * k; y.fillStyle = vgrad(y, 350 - L - R, 350 - L + R, [[0, '#0f3a3c'], [.45, '#2f837c'], [1, '#0d3236']]); y.beginPath(); y.roundRect(-216, 350 - L - R, 432, R * 2, 16); y.fill(); RR(y, 'rgba(0,0,12,.3)', -210, 350 - L + R, 420, 14); } });
// a child, side view, h = own height (about .45 of the man); c = robe colour
const PALKD = { robe: '#8fa6c8', far: '#6c83a8', head: '#4a3a3c' };
// arms with one clean sleeve instead of the two-piece one
const sleeveN = (F, S, J, a, sd, col, sh) => { const [a1, a2] = a, U = .17, L = .16, E2 = [J[0] + sd * U * Math.sin(a1), J[1] + U * Math.cos(a1)], d = [sd * Math.sin(a1 + a2), Math.cos(a1 + a2)], Wr = [E2[0] + L * d[0], E2[1] + L * d[1]], n = [-d[1], d[0]];
  F.fillStyle = SKIN_C; F.save(); F.translate(Wr[0] + d[0] * .028, Wr[1] + d[1] * .028); F.rotate(Math.atan2(d[1], d[0])); F.beginPath(); F.ellipse(0, 0, .036, .022, 0, 0, 6.3); F.fill(); F.restore();
  if (sh) { F.shadowColor = 'rgba(20,20,40,.34)'; F.shadowBlur = .03 * S; } F.fillStyle = F.strokeStyle = col; F.lineCap = F.lineJoin = 'round'; F.lineWidth = .094; F.beginPath(); F.moveTo(...J); F.lineTo(...E2); F.lineTo(E2[0] + d[0] * .06, E2[1] + d[1] * .06); F.stroke(); F.shadowColor = 'transparent';
  F.beginPath(); F.moveTo(E2[0] + n[0] * .047, E2[1] + n[1] * .047); F.lineTo(Wr[0] + n[0] * .05, Wr[1] + n[1] * .05); F.quadraticCurveTo(Wr[0] + d[0] * .01, Wr[1] + d[1] * .01, Wr[0] - n[0] * .05, Wr[1] - n[1] * .05); F.lineTo(E2[0] - n[0] * .047, E2[1] - n[1] * .047); F.closePath(); F.fill(); F.strokeStyle = 'rgba(30,26,50,.25)'; F.lineWidth = .006; F.beginPath(); F.moveTo(Wr[0] + n[0] * .044 - d[0] * .018, Wr[1] + n[1] * .044 - d[1] * .018); F.lineTo(Wr[0] - n[0] * .044 - d[0] * .018, Wr[1] - n[1] * .044 - d[1] * .018); F.stroke(); return Wr; };
limbB = (F, S, J, a, sd, col) => sleeveN(F, S, J, a, sd, col || ROBE_C, 1); limb = (F, S, J, a, col, sh) => sleeveN(F, S, J, a, 1, col, sh);
// ---- dark jackets over the thobe (pal.jk), back and side
{ const l0 = limbB, s0 = limb, b0 = backPaint, d0 = sidePaint; let P = null, side = null;
  backPaint = (F, p, S) => { P = p; b0(F, p, S); P = null; }; sidePaint = (F, p, S) => { side = p; d0(F, p, S); side = null; };
  limbB = (F, S, J, a, sd, col) => { const jk = P && P.pal && P.pal.jk; if (!jk) return l0(F, S, J, a, sd, col); if (sd < 0) { const s = P.sit || 0, L = (u, v) => u + (v - u) * s, sy = L(-.8, -.47), wy = L(-.5, -.24), hy = L(-.39, -.12), hp = [[.07, sy - .047], [.15, sy - .022], [.146, sy + .1], [L(.132, .166), wy], [L(.144, .222), hy]]; smooth(F, [[0, sy - .05], ...hp.map(q => [-q[0], q[1]]), ...hp.slice().reverse()], { 5: 1, 6: 1 }); F.fillStyle = jk; F.fill(); F.strokeStyle = 'rgba(0,0,0,.35)'; F.lineWidth = .006; F.beginPath(); F.moveTo(-.13, hy - .03); F.quadraticCurveTo(0, hy - .018, .13, hy - .03); F.moveTo(0, sy + .18); F.lineTo(.004, hy - .03); F.stroke(); } return l0(F, S, J, a, sd, jk); };
  limb = (F, S_, J, a, col, sh) => { const jk = side && side.pal && side.pal.jk; if (!jk) return s0(F, S_, J, a, col, sh); if (sh) { const { P: H, at, S } = sideJ(side); smooth(F, [at(S, .03, -.04), at(S, 0, -.094), at(H, .15, -.106), at(H, -.05, -.114), at(H, -.05, .112), at(H, .2, .114), at(S, 0, .084), at(S, .03, .04)], { 3: 1, 4: 1 }); F.fillStyle = jk; F.fill(); F.strokeStyle = 'rgba(0,0,0,.35)'; F.lineWidth = .006; F.beginPath(); F.moveTo(...at(H, -.02, -.1)); F.lineTo(...at(H, -.02, .1)); F.stroke(); } return s0(F, S_, J, a, jk, sh); }; }
Object.assign(PALC, { j1: { robe: '#d8d6e0', far: '#a9a8bd', head: '#efedf4', jk: '#39466e' }, j2: { robe: '#a9b0c8', far: '#8088a6', head: '#e4e4ee', jk: '#2b3350' }, j3: { robe: '#c9c3c4', far: '#9a95a0', head: '#e9e4e2', jk: '#4b4f63' }, j4: { robe: '#dcdbe4', far: '#aeaec2', head: '#f2f0f5' } });
// man from behind, walking: d = distance in own heights
function bkW(x, X, Y, h, d, pal, lit, o = {}) { const ph = d / .3 * Math.PI, s = Math.sin(ph), mv = o.mv ?? 1; OV(x, 'rgba(0,2,14,.5)', X, Y - .004 * h, .2 * h, .03 * h); [[-.06, Math.max(0, s)], [.06, Math.max(0, -s)]].forEach(([q, u]) => SM(x, '#0b0d18', [[X + (q - .036) * h, Y - (.005 + .035 * u * mv) * h], [X + (q - .03) * h, Y - (.05 + .035 * u * mv) * h], [X + (q + .03) * h, Y - (.05 + .035 * u * mv) * h], [X + (q + .036) * h, Y - (.005 + .035 * u * mv) * h]])); x.save(); x.translate(X + .012 * h * s * mv, Y - .012 * h * Math.abs(Math.cos(ph)) * mv - .012 * h); x.transform(1, 0, .018 * s * mv, 1, 0, 0);
  man(x, 0, 0, h, 1, pal, { la: [.13 + .05 * s * mv, .1], ra: [.13 - .05 * s * mv, .1], ...o.pose }, lit, { back: 1, sh: 0, a: o.a }); x.restore(); }
// the back of a right hand, fingers to -y, arm to +y; c = 0 open .. 1 fist
function handB(x, X, Y, s, rot, c, K) { x.save(); x.translate(X, Y); x.rotate(rot); x.scale(s, s); x.lineCap = x.lineJoin = 'round'; const [tip, mid, dk, sl, sl2] = K, sk = vgrad(x, -190, 260, [[0, tip], [.5, mid], [1, dk]]);
  const arm = (o, c1, c2) => { PG(x, c1, [[-66 + o, 196], [62 + o, 196], [150 + o, 2000], [-170 + o, 2000]]); if (c2) { PG(x, c2, [[20, 196], [62, 196], [150, 2000], [20, 2000]]); } };
  const F = [[-60, 6, 162, -.13, 46], [-21, -12, 186, -.03, 48], [20, -8, 172, .06, 46], [57, 14, 130, .17, 40]].map(([a, b, L, r, w], i) => { const k = clamp(c * 1.35 - (3 - i) * .1), l = L * (1 - .7 * ss(k)), e = r * (1 - .8 * k); return [a, b, a + Math.sin(e) * l, b - Math.cos(e) * l, w * (1 + .1 * k), k, e]; });
  const q = ss(clamp(c * 1.2)), T = [[-52, 128], [lerp(-118, -92, q), lerp(62, 70, q)], [lerp(-158, -96, q), lerp(-28, 14, q)]];
  // shadow
  x.save(); x.translate(26, 34); x.globalAlpha *= .4; x.fillStyle = x.strokeStyle = '#00030e'; F.forEach(f => { x.lineWidth = f[4]; x.beginPath(); x.moveTo(f[0], f[1] + 20); x.lineTo(f[2], f[3]); x.stroke(); }); x.beginPath(); x.ellipse(0, 90, 96, 120, 0, 0, 6.3); x.fill(); arm(0, '#00030e'); x.restore();
  const th = (w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(...T[0]); x.quadraticCurveTo(...T[1], ...T[2]); x.stroke(); }; th(52, dk); th(45, sk); if (q < .6) { x.globalAlpha = 1 - q / .6; OV(x, 'rgba(235,225,230,.6)', T[2][0] - 2, T[2][1] - 6, 11, 16, -.35); x.globalAlpha = 1; }
  F.forEach(f => { x.strokeStyle = dk; x.lineWidth = f[4] + 6; x.beginPath(); x.moveTo(f[0], f[1] + 30); x.lineTo(f[2], f[3]); x.stroke(); }); F.forEach(f => { x.strokeStyle = sk; x.lineWidth = f[4]; x.beginPath(); x.moveTo(f[0], f[1] + 30); x.lineTo(f[2], f[3]); x.stroke(); });
  SM(x, sk, [[-84, 4], [-60, -26], [-20, -40], [22, -36], [60, -14], [80, 20], [76, 110], [58, 210], [-60, 210], [-84, 110]]);
  F.forEach((f, i) => { const a = 1 - clamp(f[5] * 2.2); if (a > 0) { x.save(); x.translate(f[2], f[3]); x.rotate(f[6]); x.globalAlpha *= a; RR(x, 'rgba(238,230,236,.62)', -f[4] * .29, -f[4] * .4, f[4] * .58, f[4] * .6, 11); x.restore(); x.save(); x.globalAlpha *= a; const m = [lerp(f[0], f[2], .46), lerp(f[1], f[3], .46)]; CV(x, 'rgba(30,14,24,.35)', 3, [m[0] - 13, m[1]], [m[0], m[1] - 7], [m[0] + 13, m[1]]); CV(x, 'rgba(30,14,24,.25)', 3, [m[0] - 12, m[1] + 8], [m[0], m[1] + 2], [m[0] + 12, m[1] + 8]); x.restore(); }
    OV(x, `rgba(255,236,236,${.1 + .14 * f[5]})`, f[0], f[1] - 6, 17, 13); CV(x, `rgba(28,12,24,${.2 + .3 * f[5]})`, 4, [f[0] - 17, f[1] + 8], [f[0], f[1] + 20], [f[0] + 17, f[1] + 8]); if (i < 3) LN(x, `rgba(28,12,24,${.3 + .3 * f[5]})`, 4, [[f[0] + 20, f[1] - 8], [f[0] + 19, f[1] - 30 * (1 - .3 * f[5])]]); CV(x, 'rgba(255,230,230,.09)', 7, [f[0], f[1] + 24], [f[0] * .8, 80], [f[0] * .55, 150]); });
  arm(0, vgrad(x, 180, 1100, [[0, sl], [1, sl2]]), 'rgba(4,8,26,.3)'); RR(x, 'rgba(4,8,26,.45)', -66, 192, 130, 12, 5); RR(x, 'rgba(220,235,255,.25)', -68, 206, 132, 4, 2); [-34, 10].forEach((v, i) => CV(x, 'rgba(4,8,26,.22)', 7, [v, 230], [v * 1.5, 500], [v * 2.2 + 20 * i, 900])); x.restore(); }
// ---- a street in perspective. q: { F, hy, ch, fog, wall, lamp, lit, cold, amber, ice, seed, n, lampX }
function road(x, t, zc, q) { const F = q.F, W2 = q.w || 5.2, P = (X, Y, z) => [540 + F * X / z, q.hy + (q.ch - Y) * F / z], fg = (c, z) => `rgb(${mixc(c, q.fog, clamp((z - 2) / (q.far || 34)))})`, N = .8;
  x.fillStyle = vgrad(x, q.hy - 20, 2300, [[0, `rgb(${q.fog})`], [.1, `rgb(${mixc(q.fog, q.gr, .55)})`], [.4, `rgb(${q.gr})`], [1, '#02040c']]); x.fillRect(-500, q.hy - 2, 2100, 1800);
  // pavements
  [-1, 1].forEach(s => { const a = P(s * 3.9, .16, N), b = P(s * 3.9, .16, 60), c = P(s * W2, .16, 60), d = P(s * W2 * 1.1, .16, N); x.fillStyle = vgrad(x, q.hy, 1900, [[0, `rgb(${q.fog})`], [1, `rgb(${mixc(q.gr, [60, 76, 120], .35)})`]]); poly(x, [a, b, c, d]); x.fill(); LN(x, 'rgba(160,185,240,.22)', 3, [a, b]); });
  for (let i = 0; i < 14; i++) { const z = i * 3.2 + 2 - (zc % 3.2); if (z < N) continue; const a = P(-.07, 0, z), b = P(.07, 0, z), c = P(.07, 0, z + 1.5), d = P(-.07, 0, z + 1.5); PG(x, 'rgba(170,190,235,.13)', [a, b, c, d]); }
  for (let i = q.n - 1; i >= 0; i--) [-1, 1].forEach(s => { const sd = q.seed + i * 17 + (s > 0 ? 7 : 0), L = 8, z0 = i * L - 5 - zc + (s > 0 ? 2 : 0), z1 = z0 + L - .5, h = 13 + 17 * hsh(sd); if (z1 < N) return; const za = Math.max(N, z0);
    if (z0 > N) { const a = P(s * W2, h, z0), b = P(s * (W2 + 9), 0, z0); x.fillStyle = fg(q.wall[0], z0); x.fillRect(Math.min(a[0], b[0]), a[1], Math.abs(b[0] - a[0]), b[1] - a[1]); }
    const A = P(s * W2, h, za), B = P(s * W2, h, z1), C = P(s * W2, 0, z1), D = P(s * W2, 0, za); x.fillStyle = vgradX(x, A[0], B[0], [fg(q.wall[1], za), fg(q.wall[1], z1)]); poly(x, [A, B, C, D]); x.fill(); LN(x, 'rgba(150,175,235,.25)', 3, [A, B]);
    const nc = 4, cd = (L - .5) / nc, nf = Math.floor((h - 4) / 3.1); for (let c = 0; c < nc; c++) { const a = z0 + (c + .22) * cd, b = z0 + (c + .78) * cd; if (a < N) continue; for (let f = 0; f <= nf; f++) { const y = f ? 1.1 + f * 3.1 : .2, hh = f ? 1.7 : 2.3, r = hsh(sd * 3 + c * 31 + f * 7), on = f && r < q.lit, co = f && !on && r < q.lit + q.cold, p = [P(s * W2, y, a), P(s * W2, y + hh, a), P(s * W2, y + hh, b), P(s * W2, y, b)]; if (p[1][1] > 2200 || p[0][1] < -500) continue; PG(x, on ? fg(q.amber, a * .6) : co ? `rgb(${mixc(mixc(q.ice, [20, 34, 80], .35 + .25 * hsh(sd + f) + .1 * Math.sin(t * (2 + r * 9) + f)).split(',').map(Number), q.fog, clamp((a - 2) / q.far * .6))})` : fg(f ? q.dark : [10, 14, 34], a), p); if (f) LN(x, fg([70, 88, 140], a), Math.max(1, 14 / a), [P(s * (W2 - .1), y - .08, a - .05), P(s * (W2 - .1), y - .08, b + .05)]); } } });
  for (let i = 5; i >= 0; i--) [-1, 1].forEach(s => { const z = 6.5 + i * 9 - zc + (s > 0 ? 4.5 : 0); if (z > 1.3 && q.lamps) { const a = P(s * 4.15, .1, z), b = P(s * 4.15, 5.6, z), c = P(s * 3.3, 5.8, z), lw = 90 / z; LN(x, fg([22, 28, 56], z * .6), lw, [a, b]); LN(x, fg([22, 28, 56], z * .6), lw * .7, [b, c]); add(x, () => { glowAt(x, c[0], c[1], F * 1.5 / z, q.lc, .34); glowAt(x, c[0], P(0, 0, z)[1] + 10, F * .8 / z, q.lc, .1); }); OV(x, `rgb(${q.lc})`, c[0], c[1] + 6 / z, 210 / z, 60 / z); const g0 = P(0, 0, z)[1]; x.fillStyle = vgrad(x, g0, g0 + 1500 / z, [[0, `rgba(${q.lc},.2)`], [1, `rgba(${q.lc},0)`]]); x.fillRect(c[0] - 130 / z, g0, 260 / z, 1500 / z); }
    const zk = 9 + i * 8 - zc + (s > 0 ? 3 : 0); if (q.cars && zk > 2.2 && hsh(i * 3 + s + q.seed) < .8) { const p = P(s * 3.05, 0, zk), u = F / zk; AT(x, p[0], p[1], u, 0, y => { OV(y, 'rgba(0,2,12,.5)', 0, .0, 1.05, .1); RR(y, '#080b18', -.82, -.3, .25, .32, .05); RR(y, '#080b18', .57, -.3, .25, .32, .05); const bc = fg((q.cc || [[38, 52, 96], [58, 66, 92], [28, 36, 62]])[i % 3], zk); SM(y, bc, [[-.9, -.2], [-.92, -.8], [-.66, -.95], [-.52, -1.42], [.52, -1.42], [.66, -.95], [.92, -.8], [.9, -.2]], { 0: 1, 7: 1 }); SM(y, fg([12, 18, 44], zk), [[-.58, -.95], [-.46, -1.34], [.46, -1.34], [.58, -.95]], { 0: 1, 3: 1 }); RR(y, 'rgba(190,210,255,.25)', -.5, -1.42, 1, .035); RR(y, 'rgba(120,60,70,.8)', -.86, -.74, .26, .12, .04); RR(y, 'rgba(120,60,70,.8)', .6, -.74, .26, .12, .04); RR(y, 'rgba(180,195,230,.35)', -.22, -.52, .44, .13, .02); }); } });
  return P; }
const fogB = (x, t, n, X0, w, Y, h, c, a, v, seed) => { for (let i = 0; i < n; i++) { const X = X0 + ((hsh(seed + i) * w + t * v * (.5 + hsh(seed + i * 3))) % w + w) % w, e = Math.min(1, (X - X0) / 300, (X0 + w - X) / 300); AT(x, X, Y + h * hsh(seed + i * 5), [1, .26], 0, y => glowAt(y, 0, 0, 420, c, a * Math.max(0, e))); } };
const steamC = (x, t, X, Y, h, a, seed, c = '200,215,250') => { x.lineCap = 'butt'; for (let k = 0; k < 3; k++) for (let i = 0; i < 15; i++) { const u = i / 15, u2 = (i + 1) / 15, f = v => [X + (k - 1) * 16 + 22 * v * Math.sin(v * 5 - t * 2.2 + k * 2 + seed), Y - h * v]; x.strokeStyle = `rgba(${c},${a * Math.sin(3.14 * u) * (.6 + .4 * Math.sin(t * 1.3 + k * 2))})`; x.lineWidth = 7 + 14 * u; x.beginPath(); x.moveTo(...f(u)); x.lineTo(...f(u2)); x.stroke(); } };
// ===== 029n An-Nazi'at 40-41: 2:47 at night, a hand that stops. Black-teal, cold ice blue =====
const TN = s => ({ amb: [6, 30, 38, .5], key: { side: s, col: '150,214,240', a: .42 }, rims: [{ side: s, col: '196,236,255', a: .85, w: .013 }, { side: -s, col: '90,150,165', a: .5, w: .011 }] });
Object.assign(PALC, { tk: { robe: '#cfd8da', far: '#93a3a8', head: '#eaf0f1', jk: '#22454f' } });
const HK = ['#cfc4c8', '#94807f', '#2c2e36', '#5f8490', '#12292f'];
// ---- bedside from above
const tabP = plate(1700, 2500, -310, -300, 1, x => { x.fillStyle = vgradX(x, -310, 1390, ['#0a1c22', '#15323a', '#0c2026']); x.fillRect(-310, -300, 1700, 2500); const r = rng(5); for (let i = 0; i < 9; i++) { const X = -310 + i * 190; RR(x, `rgba(${40 + r() * 30 | 0},${80 + r() * 30 | 0},92,.18)`, X, -300, 184, 2500); for (let j = 0; j < 6; j++) { const q = X + 15 + r() * 150; CV(x, 'rgba(3,12,16,.3)', 3, [q, -300], [q + 30 * (r() - .5), 900], [q + 20 * (r() - .5), 2200]); } LN(x, 'rgba(2,8,12,.6)', 5, [[X, -300], [X, 2200]]); } // bed sheet at the bottom right
  SM(x, 'rgba(0,4,8,.5)', [[300, 2300], [470, 1740], [800, 1560], [1060, 1240], [1500, 1130], [1500, 2300]]); SM(x, '#2a4e58', [[330, 2300], [500, 1770], [820, 1590], [1080, 1270], [1500, 1160], [1500, 2300]]); [[560, 1800, 800, 1850, 760, 2200], [840, 1620, 1000, 1700, 1040, 2100], [1090, 1310, 1140, 1560, 1300, 1900]].forEach(q => { CV(x, 'rgba(4,16,22,.5)', 26, [q[0], q[1]], [q[2], q[3]], [q[4], q[5]]); CV(x, 'rgba(170,220,235,.16)', 9, [q[0] - 20, q[1]], [q[2] - 24, q[3]], [q[4] - 26, q[5]]); }); });
const bz = t => sh2(t, .0, .06, .4, .5) + sh2(t, 1.0, 1.08, 1.45, 1.55) + sh2(t, 2.1, 2.18, 2.5, 2.6);
const note = (z, y, a, ic, w) => { if (a <= 0) return; z.save(); z.globalAlpha *= a; z.translate((1 - a) * 40, y); RR(z, 'rgba(8,34,46,.82)', -78, -27, 156, 54, 13); RR(z, '#9fe0f4', 34, -17, 34, 34, 9); if (ic) { OV(z, '#0b2c38', 51, 0, 10); PG(z, '#0b2c38', [[43, 4], [41, 13], [51, 8]]); } else { RR(z, '#0b2c38', 42, -3, 18, 14, 3); z.strokeStyle = '#0b2c38'; z.lineWidth = 3.5; z.beginPath(); z.arc(51, -4, 6, 3.14, 6.3); z.stroke(); } TXA(z, w, 24, -2, 17, '#e6f8ff', 'right'); z.restore(); };
const S1 = [tabP, { fn: (x, t) => { const b = bz(t); // glass, watch, misbaha-free table
  OV(x, 'rgba(0,4,8,.5)', 984, 560, 150); OV(x, 'rgba(120,190,210,.25)', 962, 530, 138); OV(x, '#123039', 962, 530, 118); for (let i = 0; i < 2; i++) { const u = (t * 1.3 + i * .5) % 1; ringW(x, 962, 530, 20 + 90 * u, .45 * b * (1 - u), 1, '180,235,250', 4); } x.strokeStyle = 'rgba(205,242,252,.6)'; x.lineWidth = 7; x.beginPath(); x.arc(962, 530, 136, 2.6, 4.2); x.stroke();
  AT(x, 190, 1500, 1, .5, y => { RR(y, 'rgba(0,4,8,.5)', -38, -210, 110, 440, 30); RR(y, '#1a2a30', -44, -220, 88, 440, 26); OV(y, '#5f8490', 0, 0, 86); OV(y, '#0c1f26', 0, 0, 72); for (let i = 0; i < 12; i++) { const a = i * .5236; LN(y, '#9fd3e2', 4, [[58 * Math.sin(a), 58 * Math.cos(a)], [66 * Math.sin(a), 66 * Math.cos(a)]]); } const hA = (2 + 47 / 60) * .5236 - .5, mA = 47 * .10472 - .5; LN(y, '#e6f8ff', 7, [[0, 0], [34 * Math.sin(hA), -34 * Math.cos(hA)]]); LN(y, '#e6f8ff', 5, [[0, 0], [52 * Math.sin(mA), -52 * Math.cos(mA)]]); });
  const sh = 5 * b * Math.sin(t * 90); for (let i = 0; i < 3; i++) { const u = (t * 1.5 + i / 3) % 1; x.strokeStyle = `rgba(160,225,245,${.4 * b * (1 - u)})`; x.lineWidth = 5; x.beginPath(); x.roundRect(560 - 230 - 70 * u, 1020 - 430 - 70 * u, 460 + 140 * u, 860 + 140 * u, 80 + 40 * u); x.stroke(); }
  phoneN(x, 560 + sh, 1020, 1.95, -.1, 1, z => { z.fillStyle = vgrad(z, -194, 194, [[0, '#c4effb'], [.5, '#7fc6dc'], [1, '#2f7288']]); z.fillRect(-90, -194, 180, 388); TXA(z, '٢:٤٧', 0, -128, 56, '#062731'); note(z, -56, 1, 1, 'رسالة جديدة'); note(z, 8, E(t, .95, 1.35), 0, 'محادثة مخفية'); note(z, 72, E(t, 2.05, 2.4), 1, 'هل أنت مستيقظ؟'); RR(z, 'rgba(255,255,255,.6)', -30, 176, 60, 5, 3); });
  const k = ss(seg(t, -.35, 2.5)), d = lerp(330, 0, k); handB(x, 800 + d * .62 + 4 * Math.sin(t * 9), 1330 + d + 4 * Math.sin(t * 11), 1.42, -.52, .12 + .1 * Math.sin(t * 2.3), HK); } }, { em: (x, t) => glow(x, 570, 1030, 680, '140,220,245', .3) }];
const C1 = camK([[-1, 590, 1010, 1.34], [.2, 590, 1010, 1.32], [1.3, 550, 990, 1.06], [3.2, 560, 1010, 1.14]], .3);
// ---- the empty street in the rain: nobody, nothing singled out
const Q2 = { F: 860, hy: 860, ch: 2.6, far: 32, fog: [30, 68, 80], gr: [7, 24, 31], wall: [[9, 27, 34], [18, 46, 55]], dark: [7, 24, 31], amber: [150, 205, 222], ice: [120, 190, 210], lit: .06, cold: .1, seed: 77, n: 7, lamps: 0, cars: 1, cc: [[24, 58, 68], [52, 78, 84], [16, 38, 46]], lc: '190,225,235' };
const SKT = skyP([[0, '#010508'], [.5, '#06202a'], [1, '#1a4450']], { h: 1300, cl: [10, '70,130,145', .12, 40, 760], seed: 12 });
const S2 = [SKT, { fn: (x, t) => { road(x, t, (t - 2.6) * 1.5, Q2); for (let i = 0; i < 26; i++) { const u = (t * 1.1 + hsh(i * 3)) % 1, q = hsh(i * 7), Y = 1080 + 800 * q * q; ringW(x, -60 + 1200 * hsh(i * 11), Y, (16 + 60 * q) * u, .4 * (1 - u), .24, '180,228,240', 3); } // a loose bag of leaves in the wind
  for (let i = 0; i < 9; i++) { const X = ((hsh(i) * 1500 + t * (260 + 120 * hsh(i * 3))) % 1500) - 200; AT(x, X, 1390 + 300 * hsh(i * 5) - 40 * Math.abs(Math.sin(t * 3 + i)), 1, t * 4 + i, y => SM(y, '#2f5a62', [[-20, 0], [0, -9], [22, 0], [0, 9]])); } } }, { p: 1.15, fn: (x, t) => { fogB(x, t, 7, -500, 2100, 950, 420, '80,140,155', .2, 90, 4); rainB(x, t, 110, -400, -300, 1900, 2500, -.22, '175,222,235', .3); } }];
const C2 = camK([[2.6, 540, 1040, 1.2], [5.6, 540, 1000, 1.04]], .4);
// ---- the unlocked door of a glowing night place
const doorP = plate(1900, 2600, -410, -350, 1, x => { x.fillStyle = vgradX(x, -410, 1490, ['#0a1e25', '#163640', '#0a1c22']); x.fillRect(-410, -350, 1900, 2600); const r = rng(7); for (let j = 0; j < 40; j++) for (let i = 0; i < 16; i++) { RR(x, `rgba(${r() < .5 ? '3,12,16' : '110,170,185'},${.04 + .09 * r()})`, -410 + i * 124 + (j % 2) * 60, -350 + j * 66, 117, 60, 3); }
  RR(x, '#040d11', 90, 400, 760, 1900, 8); RR(x, '#2c5560', 108, 418, 724, 1900, 5); CL(x, 126, 436, 84, 1900, 0, y => { y.fillStyle = vgradX(y, 126, 210, ['#d6f5ff', '#7fc9df']); y.fillRect(126, 436, 84, 1900); }); // the open gap
  x.fillStyle = vgradX(x, 210, 820, ['#1c414b', '#12303a', '#0c242c']); x.fillRect(210, 436, 610, 1900); RR(x, 'rgba(214,245,255,.75)', 206, 436, 7, 1900); RR(x, '#06151a', 306, 540, 420, 560, 210); CL(x, 322, 556, 388, 528, 194, y => { y.fillStyle = vgrad(y, 556, 1084, [[0, '#a9e4f5'], [1, '#3b8299']]); y.fillRect(300, 540, 430, 560); [[380, 900, 60], [500, 860, 74], [630, 910, 64]].forEach(([X, Y, R]) => { OV(y, 'rgba(10,48,60,.5)', X, Y, R * .7, R * .8); SM(y, 'rgba(10,48,60,.5)', [[X - R * 1.5, 1100], [X - R, Y + R * .9], [X, Y + R * .6], [X + R, Y + R * .9], [X + R * 1.5, 1100]]); }); for (let i = 0; i < 9; i++) LN(y, 'rgba(235,252,255,.18)', 12, [[300 + i * 60, 540], [240 + i * 60, 1100]]); }); RR(x, '#16353f', 210, 1290, 610, 8); RR(x, '#16353f', 210, 1720, 610, 8); });
const S3 = [doorP, { fn: (x, t) => { // handle bar, sign
  RR(x, 'rgba(0,6,10,.5)', 318, 1180, 34, 500, 17); RR(x, vgradX(x, 290, 330, ['#d8f2fa', '#6f9ba8', '#25444d']), 290, 1160, 38, 500, 18); [1220, 1600].forEach(v => RR(x, '#4b7480', 280, v, 58, 24, 8)); const f = .86 + .14 * Math.sin(t * 17) * Math.sin(t * 5.3); AT(x, 908, 640, .6, 0, y => { RR(y, '#06151a', -92, -60, 184, 120, 18); y.strokeStyle = `rgba(160,232,250,${f})`; y.lineWidth = 6; y.beginPath(); y.roundRect(-82, -50, 164, 100, 14); y.stroke(); TXA(y, 'مفتوح', 0, -4, 56, `rgba(205,246,255,${f})`); });
  const R = ss(seg(t, 5.0, 5.7)), c = ss(seg(t, 5.75, 6.5)), bk = ss(seg(t, 6.35, 7.7)), tr_ = (1 - bk) * (2 + 5 * sh2(t, 5.6, 5.8, 6.2, 6.6)); const X = lerp(610, 490, R) + 560 * bk, Y = lerp(1560, 1470, R) + 420 * bk; handB(x, X + tr_ * Math.sin(t * 43), Y + tr_ * Math.cos(t * 37), 1.5, -.62 + .12 * bk, lerp(.06, 1, c), HK); } }, { em: (x, t) => { glow(x, 168, 1200, 520, '150,225,248', .32); glow(x, 516, 820, 420, '150,225,248', .22); glow(x, 908, 640, 180, '150,225,248', .2); } }, { p: 1.25, fn: (x, t) => { rainB(x, t, 60, -300, -200, 1700, 2400, -.12, '180,225,238', .3); } }];
const C3 = camK([[5, 500, 990, 1.15], [6.2, 500, 1000, 1.11], [7.9, 550, 985, 1.0]], .35);
// ---- his own corridor, walking away
const CF = 940, CHY = 830, CP = (X, Y, z) => [560 + CF * X / z, CHY + (1.65 - Y) * CF / z], cfg = (c, z) => `rgb(${mixc(c, [5, 18, 24], clamp((z - 1) / 15))})`;
function corr(x, t, zc) { const N = .75, Z = 19, q = (c, P) => PG(x, c, P); x.fillStyle = '#051218'; x.fillRect(-500, -500, 2200, 3000);
  const V = (X0, Y0, X1, Y1, ca) => { const g = vgrad(x, 0, 1, [[0, '#000'], [1, '#000']]); return 0; };
  const fl = vgrad(x, CHY, 1900, [[0, '#06171d'], [.35, '#12323b'], [1, '#0a2028']]); q(fl, [CP(-1.7, 0, N), CP(-1.7, 0, Z), CP(1.7, 0, Z), CP(1.7, 0, N)]); q(vgrad(x, -300, CHY, [[0, '#0c232a'], [1, '#051218']]), [CP(-1.7, 3.1, N), CP(-1.7, 3.1, Z), CP(1.7, 3.1, Z), CP(1.7, 3.1, N)]);
  [-1, 1].forEach(s => { const a = CP(s * 1.7, 3.1, N), b = CP(s * 1.7, 3.1, Z), c = CP(s * 1.7, 0, Z), d = CP(s * 1.7, 0, N); x.fillStyle = vgradX(x, s < 0 ? -500 : 1620, b[0], ['#1f4a55', '#153842', '#071a20']); poly(x, [a, b, c, d]); x.fill(); PG(x, 'rgba(3,14,18,.4)', [CP(s * 1.7, 1.1, N), CP(s * 1.7, 1.1, Z), c, d]); LN(x, 'rgba(150,215,230,.22)', 4, [CP(s * 1.7, 1.1, N), CP(s * 1.7, 1.1, Z)]); });
  for (let i = 12; i >= 0; i--) { const z = i * 1.5 - (zc % 1.5) + .4; if (z > N) LN(x, `rgba(2,10,14,${.5 * clamp(3 / z)})`, Math.max(1, 9 / z), [CP(-1.7, 0, z), CP(1.7, 0, z)]); } [-.57, .57].forEach(X => LN(x, 'rgba(2,10,14,.35)', 3, [CP(X, 0, N), CP(X, 0, Z)]));
  const e = CP(-.7, 2.3, Z), e2 = CP(.7, 0, Z); RR(x, '#1a3e48', e[0], e[1], e2[0] - e[0], e2[1] - e[1]); RR(x, '#0a2028', (e[0] + e2[0]) / 2 - 1, e[1], 2, e2[1] - e[1]);
  for (let i = 6; i >= 0; i--) [-1, 1].forEach(s => { const z = 2.1 + i * 3.1 + (s > 0 ? 1.2 : 0) - zc, a = Math.max(N, z - .55), b = z + .55; if (b < N + .1) return; const Q = (o, h) => [CP(s * 1.69, 0, a), CP(s * 1.69, h, a), CP(s * 1.69, h, b), CP(s * 1.69, 0, b)]; if (z + .68 > N) PG(x, cfg([10, 30, 38], z), [CP(s * 1.69, 0, Math.max(N, z - .68)), CP(s * 1.69, 2.34, Math.max(N, z - .68)), CP(s * 1.69, 2.34, z + .68), CP(s * 1.69, 0, z + .68)]); PG(x, cfg([48, 88, 98], z), Q(0, 2.22)); if (z - .4 > N) { PG(x, cfg([34, 68, 78], z), [CP(s * 1.68, 1.25, z - .38), CP(s * 1.68, 2.05, z - .38), CP(s * 1.68, 2.05, z + .38), CP(s * 1.68, 1.25, z + .38)]); PG(x, cfg([34, 68, 78], z), [CP(s * 1.68, .2, z - .38), CP(s * 1.68, 1.0, z - .38), CP(s * 1.68, 1.0, z + .38), CP(s * 1.68, .2, z + .38)]); const k = CP(s * 1.64, 1.1, z + .42); OV(x, cfg([170, 210, 220], z), k[0], k[1], 30 / z, 34 / z); const m = CP(s * 1.2, 0, z); }
    const zl = z + 1.5; if (zl > 1.2) { const p = CP(s * 1.62, 2.15, zl), u = 1 / zl; add(x, () => glowAt(x, p[0], p[1], 520 * u, '150,215,235', .3)); RR(x, `rgba(200,240,250,${clamp(1.1 - zl / 20)})`, p[0] - 26 * u, p[1] - 70 * u, 52 * u, 140 * u, 14 * u); } }); }
const S4 = [{ fn: (x, t) => { const s = t - 7.4, zc = .75 * s, z = 2.05 + .32 * s; corr(x, t, zc); const p = CP(-.12 + .03 * Math.sin(t), 0, z), h = 1.78 * CF / z; x.fillStyle = vgrad(x, p[1], p[1] + 200, [[0, 'rgba(150,215,235,.12)'], [1, 'rgba(150,215,235,0)']]); x.fillRect(p[0] - 90, p[1], 180, 200); bkW(x, p[0], p[1], h, s * 1.05 / 1.78 + .1, 'tk', TN(-1), { pose: { up: -.1 } }); } }];
const C4 = camK([[7.3, 530, 1080, 1.16], [10.4, 545, 1000, 1.04]], .4);
// ---- his own door: key, small hall, the family's shoes
const DX = 400, DY = 560, DW = 520, DH = 1060;
const ownP = plate(1900, 2600, -410, -350, 1, x => { x.fillStyle = vgradX(x, -410, 1490, ['#0c242b', '#193e48', '#0e282f']); x.fillRect(-410, -350, 1900, 2000); const r = rng(8); for (let i = 0; i < 60; i++) OV(x, r() < .5 ? 'rgba(3,12,16,.07)' : 'rgba(130,190,205,.03)', -410 + r() * 1900, -350 + r() * 1900, 60 + r() * 150, 50 + r() * 90); RR(x, 'rgba(3,14,18,.35)', -410, 1180, 1900, 470); RR(x, 'rgba(150,215,230,.2)', -410, 1176, 1900, 5); x.fillStyle = vgrad(x, 1620, 2250, [[0, '#1a3f49'], [1, '#040f13']]); x.fillRect(-410, 1620, 1900, 700); for (let i = 0; i < 12; i++) LN(x, 'rgba(2,10,14,.4)', 4, [[-410 + i * 170, 1622], [-800 + i * 240, 2250]]); RR(x, '#08191e', DX - 40, DY - 40, DW + 80, DH + 62, 6); RR(x, '#2c5863', DX - 26, DY - 26, DW + 52, DH + 46, 5);
  // inside hall, always the same light
  CL(x, DX, DY, DW, DH + 20, 0, y => { y.fillStyle = vgrad(y, DY, DY + DH, [[0, '#0d2931'], [1, '#1b434d']]); y.fillRect(DX, DY, DW, DH + 20); RR(y, '#0c242b', DX, DY + 880, DW, 200); y.fillStyle = vgrad(y, DY + 880, DY + DH + 20, [[0, '#15343d'], [1, '#0c242b']]); y.fillRect(DX, DY + 880, DW, 200); RR(y, '#3c6a75', DX + 300, DY + 210, 130, 160, 4); RR(y, '#1d444e', DX + 312, DY + 222, 106, 136, 2); RR(y, '#3b3a40', DX + 270, DY + 690, 210, 16, 4); RR(y, '#2c2e34', DX + 290, DY + 706, 14, 180); RR(y, '#2c2e34', DX + 446, DY + 706, 14, 180); glowAt(y, DX + 420, DY + 620, 260, '255,206,150', .34); PG(y, '#e8c498', [[DX + 396, DY + 580], [DX + 444, DY + 580], [DX + 462, DY + 636], [DX + 378, DY + 636]]); RR(y, '#5a5a5c', DX + 415, DY + 636, 10, 54); [[DX + 200, 50], [DX + 290, 36], [DX + 360, 26]].forEach(([X, w], n) => { [0, 1].forEach(k => OV(y, ['#54808c', '#8ab0ba', '#b0909a'][n], X + k * w * 1.1, DY + 960 + n * 6, w * .48, w * .34)); }); });
  RR(x, '#16353e', 180, 820, 110, 76, 8); TXA(x, '١٢', 235, 856, 52, '#b6e4f0'); RR(x, '#16353e', 205, 950, 60, 90, 10); OV(x, '#9fd3e2', 235, 990, 12); });
const S5 = [ownP, { fn: (x, t) => { const o = ss(seg(t, 9.95, 11.2)), c = lerp(1, .2, o), w = DW * c, sk = 60 * o; x.save(); // door hinged on the left, opening inwards
  PG(x, 'rgba(0,6,10,.35)', [[DX + w, DY], [DX + w + 60 * o, DY], [DX + w + 60 * o, DY + DH], [DX + w, DY + DH + 20 - sk * .3]]); const P = (u, v) => [DX + w * u, lerp(DY + sk * u * .8, DY + DH + 20 - sk * u, v)], Qd = (cl, a, b, d, e) => PG(x, cl, [P(a, b), P(d, b), P(d, e), P(a, e)]); Qd(vgradX(x, DX, DX + w, ['#2b5964', '#3c717e']), 0, 0, 1, 1); [[.1, .06, .9, .3], [.1, .36, .9, .48], [.1, .56, .9, .94]].forEach(q => { Qd('#1c434d', q[0], q[1], q[2], q[3]); LN(x, 'rgba(170,225,240,.25)', 4, [P(q[0], q[1]), P(q[2], q[1])]); }); LN(x, 'rgba(190,235,248,.5)', 5, [P(1, 0), P(1, 1)]); const k = P(.92, .52); OV(x, '#cdeaf2', k[0], k[1], 17 * (.4 + .6 * c), 20); x.restore();
  // mat and him, to the left of the opening
  PG(x, '#244f5a', [[DX - 10, 1650], [DX + DW + 10, 1650], [DX + DW + 70, 1760], [DX - 70, 1760]]); x.strokeStyle = 'rgba(170,220,235,.35)'; x.lineWidth = 4; x.beginPath(); x.moveTo(DX + 10, 1664); x.lineTo(DX + DW - 10, 1664); x.lineTo(DX + DW + 36, 1746); x.lineTo(DX - 36, 1746); x.closePath(); x.stroke(); const a = ss(seg(t, 9.2, 9.8)), g = ss(seg(t, 10.7, 12.6)), h = lerp(1010, 905, g), X = lerp(560, 600, g), Y = lerp(1790, 1690, g); bkW(x, X, Y, h, .15 + g * .9, 'tk', TN(-1), { mv: sh2(t, 10.6, 11, 12.4, 13), pose: { la: [.13, .1], ra: [lerp(.16, .62, a * (1 - ss(seg(t, 10.05, 10.75)))), lerp(.1, .55, a * (1 - ss(seg(t, 10.05, 10.75))))] } }); } }, { p: 1.3, fn: x => { RR(x, '#020a0d', -360, -400, 240, 2900); RR(x, '#020a0d', 1180, -400, 240, 2900); } }];
const C5 = camK([[9.4, 590, 1180, 1.24], [12.2, 580, 1120, 1.06]], .4);
const SHOTS = [[0, 2.95, S1, t => shakeC(C1(t), 4 * bz(t) * (1 - seg(t, .8, 1.2)), t)], [2.6, 5.4, S2, C2], [5.05, 7.75, S3, C3], [7.4, 9.75, S4, C4], [9.4, DUR + 1, S5, C5]];
EMFIX(SHOTS);
const heat = t => lerp(.16, .55, E(t, -.4, 2.6)) + .4 * E(t, 2.8, 5.6) - .87 * E(t, 5.75, 7.7) + .012 * Math.sin(t * 9);
const GRADES = [...GR, (g, t) => { if (NOSUB) return; const a = 1 - E(t, 8.2, 8.7); if (a <= 0) return; const X = 62, Y = 462, w = 74, h = 440, k = clamp(heat(t)); g.save(); g.globalAlpha = a; RR(g, 'rgba(3,14,18,.88)', X - 16, Y - 16, w + 32, h + 108, 26); g.strokeStyle = 'rgba(160,225,242,.5)'; g.lineWidth = 3; g.beginPath(); g.roundRect(X - 16, Y - 16, w + 32, h + 108, 26); g.stroke(); RR(g, '#0c2830', X + 10, Y, w - 20, h, 26); CL(g, X + 10, Y, w - 20, h, 26, y => { const top = Y + h * (1 - k); y.fillStyle = vgrad(y, Y, Y + h, [[0, '#ecfbff'], [.35, '#8fdcf2'], [1, '#1f6a80']]); y.beginPath(); y.moveTo(X, Y + h); for (let i = 0; i <= 10; i++) y.lineTo(X + i * w / 10, top + 5 * Math.sin(i * .9 + t * 6)); y.lineTo(X + w, Y + h); y.fill(); }); for (let i = 1; i < 8; i++) LN(g, 'rgba(200,240,250,.45)', 3, [[X + 14, Y + i * h / 8], [X + (i % 2 ? 24 : 34), Y + i * h / 8]]); TXA(g, 'الهوى', X + w / 2, Y + h + 42, 42, '#e6f8ff'); g.restore(); }];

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
