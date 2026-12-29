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
const DUR = 55.2, NOFADE = true;
const HOOK = '', HOOK_END = 0, BIG = ['', -9, -9];
const CAP_Y = 250, CREDIT = '', SRC = '';
const CUES = [[0, 4.06, "يَسْتَخْفُونَ مِنَ النَّاسِ", 1, [["يَسْتَخْفُونَ", 0.05, 1.25], ["مِنَ", 1.25, 1.5], ["النَّاسِ", 1.5, 4.14]]], [4.08, 9.55, "وَلَا يَسْتَخْفُونَ مِنَ اللَّهِ", 1, [["وَلَا", 4.14, 4.6], ["يَسْتَخْفُونَ", 4.6, 6.1], ["مِنَ", 6.1, 6.4], ["اللَّهِ", 6.4, 9.1]]], [11.09, 14.07, "وَهُوَ مَعَهُمْ إِذْ يُبَيِّتُونَ", 1, [["وَهُوَ", 11.15, 11.55], ["مَعَهُمْ", 11.55, 12.32], ["إِذْ", 12.32, 12.88], ["يُبَيِّتُونَ", 12.88, 14.15]]], [14.09, 18.95, "مَا لَا يَرْضَىٰ مِنَ الْقَوْلِ", 1, [["مَا", 14.15, 14.64], ["لَا", 14.64, 15.12], ["يَرْضَىٰ", 15.12, 16.12], ["مِنَ", 16.12, 16.44], ["الْقَوْلِ", 16.44, 18.5]]], [19.94, 25.85, "وَكَانَ اللَّهُ بِمَا يَعْمَلُونَ مُحِيطًا", 1, [["وَكَانَ", 20.0, 20.4], ["اللَّهُ", 20.4, 21.17], ["بِمَا", 21.17, 22.07], ["يَعْمَلُونَ", 22.07, 23.66], ["مُحِيطًا", 23.66, 25.4]]], [27.34, 34.52, "هَٰأَنتُمْ هَٰؤُلَاءِ", 1, [["هَٰأَنتُمْ", 27.4, 31.05], ["هَٰؤُلَاءِ", 31.1, 34.6]]], [34.54, 40.35, "جَٰدَلْتُمْ عَنْهُمْ فِي الْحَيَوٰةِ الدُّنْيَا", 1, [["جَٰدَلْتُمْ", 34.6, 36.2], ["عَنْهُمْ", 36.2, 36.99], ["فِي", 36.99, 37.36], ["الْحَيَوٰةِ", 37.36, 38.3], ["الدُّنْيَا", 38.3, 39.9]]], [41.64, 45.17, "فَمَن يُجَٰدِلُ اللَّهَ عَنْهُمْ", 1, [["فَمَن", 41.7, 42.1], ["يُجَٰدِلُ", 42.1, 43.6], ["اللَّهَ", 43.6, 44.1], ["عَنْهُمْ", 44.1, 45.25]]], [45.19, 47.54, "يَوْمَ الْقِيَٰمَةِ", 1, [["يَوْمَ", 45.25, 46.1], ["الْقِيَٰمَةِ", 46.1, 47.6]]], [47.56, 54.55, "أَم مَّن يَكُونُ عَلَيْهِمْ وَكِيلًا", 1, [["أَم", 47.62, 48.43], ["مَّن", 48.43, 49.3], ["يَكُونُ", 49.3, 51.28], ["عَلَيْهِمْ", 51.28, 52.5], ["وَكِيلًا", 52.5, 54.1]]]];
const ENG = [[0, 4.06, "They hide from people,"], [4.08, 9.55, "but they do not hide from Allah,"], [11.09, 14.07, "and He is with them when, by night, they plan"], [14.09, 18.95, "words that He does not accept."], [19.94, 25.85, "Allah encompasses all that they do."], [27.34, 34.52, "Here you are:"], [34.54, 40.35, "you argued for them in this life,"], [41.64, 45.17, "but who will argue with Allah for them"], [45.19, 47.54, "on the Day of Resurrection,"], [47.56, 54.55, "or who will be their defender?"]];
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
const flip = k => { const v = Math.cos(3.1416 * k); return Math.abs(v) < .1 ? (v < 0 ? -.1 : .1) : v; };
// An-Nisa 108-109: behind one curtain, another
const CC = [['#1f6a70', '#0f3a42'], ['#8a3f52', '#4a1c2c'], ['#b07a34', '#5c3a16'], ['#3f4f86', '#1c2548'], ['#5f7a4a', '#2c3c24'], ['#6a4a78', '#30203c']];
// a hanging curtain from xa to xb (gathers when narrow)
const curt = (x, xa, xb, y0, y1, c, t, i = 0, amp = 1) => { const n = 11, w = (xb - xa) / n; if (Math.abs(w) < 1) return; for (let k = 0; k < n; k++) { const X = xa + k * w, s = 9 * Math.sin(t * 1.6 + k * .9 + i) * amp, g = x.createLinearGradient(X, 0, X + w, 0); g.addColorStop(0, c[1]); g.addColorStop(.45, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.beginPath(); x.moveTo(X, y0); x.lineTo(X + w + 1, y0); x.quadraticCurveTo(X + w + s * .4, (y0 + y1) / 2, X + w + s + 1, y1); x.quadraticCurveTo(X + w / 2 + s, y1 + 22, X + s, y1); x.quadraticCurveTo(X + s * .4, (y0 + y1) / 2, X, y0); x.fill(); } x.fillStyle = 'rgba(232,196,120,.65)'; x.fillRect(Math.min(xa, xb), y1 - 40, Math.abs(xb - xa), 8); };
const rod = (x, xa, xb, y) => { box(x, xa, y - 9, xb - xa, 18, 9, '#c9a04c'); x.fillStyle = 'rgba(255,240,200,.4)'; x.fillRect(xa, y - 7, xb - xa, 4); };
const SQ = plate(2300, 2400, -610, -240, 1, x => { x.fillStyle = vgrad(x, -240, 1200, [[0, '#5a92b0'], [.6, '#b8d4d0'], [1, '#f2e2b8']]); x.fillRect(-610, -240, 2300, 1700); for (let i = 0; i < 9; i++) { const X = -600 + i * 262, h = 420 + 260 * hsh(i * 3); x.fillStyle = vgrad(x, 1300 - h, 1300, [[0, ['#e8d0a6', '#dcbc90', '#efdcc0'][i % 3]], [1, '#b08860']]); x.fillRect(X, 1300 - h, 250, h); box(x, X - 8, 1300 - h - 14, 266, 20, 4, '#9a6a48'); for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { box(x, X + 40 + c * 110, 1300 - h + 70 + r * 170, 58, 90, 26, '#5a4a44'); } } x.fillStyle = vgrad(x, 1290, 2200, [[0, '#dcc096'], [1, '#8f6c48']]); x.fillRect(-610, 1290, 2300, 1000); for (let j = 0; j < 10; j++) for (let i = -10; i < 11; i++) { const w = 90 + 26 * j; x.fillStyle = `rgba(110,72,40,${.04 + .07 * hsh(i * 3 + j * 7)})`; x.beginPath(); x.roundRect(540 + (i + (j % 2) * .5) * w, 1298 + j * j * 6 + j * 10, w - 8, 12 + 9 * j, 7); x.fill(); } });
const COL = [{ robe: '#efe9dc', far: '#cfc6b4', head: '#f8f4ea' }, { robe: '#b9cdc6', far: '#93aaa2', head: '#f4f0e6' }, { robe: '#d9c39a', far: '#b59f78', head: '#f8f4ea' }, { robe: '#b4b0cc', far: '#8f8aa8', head: '#f4f0e6' }];
const sackS = (x, X, Y, s, a = 1) => { x.save(); x.globalAlpha *= a; x.translate(X, Y); x.scale(s, s); x.fillStyle = '#8a6a42'; x.beginPath(); x.moveTo(-62, 0); x.quadraticCurveTo(-84, -80, -20, -124); x.lineTo(20, -124); x.quadraticCurveTo(84, -80, 62, 0); x.closePath(); x.fill(); x.fillStyle = '#a4835a'; poly(x, [[-20, -122], [-34, -156], [34, -156], [20, -122]]); line(x, [[-20, -122], [20, -122]], '#d9b46c', 8); line(x, [[-30, -80], [-36, -20]], 'rgba(60,36,16,.4)', 5); line(x, [[22, -90], [30, -26]], 'rgba(60,36,16,.4)', 5); x.restore(); };
const crowd = (x, t, n = 6) => { for (let i = 0; i < n; i++) { const w = Math.sin(t * 5 + i * 2), X = ((i * 330 + t * (i % 2 ? 60 : -50)) % 1900 + 1900) % 1900 - 400; hero(x, { x: X, y: 1430 + 26 * (i % 3), h: 470 + 30 * (i % 3), face: i % 2 ? 1 : -1, pose: { pal: COL[i % 4], stride: .09, phase: (i % 2 ? t * 60 : t * 50) / (2 * .09 * 480) * 3.14 + i, na: [.2 + .15 * w, .3], fa: [.2 - .15 * w, .3] }, lit: LIT.day, shadow: { a: .28, sk: .7, sy: .2, blur: 6 } }); } };
const HOOK32 = [SQ, { fn: (x, t) => crowd(x, t) }, { fn: (x, t) => { const k = E(t, -.42, .62), xe = lerp(1250, -260, k); rod(x, -500, 1600, 520); curt(x, xe, 1500, 520, 1800, CC[0], t * (1 + 4 * (1 - k)), 0, 1 + 5 * sh2(t, .1, .3, .6, 1.3)); const b = E(t, .75, 1.3); grip(x, xe + 14 + 60 * b, 1060 + 400 * b, .32, 1.5, '#cdbfa6', '#c08a5c'); if (t > .8) { const a = E(t, .8, 1.5); x.save(); x.globalAlpha = a; const f = { x: 470, y: 1700, h: 820, face: 1, pose: { bend: .12, nod: .16 + .05 * Math.sin(t * 6), na: [.75, 1.55], fa: [.6, 1.6] } }; hero(x, { ...f, a, lit: LIT.cold, shadow: { ...SH, a: .4 * a } }); const h = handS(f); sackS(x, h[0] + 10, h[1] + 100, 1.35); x.restore(); } } }];
// ---- deeper: every curtain opens on another
const HALL32 = { p: 1, fn: x => { x.fillStyle = vgrad(x, -240, 2200, [[0, '#141826'], [.65, '#2a2c40'], [1, '#101220']]); x.fillRect(-900, -500, 3000, 3200); } };
const openT = i => 4.35 + i * .82;
const DEEP = [HALL32, { fn: (x, t) => { for (let i = 5; i >= 0; i--) { const T = openT(i), z = Math.exp((t - T) * .95 - .12), o = E(t, T - .18, T + .5); if (z > 7 || z < .12) continue; x.save(); x.translate(540, 1080); x.scale(z, z); x.globalAlpha = 1 - E(z, 4, 6.6); const W0 = 900, y0 = -880, y1 = 700; if (i < 5) { curt(x, -W0, lerp(8, -W0 + 170, o), y0, y1, CC[(i + 1) % 6], t, i); curt(x, lerp(-8, W0 - 170, o), W0, y0, y1, CC[(i + 1) % 6], t, i + 3); } else curt(x, -W0, W0, y0, y1, CC[0], t, i); rod(x, -W0, W0, y0); x.restore(); } const w = Math.sin(t * 7), f = { x: 520 + 5 * w, y: 1720 - 6 * Math.abs(w), h: 760, view: 'back', pose: { la: [lerp(.3, 1.15, .5 + .5 * Math.sin((t - 4.35) / .82 * 6.28)), .35], ra: [.45, .3] } }; hero(x, { ...f, lit: LIT.cold, shadow: { a: .4, sk: .2, sy: .14, blur: 8 } }); sackS(x, 520 + .29 * 760 * .62 + 5 * w, 1420 - 6 * Math.abs(w), 1.0); } }, { em: (x, t) => motes(x, t, 40, 5, 0, 400, 1080, 1300, '190,204,240', .4) }];
// ---- by night they plan
const RM = plate(2000, 2400, -460, -240, 1, x => { x.fillStyle = vgrad(x, -240, 1360, [[0, '#17162a'], [1, '#3d3346']]); x.fillRect(-460, -240, 2000, 1640); for (let i = 0; i < 60; i++) ell(x, -460 + 2000 * hsh(i), 200 + 1100 * hsh(i * 3), 40 + 90 * hsh(i * 5), 16 + 40 * hsh(i * 7), i % 2 ? 'rgba(230,214,240,.03)' : 'rgba(0,0,10,.08)'); box(x, 430, 560, 220, 290, 6, '#0f0e1c'); x.fillStyle = vgrad(x, 575, 835, [[0, '#101c40'], [1, '#2f4a7a']]); x.fillRect(446, 576, 188, 258); starsOn(x, 22, 5, 446, 576, 188, 200); line(x, [[540, 576], [540, 834]], '#0f0e1c', 10); x.fillStyle = vgrad(x, 1360, 2160, [[0, '#5a3f38'], [1, '#1c1218']]); x.fillRect(-460, 1360, 2000, 900); for (let i = 0; i < 9; i++) x.fillRect(-460, 1360, 0, 0); for (let i = 0; i < 9; i++) line(x, [[-460, 1370 + i * i * 9 + i * 8], [1540, 1370 + i * i * 9 + i * 8]], 'rgba(16,8,12,.4)', 4); });
const cndl = (x, X, Y, t) => { box(x, X - 17, Y - 84, 34, 84, 5, '#efe4c8'); x.fillStyle = '#ffd98a'; x.beginPath(); x.moveTo(X - 11, Y - 88); x.quadraticCurveTo(X + 3 * Math.sin(t * 9), Y - 146 - 6 * Math.sin(t * 13), X + 11, Y - 88); x.fill(); ell(x, X, Y, 40, 9, '#8a6a34'); };
const LC = s => rimL([22, 18, 40], '255,190,110', .55, '120,130,190', .3, s, .46);
const PLOT = [RM, { fn: (x, t) => { for (let i = 0; i < 3; i++) { x.save(); x.globalAlpha = .3; const X = [200, 540, 880][i]; ell(x, X + 6 * Math.sin(t * 7 + i), 820 + 20 * Math.sin(t * 2.2 + i), 130, 190, '#07060f'); ell(x, X + 6 * Math.sin(t * 7 + i), 600 + 20 * Math.sin(t * 2.2 + i), 64, 76, '#07060f'); x.restore(); } const b = i => .5 + .5 * Math.sin(t * 2.6 + i * 2.1); hero(x, { x: 545, y: 1500, h: 560, face: 1, pose: { pal: COL[3], kneel: 1, bend: .12 + .08 * b(1), nod: .16, na: [lerp(.8, 1.1, b(1)), lerp(.6, 1.5, b(1))], fa: [.5, .8] }, lit: LC(-1), shadow: { a: 0 } }); box(x, 330, 1580, 430, 32, 10, '#6a4228'); [350, 715].forEach(X => box(x, X, 1606, 26, 90, 4, '#4a2c1c')); cndl(x, 545, 1582, t); hero(x, { x: 190, y: 1700, h: 740, face: 1, pose: { pal: COL[0], kneel: 1, bend: .22 + .08 * b(0), nod: .18, na: [lerp(.85, 1.2, b(0)), lerp(.7, .3, b(0))], fa: [.6, .8] }, lit: LC(1), shadow: SH }); hero(x, { x: 900, y: 1700, h: 740, face: -1, pose: { pal: COL[1], kneel: 1, bend: .22 + .08 * b(2), nod: .18, na: [lerp(.85, 1.2, b(2)), lerp(.7, .3, b(2))], fa: [.6, .8] }, lit: LC(-1), shadow: SH }); } }, { em: (x, t) => { glow(x, 545, 1460, 520, '255,180,96', .4 + .03 * Math.sin(t * 9)); motes(x, t, 24, 5, 0, 700, 1080, 900, '255,214,160', .35); } }];
// ---- a false paper is written, the thing goes under the floor
const softR = softOf([RM], 16);
const PAPER = [softL(softR, 1.4, -300), { fn: x => { x.fillStyle = vgrad(x, 900, 2100, [[0, '#6a4228'], [1, '#2a1812']]); x.fillRect(-900, 960, 3000, 1400); for (let i = 0; i < 8; i++) line(x, [[-900, 1010 + i * 120], [2100, 990 + i * 126]], 'rgba(30,14,10,.35)', 5); } }, { em: (x, t) => glow(x, 900, 1000, 620, '255,180,96', .34 + .02 * Math.sin(t * 9)) }, { fn: (x, t) => { cndl(x, 900, 1080, t); x.save(); x.translate(500, 1290); x.rotate(-.07); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(-300, -230, 640, 520); box(x, -320, -250, 640, 520, 6, '#efe2c0'); const p = seg(t, 14.4, 16.5) * 5, wr = []; for (let r = 0; r < 5; r++) { const u = clamp((p - r) / .8); if (u <= 0) break; const P = []; for (let q = 0; q <= 60 * u; q++) P.push([250 - q * 8.3, -170 + r * 84 + 15 * Math.sin(q * .9 + r) + 9 * Math.sin(q * .37 + r * 2)]); if (P.length > 1) line(x, P, '#2a2440', 8); wr[0] = P[P.length - 1]; } const e = (wr[0] || [250, -170]).slice(), ln = Math.min(4, Math.floor(p)), mv = ln < 4 ? E(p - ln, .8, 1) : 0; if (mv > 0) { e[0] = lerp(e[0], 250, mv); e[1] = lerp(e[1], -170 + (ln + 1) * 84 + 9 * Math.sin((ln + 1) * 2) + 15 * Math.sin(ln + 1), mv) - 50 * Math.sin(mv * 3.14); } const st = E(t, 16.4, 16.7); if (st > 0) { x.save(); x.translate(-170, 190); x.scale(lerp(1.6, 1, st), lerp(1.6, 1, st)); x.globalAlpha = st; ell(x, 0, 0, 62, 60, '#a8352c'); ell(x, 0, 0, 42, 40, '#c4564a'); x.restore(); } line(x, [[e[0], e[1]], [e[0] + 130, e[1] - 190]], '#3a2a20', 15); line(x, [[e[0], e[1]], [e[0] + 20, e[1] - 30]], '#c9a04c', 9); grip(x, e[0] + 96, e[1] - 116, -2.3 + 3.14 + .3 + 6.28 - 6.28, 1.05, '#cdbfa6', '#b98556', 1); x.restore(); } }];
const jug = (x, X, Y, s) => { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = vgrad(x, -150, 0, [[0, '#f0c868'], [1, '#a8762a']]); x.beginPath(); x.moveTo(-24, -150); x.lineTo(24, -150); x.quadraticCurveTo(20, -118, 50, -84); x.quadraticCurveTo(64, -20, 32, 0); x.lineTo(-32, 0); x.quadraticCurveTo(-64, -20, -50, -84); x.quadraticCurveTo(-20, -118, -24, -150); x.fill(); x.strokeStyle = '#a8762a'; x.lineWidth = 11; x.beginPath(); x.arc(52, -94, 27, -1.7, 1.5); x.stroke(); x.strokeStyle = '#2f7f86'; x.lineWidth = 9; x.beginPath(); x.moveTo(-54, -62); x.quadraticCurveTo(0, -46, 54, -62); x.stroke(); x.restore(); };
const floorB = (x, t, op, jd) => { for (let i = 0; i < 9; i++) { const X = -260 + i * 180; if (i === 4) { x.fillStyle = '#0b0810'; x.fillRect(X, 760, 176, 1500); continue; } x.fillStyle = vgrad(x, 760, 2200, [[0, ['#6a4632', '#5f3e2c', '#74503a'][i % 3]], [1, '#2a1a16']]); x.fillRect(X, 760, 176, 1500); for (let j = 0; j < 5; j++) line(x, [[X + 20 + 130 * hsh(i * 3 + j), 800 + 1200 * hsh(i + j * 5)], [X + 24 + 130 * hsh(i * 3 + j), 980 + 1200 * hsh(i + j * 5)]], 'rgba(30,14,10,.35)', 3); } x.save(); x.beginPath(); x.rect(460, 1000, 176, 520); x.clip(); jug(x, 548, 1440 + jd, 1.25); x.fillStyle = 'rgba(6,4,14,.35)'; x.fillRect(460, 1000, 176, 520); x.restore(); [[760, 1000], [1520, 2260]].forEach(q => { x.fillStyle = vgrad(x, 760, 2200, [[0, '#74503a'], [1, '#2a1a16']]); x.fillRect(460, q[0], 176, q[1] - q[0]); }); x.save(); x.translate(548 + 330 * op, 1260 - 60 * op); x.rotate(.5 * op); box(x, -88, -260, 176, 520, 4, '#7a543c'); x.fillStyle = 'rgba(255,210,150,.18)'; x.fillRect(-88, -260, 176, 6); for (let j = 0; j < 4; j++) line(x, [[-60 + 36 * j, -220], [-56 + 36 * j, 210]], 'rgba(30,14,10,.35)', 3); x.restore(); };
const HIDE = [softL(softR, 1.4, -420), { fn: (x, t) => { const op = 1 - E(t, 18.4, 19.1), jd = lerp(-640, 0, E(t, 17.0, 17.9)); if (t < 17.75) { floorB(x, t, op, 700); jug(x, 548, 1440 + jd * .9, 1.25 + .3 * (1 - E(t, 17, 17.9))); } else floorB(x, t, op, 0); const k = E(t, 17.7, 18.3); if (t < 18.4) grip(x, 548 + 500 * k + 40, 1330 + jd * .9 - 500 * k, -.95 + 3.14 + .3, 1.05, '#cdbfa6', '#b98556', -1); const p = E(t, 18.2, 18.7) * (1 - E(t, 19.3, 19.8)); if (p > 0) reach(x, lerp(-420, 330 + 330 * op * 0, p), 1500, -.25, 1.15, .6, '#cdbfa6', '#b98556'); const rg = E(t, 19.1, 19.75); if (rg > 0) { x.save(); x.beginPath(); x.rect(-300, 0, 300 + 1200 * rg, 2300); x.clip(); x.fillStyle = '#7a2f3a'; x.fillRect(120, 940, 860, 660); x.strokeStyle = '#e2c07a'; x.lineWidth = 12; x.strokeRect(150, 970, 800, 600); for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { x.fillStyle = (i + j) % 2 ? '#e2c07a' : '#2f6a6c'; const a = 220 + i * 110, b = 1050 + j * 110; poly(x, [[a - 34, b], [a, b - 34], [a + 34, b], [a, b + 34]]); } x.restore(); ell(x, -300 + 300 + 1200 * rg - 0, 1270, 0, 0, '#000'); if (rg < 1) box(x, 1200 * rg - 40, 930, 70, 680, 34, '#5a2030'); } } }, { em: (x, t) => { glow(x, 960, 900, 560, '255,180,96', .3); motes(x, t, 24, 5, 0, 700, 1080, 900, '255,214,160', .35); } }];
// ---- the curtains fall; an ordinary bare hall, mirrors, himself
const BARE = plate(2300, 2400, -610, -240, 1, x => { x.fillStyle = vgrad(x, -240, 1350, [[0, '#4a5866'], [1, '#93a09c']]); x.fillRect(-610, -240, 2300, 1640); for (let i = 0; i < 60; i++) ell(x, -610 + 2300 * hsh(i), 200 + 1100 * hsh(i * 3), 40 + 90 * hsh(i * 5), 16 + 40 * hsh(i * 7), i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(20,30,44,.05)'); x.fillStyle = '#5a666c'; x.fillRect(-610, 1330, 2300, 26); x.fillStyle = vgrad(x, 1350, 2160, [[0, '#7d8582'], [1, '#2f383e']]); x.fillRect(-610, 1350, 2300, 900); for (let i = -8; i < 9; i++) line(x, [[540 + i * 110, 1356], [540 + i * 330, 2160]], 'rgba(30,40,48,.3)', 4); for (let j = 0; j < 6; j++) line(x, [[-610, 1390 + j * j * 20 + j * 30], [1690, 1390 + j * j * 20 + j * 30]], 'rgba(30,40,48,.3)', 4); [[-20, 0], [380, 0], [780, 0]].forEach(q => { box(x, q[0], 660, 320, 640, 10, '#8a6a34'); x.fillStyle = vgrad(x, 680, 1280, [[0, '#6f8088'], [1, '#aebbb8']]); x.fillRect(q[0] + 20, 680, 280, 600); }); });
const FALLC = [BARE, { fn: (x, t) => { [-20, 380, 780].forEach((X, i) => { x.save(); x.beginPath(); x.rect(X + 20, 680, 280, 600); x.clip(); const f = { x: X + 160 + (i - 1) * -30, y: 1400, h: 560, face: i === 2 ? -1 : 1, view: i === 1 ? undefined : undefined, pose: { nod: .28, bend: .08, na: [.25, .4], fa: [.2, .3] } }; hero(x, { ...f, lit: LIT.grey, shadow: { a: 0 } }); x.fillStyle = 'rgba(190,206,210,.28)'; x.fillRect(X, 660, 320, 640); x.fillStyle = 'rgba(255,255,255,.12)'; poly(x, [[X + 40, 680], [X + 110, 680], [X + 60, 1280], [X + 20, 1280], [X + 20, 900]]); x.restore(); }); hero(x, { x: 540, y: 1730, h: 760, view: 'back', pose: { up: -.12 * E(t, 23, 24.6), la: [.14, .16], ra: [.14, .16] }, lit: LIT.grey, shadow: { a: .3, sk: .3, sy: .16, blur: 8 } }); [[-560, 200, 1, 20.5], [860, 1660, 3, 21.2], [120, 640, 4, 21.9], [460, 1020, 2, 22.6]].forEach((q, i) => { const u = Math.max(0, t - q[3]), d = 1500 * u * u, k = E(u, .5, 1.0); if (d < 1500) curt(x, q[0], q[1], 200 + d, 1820 + d * .4, CC[q[2]], t, i, 1 + 4 * E(u, 0, .4)); if (u < .02) rod(x, q[0], q[1], 200); if (k > 0) { const X = (q[0] + q[1]) / 2; x.save(); x.globalAlpha = k; for (let j = 0; j < 7; j++) ell(x, X + (j - 3) * 74, 1850 + 26 * Math.sin(j * 2.1) + (i % 2) * 40, 110, 42 + 14 * hsh(j + i), j % 2 ? CC[q[2]][0] : CC[q[2]][1]); x.restore(); } }); } }];
const MIRR = [{ fn: (x, t) => { x.fillStyle = vgrad(x, 0, 2000, [[0, '#4a5866'], [1, '#2f383e']]); x.fillRect(-900, -400, 3000, 3000); box(x, 60, 380, 960, 1500, 20, '#8a6a34'); box(x, 84, 404, 912, 1452, 10, '#b98f48'); x.save(); x.beginPath(); x.rect(116, 436, 848, 1390); x.clip(); x.fillStyle = vgrad(x, 436, 1826, [[0, '#6f8088'], [1, '#aebbb8']]); x.fillRect(116, 436, 848, 1390); const s = Math.sin(t * 1.1); hero(x, { x: 640, y: 2260, h: 1500, face: -1, pose: { nod: .3 + .02 * s, bend: .06, na: [lerp(.4, 1.1, E(t, 24.8, 26)), .45], fa: [.3, .4] }, lit: LIT.grey, shadow: { a: 0 } }); x.fillStyle = 'rgba(180,198,204,.3)'; x.fillRect(116, 436, 848, 1390); x.fillStyle = 'rgba(255,255,255,.12)'; poly(x, [[200, 436], [420, 436], [180, 1826], [116, 1826], [116, 900]]); x.restore(); const k = E(t, 24.8, 26); reach(x, lerp(-420, 170, k), lerp(1500, 1190, k), -.35, 1.35, 1, '#efe9dc', '#c08a5c'); } }];
// ---- his friends step in front of him and hold up a curtain
const STAND4 = [180, 420, 660, 900];
const accuser = (x, t, X, lit) => { const g = .5 + .5 * Math.sin(t * 4.6); hero(x, { x: X, y: 1770, h: 640, face: -1, pose: { pal: PAL_OLD, bend: .06 * g, na: [lerp(.9, 1.45, g), .2], fa: [.3, .4] }, lit, shadow: SH }); };
const SHIELD = [SQ, { fn: (x, t) => { crowd(x, t, 4); const f = { x: 500, y: 1640, h: 620, face: 1, pose: { nod: .3, bend: .1, na: [.6, 1.6], fa: [.5, 1.6] } }; hero(x, { ...f, lit: LIT.day, shadow: SH }); const h = handS(f); sackS(x, h[0], h[1] + 80, .8); STAND4.forEach((X, i) => { const T = 27.5 + i * 1.5, k = E(t, T, T + 1.2); if (t < T) return; const X0 = i < 2 ? -300 : 1400, w = Math.sin(t * 8) * (1 - k), g = .5 + .5 * Math.sin(t * 3.4 + i * 1.7); hero(x, { x: lerp(X0, X, k), y: 1750 + 12 * (i % 2), h: 690, view: 'back', pose: { pal: COL[(i + 1) % 4], la: [lerp(.14, .75, k) + .25 * g * k, lerp(.15, .8, k)], ra: [lerp(.14, .75, k) + .25 * (1 - g) * k, lerp(.15, .8, k)] }, lit: LIT.day, shadow: SH }); }); } }];
const HOLDC = [SQ, { fn: (x, t) => { crowd(x, t, 3); const up = E(t, 34.8, 35.9), sw = 6 * Math.sin(t * 2), Y0 = lerp(1500, 900, up) + sw; hero(x, { x: 520, y: 1600, h: 600, face: 1, pose: { nod: .3, bend: .1, na: [.6, 1.6], fa: [.5, 1.6] }, lit: LIT.day, shadow: { a: 0 } }); sackS(x, 610, 1500, .75); rod(x, 90, 990, Y0); curt(x, 100, 980, Y0, 1690, CC[1], t, 1, 1.2); [[70, 1], [1010, -1]].forEach((q, i) => { const f = { x: q[0], y: 1740, h: 740, face: q[1], pose: { pal: COL[1 + i], bend: .02, na: [lerp(.6, 2.15, up), lerp(.4, .15, up)], fa: [lerp(.5, 1.95, up), .2] } }; hero(x, { ...f, lit: LIT.day, shadow: SH }); }); const g = Math.sin(t * 5); [0, 1, 2].forEach(i => { const u = ((t - 35.6) * .55 + i / 3); if (u < 0) return; const v = u % 1, X = lerp(1240, 640, v), Y = lerp(1500 - 120 * i, 1250 + 60 * i, v) - 130 * Math.sin(v * 3.1); x.save(); x.translate(X, Y); x.rotate(-6 * v); box(x, -46, -32, 92, 64, 5, '#f6ecd2'); for (let j = 0; j < 3; j++) line(x, [[-32, -16 + j * 16], [30, -16 + j * 16]], 'rgba(60,60,100,.5)', 4); x.restore(); }); } }];
// ---- evening: they go, one by one, and the curtain drops
const DUSKT = { fn: (x, t) => { x.fillStyle = `rgba(44,40,96,${.42 + .14 * E(t, 41.6, 47)})`; x.fillRect(-900, -400, 3000, 2900); } };
const LEFT = [SQ, DUSKT, { fn: (x, t) => { const L = LIT.dusk; const dr = E(t, 43.5, 44.4); hero(x, { x: 520, y: 1640, h: 660, face: 1, pose: { nod: .26 + .1 * E(t, 45, 46.4), bend: .08, na: [lerp(.6, .16, E(t, 44.6, 45.6)), lerp(1.6, .2, E(t, 44.6, 45.6))], fa: [.3, .5] }, lit: L, shadow: SH }); sackS(x, 640, 1650, .85); const Y0 = lerp(906, 1690, dr * dr); if (dr < .98) curt(x, 100, 980, Y0, 1700 + 30 * dr, CC[1], t, 1, 1.2); else for (let j = 0; j < 9; j++) ell(x, 150 + j * 98, 1716 + 16 * Math.sin(j * 2), 92, 30, CC[1][j % 2]); x.save(); x.translate(540, Y0); x.rotate(.12 * sh2(t, 43.4, 43.9, 44.1, 44.5)); rod(x, -450, 450, 0); x.restore(); [[70, 1, 42.0, 1], [1010, -1, 43.0, 2]].forEach(q => { const k = seg(t, q[2], q[2] + 4.2), up = 1 - E(t, q[2] - .1, q[2] + .5), w = Math.sin(k * 26); hero(x, { x: q[0] - q[1] * 620 * k, y: 1740 - 90 * k, h: 740 - 120 * k, face: q[1] * flip(E(t, q[2] - .15, q[2] + .35)), pose: { pal: COL[q[3]], stride: .11 * E(t, q[2], q[2] + .4), phase: k * 12, na: [lerp(.2 + .2 * w, 2.15, up), lerp(.25, .15, up)], fa: [lerp(.2 - .2 * w, 1.95, up), .2] }, lit: L, shadow: SH }); }); for (let i = 0; i < 9; i++) { const u = (t * .3 + hsh(i)) % 1; x.save(); x.translate(-100 + 1300 * u, 1640 + 200 * hsh(i * 3) - 50 * Math.sin(u * 9)); x.rotate(t * 3 + i); box(x, -20, -14, 40, 28, 3, '#e6d9ba'); x.restore(); } } }];
// ---- he takes it out again and gives it back
const TAKE = [softL(softR, 1.4, -420), { fn: (x, t) => { const op = E(t, 47.7, 48.6), jd = -E(t, 49.4, 51) * 620; if (t < 49.4) floorB(x, t, op, 0); else { floorB(x, t, 1, 900); jug(x, 548, 1440 + jd, 1.25 - jd / 2400); } const g = E(t, 48.7, 49.3); if (g > 0) { reach(x, lerp(-300, 330, g), 1400 + jd * 1.0 + 300 * (1 - g), -.12, 1.15, .45, '#cdbfa6', '#b98556'); } } }, { em: (x, t) => motes(x, t, 30, 5, 0, 700, 1080, 900, '200,214,240', .4) }];
const DWN = skyPl([[0, '#3a5480'], [.5, '#93a4bc'], [.8, '#f0cfa8'], [1, '#f0b48c']], { clouds: [{ n: 8, seed: 6, y: 420, h: 300, col: '255,230,210', a: .12 }] });
const OWNR = plate(2300, 2200, -610, 100, 1, x => { x.fillStyle = vgrad(x, 500, 1390, [[0, '#b0a4a0'], [1, '#7f7880']]); x.fillRect(480, 520, 1210, 870); box(x, 460, 496, 1240, 34, 5, '#8a6a5a'); x.fillStyle = '#93a08c'; x.beginPath(); x.moveTo(-610, 1390); x.lineTo(-610, 1160); x.quadraticCurveTo(0, 1030, 480, 1150); x.lineTo(480, 1390); x.fill(); tree(x, 60, 1330, 420, 17, '#4a3a38', '#5a7a5a', '#7d9a70', 1.2); box(x, 640, 800, 330, 590, 8, '#5a4038'); x.fillStyle = '#3f7278'; x.fillRect(664, 824, 282, 566); x.fillStyle = 'rgba(10,30,40,.3)'; [[690, 860], [820, 860], [690, 1120], [820, 1120]].forEach(q => x.fillRect(q[0], q[1], 100, 220)); ell(x, 920, 1110, 13, 13, '#e2b65c'); x.strokeStyle = '#e2b65c'; x.lineWidth = 9; x.beginPath(); x.arc(805, 1000, 30, 0, 6.3); x.stroke(); box(x, 600, 1384, 410, 34, 5, '#a89c9c'); x.fillStyle = vgrad(x, 1410, 2200, [[0, '#a89a90'], [1, '#4a4450']]); x.fillRect(-610, 1412, 2300, 900); for (let j = 0; j < 9; j++) for (let i = -9; i < 10; i++) { const w = 100 + 28 * j; x.fillStyle = `rgba(50,40,60,${.04 + .06 * hsh(i * 3 + j * 7)})`; x.beginPath(); x.roundRect(540 + (i + (j % 2) * .5) * w, 1420 + j * j * 7 + j * 10, w - 8, 14 + 9 * j, 7); x.fill(); } });
const GIVE32 = [DWN, OWNR, { fn: (x, t) => { const k = E(t, 50.9, 52.3), d = E(t, 52.4, 53.2), w = Math.sin(t * 6.5) * (1 - k), kn = E(t, 53.4, 53.8), f = { x: lerp(-120, 420, k), y: 1650, h: 760, face: 1, pose: { stride: .1 * (1 - k), phase: lerp(0, 9, k), bend: .05 + .3 * sh2(t, 52.3, 52.9, 53.1, 53.6), nod: .14, na: [lerp(.7, .85, d) + .5 * kn + .1 * Math.sin(t * 16) * sh2(t, 53.6, 53.8, 54.5, 54.8), lerp(1.2, .3, d)], fa: [.6, lerp(1.2, .4, d)] } }, h = handS(f); jug(x, lerp(h[0] + 10, 690, d), lerp(h[1] + 80, 1388, d), .92); hero(x, { ...f, lit: rimL([50, 44, 70], '255,214,180', .35, '170,190,230', .4, -1, .28), shadow: SH }); birds(x, t, 4, 6, .35); } }, { em: (x, t) => motes(x, t, 40, 5, 0, 500, 1080, 1100, '255,236,210', .4) }];
let BLA = 1;
[PLOT, PAPER, HIDE, DEEP, TAKE, GIVE32].forEach(L => L.forEach(l => { if (l.em && !l.dm) { const f = l.em; l.dm = 1; l.em = (x, t) => { if (x === bl) { x.save(); x.globalAlpha = .3 * BLA; f(x, t); x.restore(); } else f(x, t); }; } }));
const SHOTS = [[0, 4.4, HOOK32, t => shakeC(camG([[-1, 600, 1050, 1.25], [.4, 520, 1040, 1.15], [1.8, 500, 1170, 1.0], [4.4, 480, 1240, 1.2]], .25)(t), 8 * sh2(t, .4, .55, .6, 1), t)], [4.2, 9.35, DEEP, camG([[4.2, 540, 1120, 1.0], [9.3, 530, 1160, 1.14]])],
 [9.15, 14.25, PLOT, camG([[9.1, 540, 1260, 1.35], [11.5, 540, 1200, 1.02], [14.2, 540, 1260, 1.2]])], [14.05, 17.1, PAPER, camG([[14, 560, 1210, 1.25], [17, 500, 1240, 1.05]])], [16.9, 20.1, HIDE, camG([[16.9, 560, 1200, 1.0], [20, 550, 1230, 1.12]])],
 [19.9, 24.7, FALLC, camG([[19.9, 540, 1150, 1.12], [22.4, 540, 1130, 1.0], [24.7, 540, 1090, 1.12]])], [24.5, 27.5, MIRR, camG([[24.5, 540, 1090, 1.0], [27.4, 500, 1100, 1.12]])], [27.3, 34.8, SHIELD, camG([[27.3, 500, 1330, 1.3], [30, 540, 1240, 1.05], [34.7, 540, 1300, 1.18]], .5)],
 [34.6, 41.75, HOLDC, camG([[34.6, 540, 1280, 1.16], [37, 540, 1180, 1.02], [41.7, 520, 1270, 1.2]], .5)], [41.55, 47.75, LEFT, camG([[41.5, 540, 1190, 1.06], [44.5, 540, 1230, 1.1], [47.7, 540, 1320, 1.32]], .5)], [47.55, 51.1, TAKE, camG([[47.5, 550, 1230, 1.12], [51, 540, 1130, 1.0]])], [50.9, DUR + 1, GIVE32, camG([[50.9, 480, 1230, 1.0], [53.4, 540, 1260, 1.12], [55.2, 560, 1240, 1.2]], .4)]];
SHOTS.forEach((s, n) => { s[2] = s[2].map(l => l.em ? { ...l, em: (x, t) => { if (x !== bl) return l.em(x, t); const a = (n ? E(t, s[0], s[0] + .2) : 1) * (1 - E(t, s[1] - .2, s[1])); if (a <= 0) return; x.save(); BLA = a; l.em(x, t); BLA = 1; x.restore(); } } : l); });
const GRADES = [gTop('14,18,34', .84), gGrain, (g, t) => { const a = E(t, 1.2, 1.6) * (1 - E(t, 23.2, 23.8)); if (a > 0) { const n = t < 4 ? 1 : t < 20.4 ? 1 + [0, 1, 2, 3, 4].filter(i => t > openT(i) - .1).length : Math.max(0, 6 - [20.5, 20.9, 21.2, 21.6, 21.9, 22.6].filter(T => t > T).length); card(g, 48, 452, 210, 168, a, 'ستائر', arN(n)); } }, gEng];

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
