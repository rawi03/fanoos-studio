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
const DUR = 13.45, NOFADE = true;
const HOOK = '', HOOK_END = 0, BIG = ['', -9, -9];
const CAP_Y = 250, CREDIT = '', SRC = '';
const CUES = [[0, 1.88, "وَمِنَ النَّاسِ", 1, [["وَمِنَ", 0.0, 0.22000000000000003], ["النَّاسِ", 0.22000000000000003, 1.9599999999999997]]], [1.9, 4.06, "مَن يُجَٰدِلُ فِي اللَّهِ", 1, [["مَن", 1.9599999999999997, 2.18], ["يُجَٰدِلُ", 2.18, 3.52], ["فِي", 3.52, 3.7], ["اللَّهِ", 3.7, 4.12]]], [4.08, 5.74, "بِغَيْرِ عِلْمٍ", 1, [["بِغَيْرِ", 4.140000000000001, 5.2], ["عِلْمٍ", 5.2, 5.82]]], [5.76, 13.25, "وَيَتَّبِعُ كُلَّ شَيْطَٰنٍ مَّرِيدٍ", 1, [["وَيَتَّبِعُ", 5.82, 7.36], ["كُلَّ", 7.36, 8.799999999999999], ["شَيْطَٰنٍ", 8.799999999999999, 10.559999999999999], ["مَّرِيدٍ", 10.559999999999999, 12.799999999999999]]]];
const ENG = [[0, 1.88, "Among people"], [1.9, 4.06, "are some who argue about Allah"], [4.08, 5.74, "without knowledge,"], [5.76, 13.25, "and follow every rebel devil."]];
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
const Z = { d: ['#03050c', '#080d1a', '#10182a', '#1a253c', '#2a3852', '#46576f', '#75869c'], e: '186,202,226', cl: '86,100,130', w: '#d8a84e', w2: '#94692a', wr: '222,172,86', amb: [6, 10, 24] };
// ---- shared pieces of 053n and 067n; needs const Z = { d:[7 tones dark..light], e:'edge rgb', cl:'cloud rgb', w:'lit window', wr:'lit rgb' }
const D = Z.d, ED = a => `rgba(${Z.e},${a})`, BK = a => `rgba(2,3,8,${a})`, WR = a => `rgba(${Z.wr},${a})`, vx = (x, a, b, ...c) => vgradX(x, a, b, c), vy = (x, a, b, ...c) => vgrad(x, a, b, c.map((q, i) => [i / (c.length - 1), q]));
const fillV = (x, X, Y, w, h, ...c) => { x.fillStyle = vy(x, Y, Y + h, ...c); x.fillRect(X, Y, w, h); };
const blotch = (x, n, sd, X, Y, w, h, a = .05) => { const r = rng(sd); for (let i = 0; i < n; i++) OV(x, r() < .55 ? BK(a) : ED(a * .45), X + r() * w, Y + r() * h, 50 + r() * 190, 24 + r() * 90, r() * 3); };
const SKZ = skyP([[0, D[0]], [.55, D[2]], [1, D[4]]], { h: 1500, cl: [15, Z.cl, .15, 40, 1000], seed: 8 });
// block of flats. mode 0 = everything unlit, 1 = only the lit windows (so that they can fade)
function blkZ(x, X, Y, w, h, sd, mode = 0, lit = .3, tn = 0) { const r = rng(sd), nx = Math.max(1, Math.round(w / 94)), ny = Math.max(1, Math.floor((h - 60) / 124));
  if (!mode) { x.fillStyle = vx(x, X, X + w, D[3 + tn], D[2 + tn], D[1 + tn]); x.fillRect(X, Y - h, w, h); x.fillStyle = vy(x, Y - h, Y, 'rgba(0,0,0,0)', BK(.45)); x.fillRect(X, Y - h, w, h); RR(x, D[3 + tn], X - 7, Y - h - 12, w + 14, 18, 2); RR(x, ED(.35), X - 7, Y - h - 12, w + 14, 3); LN(x, ED(.22), 2, [[X + 1, Y - h], [X + 1, Y]]); const a = X + w * (.2 + .5 * r()); RR(x, D[2], a, Y - h - 66, 60, 56, 6); LN(x, D[2], 4, [[a + 90, Y - h - 10], [a + 90, Y - h - 120]]); LN(x, D[2], 3, [[a + 70, Y - h - 96], [a + 112, Y - h - 104]]); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = hsh(sd * 13 + i * 7 + j * 31), a = X + (i + .5) * w / nx - 24, b = Y - h + 48 + j * 124, on = q < lit; if (mode ? !on : 0) continue;
    if (mode) { RR(x, WR(.1), a - 16, b - 16, 80, 104, 18); RR(x, q < lit * .5 ? Z.w : Z.w2, a, b, 48, 72, 2); PG(x, 'rgba(40,20,20,.3)', [[a, b], [a + 15, b], [a + 9, b + 72], [a, b + 72]]); PG(x, 'rgba(40,20,20,.3)', [[a + 48, b], [a + 35, b], [a + 40, b + 72], [a + 48, b + 72]]); RR(x, BK(.5), a + 22, b, 4, 72); continue; }
    RR(x, BK(.35), a - 5, b - 5, 58, 84, 3); RR(x, D[1], a, b, 48, 72, 2); PG(x, ED(.1), [[a + 6, b], [a + 24, b], [a + 8, b + 72], [a, b + 72], [a, b + 30]]); RR(x, BK(.6), a + 22, b, 4, 72); RR(x, D[4 + tn], a - 8, b + 74, 64, 6, 1);
    if (q > .84) { RR(x, D[4], a + 4, b + 84, 44, 26, 3); OV(x, D[2], a + 18, b + 97, 9); } else if (q > .72) { for (let k = 0; k < 8; k++) LN(x, D[4], 2, [[a - 10 + k * 9.6, b + 48], [a - 10 + k * 9.6, b + 80]]); LN(x, ED(.4), 3, [[a - 12, b + 46], [a + 60, b + 46]]); } } }
const townZ = (Y, L, p, lit, tn = 0, bl0) => [plate(2100, 2300, -510, -380, p, x => L.forEach(q => blkZ(x, q[0], Y, q[1], q[2], q[3], 0, lit, tn)), bl0), plate(2100, 2300, -510, -380, p, x => L.forEach(q => blkZ(x, q[0], Y, q[1], q[2], q[3], 1, lit, tn)), bl0)];
const fogZ = (x, Y, h, a, c = Z.cl) => { x.fillStyle = vy(x, Y, Y + h, `rgba(${c},0)`, `rgba(${c},${a})`, `rgba(${c},0)`); x.fillRect(-600, Y, 2300, h); };
// wet ground / flood water between Y0 and Y1, moving
function wetZ(x, t, Y0, Y1, sd = 1, n = 46, dr = 30, ref = []) { ref.forEach(([a, w, k]) => { for (let j = 0; j < 15; j++) RR(x, WR(k * (1 - j / 15)), a + 15 * Math.sin(j * 2.1 + t * 3) - w / 2, Y0 + 14 + j * (Y1 - Y0) / 22, w - j * 2, 11, 6); }); for (let i = 0; i < n; i++) { const d = Math.pow(hsh(sd + i), 1.5), y = lerp(Y0 + 8, Y1, d), L = (40 + 160 * d) * (.5 + hsh(sd + i * 5)), X = -450 + ((hsh(sd + i * 3) * 2000 + t * dr * (1 + 2 * d)) % 2000); CV(x, ED(.08 + .16 * hsh(sd + i * 7)), 2 + 4 * d, [X, y], [X + L / 2, y - 5 * Math.sin(t * 2.4 + i) * (1 + d)], [X + L, y]); } }
const dropsZ = (x, t, n, sd, X, Y, w, h, a = .6) => { for (let i = 0; i < n; i++) { const T = t * (1.5 + hsh(i + sd)) + hsh(i * 3 + sd), c = Math.floor(T), u = T - c, d = hsh(i * 5 + c * 1.7 + sd), y = Y + h * d, X0 = X + w * hsh(i * 11 + c * 2.3 + sd); ringW(x, X0, y, (8 + 42 * u) * (.4 + d), a * (1 - u), .3, Z.e, 2 + 2 * d); if (u < .35) LN(x, ED(a * (1 - u * 2.5)), 2.5, [[X0 - 8 * (1 + d), y - 30 * u * (1 + d)], [X0, y]]); } };
// window glass with the storm behind it: running drops
function glassZ(x, X, Y, w, h, t, view, o = {}) { CL(x, X, Y, w, h, 2, y => { view(y); rainB(y, t, o.n ?? 90, X - 60, Y, w + 120, h, o.sl ?? -.35, Z.e, .34); const s = o.s ?? 1; for (let i = 0; i < 60 * (o.k ?? 1); i++) OV(y, ED(.3), X + hsh(i * 3) * w, Y + hsh(i * 7) * h, s * (2 + 3 * hsh(i)), s * (3 + 4 * hsh(i * 5)));
    for (let i = 0; i < 20 * (o.k ?? 1); i++) { const v = 90 + 170 * hsh(i * 4), L = h + 200, yy = (hsh(i * 9) * L + t * v) % L - 60, xx = X + 10 + hsh(i * 6 + 1) * (w - 20) + 9 * Math.sin(yy * .022 + i); y.strokeStyle = vgrad(y, Y + yy - 130 * s, Y + yy, [[0, ED(0)], [1, ED(.5)]]); y.lineWidth = 3.4 * s; y.beginPath(); y.moveTo(xx - 5, Y + yy - 130 * s); y.quadraticCurveTo(xx + 5, Y + yy - 60 * s, xx, Y + yy); y.stroke(); OV(y, ED(.75), xx, Y + yy, 4.4 * s, 6.5 * s); }
    PG(y, ED(.05), [[X + w * .1, Y], [X + w * .38, Y], [X + w * .05, Y + h], [X - w * .2, Y + h]]); }); }
function frameZ(x, X, Y, w, h, c = D[4], mid = 1) { x.strokeStyle = BK(.45); x.lineWidth = 34; x.strokeRect(X - 6, Y - 2, w + 16, h + 14); x.strokeStyle = c; x.lineWidth = 24; x.strokeRect(X - 10, Y - 10, w + 20, h + 20); x.strokeStyle = ED(.35); x.lineWidth = 2.5; x.strokeRect(X + 2, Y + 2, w - 4, h - 4); if (mid) { RR(x, c, X + w / 2 - 11, Y, 22, h); RR(x, ED(.35), X + w / 2 - 11, Y, 3, h); } }
function curtZ(x, X, Y, w, h, dir, t, c = [D[4], D[2]], n = 6) { for (let i = 0; i < n; i++) { const a = X + dir * i * w / n, ww = w / n * 1.25, m = 5 * Math.sin(t * .9 + i * .8) * (.4 + i * .25); x.fillStyle = vx(x, a - ww / 2, a + ww / 2, c[0], c[1]); x.beginPath(); x.moveTo(a - ww / 2, Y); x.lineTo(a + ww / 2, Y); x.quadraticCurveTo(a + ww / 2, Y + h / 2, a + ww / 2 + m, Y + h); x.lineTo(a - ww / 2 + m, Y + h); x.quadraticCurveTo(a - ww / 2, Y + h / 2, a - ww / 2, Y); x.fill(); } RR(x, BK(.5), X - (dir < 0 ? w : 40), Y - 12, w + 40, 12, 5); }
const wallZ = (x, FY, sd = 4, c = [D[1], D[3]]) => { fillV(x, -400, -400, 1900, FY + 400, ...c); blotch(x, 80, sd, -400, -300, 1900, FY + 200, .05); RR(x, D[2], -400, FY - 40, 1900, 40); RR(x, ED(.22), -400, FY - 42, 1900, 3); fillV(x, -400, FY, 1900, 1100, D[3], D[1], D[0]); for (let i = -14; i <= 14; i++) LN(x, BK(.35), 3, [[540 + i * 110, FY], [540 + i * 300, FY + 900]]); [34, 84, 156, 260, 410, 600].forEach(v => LN(x, BK(.3), 3, [[-400, FY + v], [1500, FY + v]])); };
// ---- modern man: jacket or coat, trousers (or thobe), hood up or bare dark hair. Same arms as the old rig; faceless
const MJ = p => { const s = p.sit || 0, b = p.bend || 0, P = [0, lerp(-.47, -.27, s)], u = [Math.sin(b), -Math.cos(b)], v = [Math.cos(b), Math.sin(b)], at = (o, a, c) => [o[0] + u[0] * a + v[0] * c, o[1] + u[1] * a + v[1] * c], S = at(P, .33, 0); return { s, b, P, at, S, N: at(S, .035, 0) }; };
const armE = (J, a) => [J[0] + .17 * Math.sin(a[0]) + .19 * Math.sin(a[0] + a[1]), J[1] + .17 * Math.cos(a[0]) + .19 * Math.cos(a[0] + a[1])];
// hand position on screen for a side figure f (near arm)
const mhand = (f, far) => { const J = MJ(f.pose), e = armE(J.at(J.S, -.03, -.008), (far ? f.pose.fa : f.pose.na) || [.08, .12]); return [f.x + (f.face || 1) * f.h * e[0], f.y + f.h * e[1]]; };
const mhandB = (f, sd) => { const a = (sd < 0 ? f.pose.la : f.pose.ra) || [.1, .08], e = armE([0, 0], a); return [f.x + sd * f.h * (.126 + e[0]), f.y + f.h * (-.775 + (f.pose.sit ? .28 : 0) + e[1])]; };
// sleeve: one smooth tapering shape, a hand with a thumb, a narrow cuff
function mArm(F, J, a, sd, col) { const e = [J[0] + sd * .17 * Math.sin(a[0]), J[1] + .17 * Math.cos(a[0])], d = [sd * Math.sin(a[0] + a[1]), Math.cos(a[0] + a[1])], w = [e[0] + .158 * d[0], e[1] + .158 * d[1]], n = [-d[1], d[0]]; F.save(); F.translate(w[0] + d[0] * .032, w[1] + d[1] * .032); F.rotate(Math.atan2(d[1], d[0])); F.fillStyle = SKIN_C; F.beginPath(); F.ellipse(0, 0, .037, .022, 0, 0, 6.3); F.fill(); F.beginPath(); F.ellipse(.004, -.018 * sd, .022, .0095, -.45 * sd, 0, 6.3); F.fill(); F.restore();
  F.lineCap = F.lineJoin = 'round'; F.strokeStyle = 'rgba(6,8,14,.3)'; F.lineWidth = .108; F.beginPath(); F.moveTo(J[0], J[1] + .006); F.lineTo(e[0], e[1] + .006); F.stroke(); F.strokeStyle = col; F.lineWidth = .1; F.beginPath(); F.moveTo(...J); F.lineTo(...e); F.stroke(); F.fillStyle = col; F.beginPath(); F.moveTo(e[0] + n[0] * .05, e[1] + n[1] * .05); F.lineTo(w[0] + n[0] * .039, w[1] + n[1] * .039); F.lineTo(w[0] - n[0] * .039, w[1] - n[1] * .039); F.lineTo(e[0] - n[0] * .05, e[1] - n[1] * .05); F.fill(); const q = [w[0] - d[0] * .022, w[1] - d[1] * .022]; F.lineCap = 'butt'; F.strokeStyle = 'rgba(6,8,14,.35)'; F.lineWidth = .006; F.beginPath(); F.moveTo(q[0] + n[0] * .04, q[1] + n[1] * .04); F.lineTo(q[0] - n[0] * .04, q[1] - n[1] * .04); F.moveTo(e[0] - n[0] * .036 * sd, e[1] - n[1] * .036 * sd); F.lineTo(e[0] + d[0] * .04, e[1] + d[1] * .04); F.stroke(); }
const MC = { j: '#59636f', j2: '#3f4853', l: '#2b323b', l2: '#1e242b', sh: '#14171c', hair: '#1d1a1c', len: .1, head: 'hood' };
function modSide(F, p, S_) { const C = { ...MC, ...p.mod }, { s, b, P, at, S, N } = MJ(p), st = p.stride || 0, ph = p.phase || 0;
  mArm(F, at(S, -.03, .012), p.fa || [.1, .15], 1, C.j2); F.lineCap = F.lineJoin = 'round';
  if (C.thobe) { const f1 = st * Math.sin(ph), hf = Math.abs(f1) * .8; F.fillStyle = C.sh; [f1, -f1].forEach((q, i) => { F.beginPath(); F.ellipse(q + .035, -.016 - Math.max(0, (i ? -1 : 1) * Math.cos(ph)) * st * .35, .06, .02, 0, 0, 6.3); F.fill(); }); smooth(F, [at(P, .06, -.1), [-.12, -.26], [-.125 - hf, -.014], [.125 + hf, -.014], [.11, -.26], at(P, .06, .1)], { 2: 1, 3: 1 }); F.fillStyle = C.thobe; F.fill(); F.strokeStyle = 'rgba(20,20,30,.25)'; F.lineWidth = .007; [-.05, .02, .07].forEach(o => { F.beginPath(); F.moveTo(o, -.42); F.quadraticCurveTo(o * 1.4, -.2, o * 2.1, -.03); F.stroke(); }); }
  else [[-1, C.l2], [1, C.l]].forEach(([k, c]) => { const q = k * st * Math.sin(ph), up = Math.max(0, k * Math.cos(ph)) * st * .5, hip = [P[0] + .004, P[1] + .01], ft = s > .5 ? [.235 + k * .025, -.03] : [q, -.032 - up], kn = s > .5 ? [.25 + k * .012, -.265] : [(hip[0] + ft[0]) / 2 + .018 + up * .5, (hip[1] + ft[1]) / 2]; F.strokeStyle = c; F.lineWidth = .112; F.beginPath(); F.moveTo(...hip); F.lineTo(...kn); F.stroke(); F.lineWidth = .088; F.beginPath(); F.moveTo(...kn); F.lineTo(ft[0], ft[1] - .012); F.stroke(); F.fillStyle = C.sh; F.beginPath(); F.roundRect(ft[0] - .05, ft[1] - .012, .135, .044, [.014, .03, .01, .01]); F.fill(); F.fillStyle = '#8f98a5'; F.fillRect(ft[0] - .05, ft[1] + .024, .135, .009); });
  const L = C.len, B = [at(S, .045, -.04), at(S, 0, -.095), at(P, .15, -.11), at(P, -L, -.118), at(P, -L - .004, .112), at(P, .16, .116), at(S, 0, .086), at(S, .045, .04)]; smooth(F, B, { 3: 1, 4: 1 }); F.fillStyle = C.j; F.fill(); F.save(); F.clip(); F.strokeStyle = 'rgba(8,10,16,.4)'; F.lineWidth = .007; [[.34, .07, -L, .1], [.28, -.05, .02, -.08], [.18, .0, -L, -.03]].forEach(q => { F.beginPath(); F.moveTo(...at(P, q[0], q[1])); F.quadraticCurveTo(...at(P, .1, (q[1] + q[3]) / 2 + .03), ...at(P, q[2], q[3])); F.stroke(); }); F.lineWidth = .02; F.strokeStyle = 'rgba(8,10,16,.28)'; F.beginPath(); F.moveTo(...at(P, -L + .012, -.13)); F.lineTo(...at(P, -L + .012, .13)); F.stroke(); F.restore();
  F.save(); F.translate(...N); F.rotate(b + (p.nod || 0)); F.fillStyle = SKIN_C; F.beginPath(); F.ellipse(.006, -.078, .055, .066, 0, 0, 6.3); F.fill(); F.fillRect(-.03, -.04, .058, .07); F.fillStyle = '#7c5a45'; F.beginPath(); F.moveTo(-.014, -.05); F.quadraticCurveTo(.006, -.026, .052, -.034); F.quadraticCurveTo(.05, -.012, .03, -.008); F.quadraticCurveTo(-.006, -.008, -.014, -.05); F.fill();
  if (C.head === 'hood') { F.fillStyle = C.j; smooth(F, [[.07, -.128], [.025, -.172], [-.055, -.164], [-.1, -.09], [-.1, 0], [-.085, .05], [.03, .058], [.052, .01], [.022, -.045], [.046, -.086]]); F.fill(); F.strokeStyle = 'rgba(8,10,16,.42)'; F.lineWidth = .007; F.beginPath(); F.moveTo(.03, -.14); F.quadraticCurveTo(.0, -.06, .03, .035); F.moveTo(-.08, -.1); F.quadraticCurveTo(-.075, -.02, -.05, .04); F.stroke(); }
  else { F.fillStyle = C.hair; smooth(F, [[.056, -.122], [.03, -.158], [-.03, -.158], [-.066, -.112], [-.062, -.04], [-.04, -.026], [-.022, -.07], [.01, -.112]]); F.fill(); F.fillStyle = '#b98a62'; F.beginPath(); F.ellipse(-.012, -.066, .012, .018, 0, 0, 6.3); F.fill(); F.fillStyle = C.j2; smooth(F, [[-.05, -.02], [-.1, .0], [-.115, .05], [-.06, .085], [0, .05], [.035, .03], [.03, .005], [-.01, .01]]); F.fill(); } F.restore();
  mArm(F, at(S, -.03, -.008), p.na || [.08, .12], 1, C.j); }
function modBack(F, p, S_) { const C = { ...MC, ...p.mod }, st = p.stride || 0, ph = p.phase || 0, s = p.sit ? .28 : 0; F.lineCap = F.lineJoin = 'round';
  if (!s) { if (C.thobe) { F.fillStyle = C.sh; [-.055, .055].forEach(q => { F.beginPath(); F.ellipse(q, -.014, .04, .018, 0, 0, 6.3); F.fill(); }); smooth(F, [[-.12, -.5], [-.14, -.25], [-.155, -.014], [.155, -.014], [.14, -.25], [.12, -.5]], { 2: 1, 3: 1 }); F.fillStyle = C.thobe; F.fill(); F.strokeStyle = 'rgba(20,20,30,.25)'; F.lineWidth = .007; [-.07, 0, .07].forEach(o => { F.beginPath(); F.moveTo(o, -.45); F.lineTo(o * 1.5, -.03); F.stroke(); }); }
    else [-1, 1].forEach(k => { const up = Math.max(0, k * Math.sin(ph)) * st * .6; F.fillStyle = C.sh; F.beginPath(); F.roundRect(k * .056 - .04, -.045 - up, .08, .045, .016); F.fill(); F.strokeStyle = k > 0 ? C.l : C.l2; F.lineWidth = .112; F.beginPath(); F.moveTo(k * .054, -.45); F.lineTo(k * .058, -.25 - up * .4); F.stroke(); F.lineWidth = .088; F.beginPath(); F.moveTo(k * .058, -.25 - up * .4); F.lineTo(k * .056, -.068 - up); F.stroke(); }); }
  F.save(); F.translate(0, s); const L = C.len, H_ = [[.06, -.852], [.148, -.825], [.146, -.7], [.13, -.55], [.142, -.47 + L]]; smooth(F, [[0, -.86], ...H_.map(q => [-q[0], q[1]]), ...H_.slice().reverse()], { 5: 1, 6: 1 }); F.fillStyle = C.j; F.fill(); F.save(); F.clip(); F.strokeStyle = 'rgba(8,10,16,.38)'; F.lineWidth = .007; [[-.07, -.74, -.09, -.4], [.07, -.74, .1, -.4], [0, -.72, .01, -.38]].forEach(q => { F.beginPath(); F.moveTo(q[0], q[1]); F.quadraticCurveTo(q[0] * .6, -.58, q[2], q[3]); F.stroke(); }); F.lineWidth = .02; F.strokeStyle = 'rgba(8,10,16,.28)'; F.beginPath(); F.moveTo(-.2, -.484 + L); F.lineTo(.2, -.484 + L); F.stroke(); F.restore();
  mArm(F, [-.118, -.775], p.la || [.1, .08], -1, C.j); mArm(F, [.118, -.775], p.ra || [.1, .08], 1, C.j); const nx = (p.turn || 0) * .02, ny = (p.nod || 0) * .06;
  F.fillStyle = '#a9805c'; F.fillRect(-.034, -.9, .068, .08); F.fillStyle = C.j2; smooth(F, [[0, -.79], [-.09, -.8], [-.1, -.845], [-.04, -.862], [.04, -.862], [.1, -.845], [.09, -.8]]); F.fill();
  if (C.head === 'hood') { F.fillStyle = C.j; smooth(F, [[nx, -1.0 + ny], [-.072 + nx, -.97 + ny], [-.086 + nx, -.89 + ny], [-.1, -.81], [0, -.775], [.1, -.81], [.086 + nx, -.89 + ny], [.072 + nx, -.97 + ny]]); F.fill(); F.strokeStyle = 'rgba(8,10,16,.4)'; F.lineWidth = .007; F.beginPath(); F.moveTo(nx, -.985 + ny); F.quadraticCurveTo(nx * 2, -.88, 0, -.79); F.stroke(); }
  else { F.fillStyle = '#b98a62'; [-1, 1].forEach(k => { F.beginPath(); F.ellipse(k * .06 + nx, -.9 + ny, .009, .015, 0, 0, 6.3); F.fill(); }); F.fillStyle = C.hair; smooth(F, [[nx, -.995 + ny], [-.056 + nx, -.97 + ny], [-.064 + nx, -.91 + ny], [-.046, -.862 + ny], [0, -.85 + ny], [.046, -.862 + ny], [.064 + nx, -.91 + ny], [.056 + nx, -.97 + ny]]); F.fill(); } F.restore(); }
{ const a = sidePaint, b = backPaint; sidePaint = (F, p, S) => p.mod ? modSide(F, p, S) : a(F, p, S); backPaint = (F, p, S) => p.mod ? modBack(F, p, S) : b(F, p, S); }
const LZ = (side = 1, warm = 0, am = .5) => ({ amb: [...Z.amb, am], key: { side, col: warm ? Z.wr : Z.e, a: warm ? .32 * warm : .16 }, rims: [{ side, col: warm ? Z.wr : Z.e, a: .62, w: .009 }, { side: -side, col: Z.e, a: .4, w: .01 }] });
const MM = (x, f) => { hero(x, { lit: LZ(1), shadow: f.sh === 0 ? null : { a: .35, sk: -.4, sy: .12, blur: 6 }, view: f.back ? 'back' : 'side', ...f, pose: { mod: f.mod || {}, ...f.pose } }); return f; };
const NSKN = ['#84604e', '#9c7763', '#4a3230'];
// perspective room / tunnel: PZ(X, Y, z) with centre (cx, cy), focal f
const persp = (cx, cy, f) => (X, Y, z) => [cx + X * f / z, cy + Y * f / z];
const mixD = (a, b, k) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); return `rgb(${mixc(h(a), h(b), clamp(k))})`; };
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
const B_C1 = mk(1500, 1500), B_X1 = B_C1.getContext('2d'), B_C2 = mk(1500, 1500), B_X2 = B_C2.getContext('2d');
function B_lit(x, X0, Y0, w, h, fn, o = {}) { const a = B_X1, b = B_X2, clr = c => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, w + 4, h + 4); }; clr(a); a.save(); a.translate(-X0, -Y0); fn(a); a.restore(); a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-atop'; a.fillStyle = `rgba(${o.amb || '14,18,54,.45'})`; a.fillRect(0, 0, w, h); if (o.key) { const [x0, y0, x1, y1, c, k] = o.key, g = a.createLinearGradient(x0 - X0, y0 - Y0, x1 - X0, y1 - Y0); g.addColorStop(0, `rgba(${c},${k})`); g.addColorStop(1, `rgba(${c},0)`); a.fillStyle = g; a.fillRect(0, 0, w, h); }
  (o.rims || []).forEach(([dx, dy, c]) => { clr(b); b.drawImage(B_C1, 0, 0, w, h, 0, 0, w, h); b.globalCompositeOperation = 'destination-out'; b.drawImage(B_C1, 0, 0, w, h, dx, dy, w, h); b.globalCompositeOperation = 'source-in'; b.fillStyle = `rgba(${c})`; b.fillRect(0, 0, w, h); a.drawImage(B_C2, 0, 0, w, h, 0, 0, w, h); }); a.globalCompositeOperation = 'source-over'; x.drawImage(B_C1, 0, 0, w, h, X0, Y0, w, h); }
// ---- my pieces (035n 037n 041n)
const Ly = (fn, p = 1) => ({ p, fn }), Em = (em, p = 1) => ({ p, em }), PLT = (fn, p = 1) => plate(1900, 2700, -410, -390, p, fn);
const CM = (a, b, K0, K1, s = .4) => camK([[a - .3, ...K0], [b + .3, ...K1]], s);
const bokV = (x, t, n, sd, Y0, Y1, cols, a) => { for (let i = 0; i < n; i++) { const r = 16 + 46 * hsh(sd + i), X = -300 + ((hsh(sd + i * 3) * 1700 + t * 8 * (hsh(i) - .5)) % 1700), Y = lerp(Y0, Y1, hsh(sd + i * 7)), c = cols[i % cols.length]; OV(x, `rgba(${c},${a * (.5 + .5 * hsh(i * 5))})`, X, Y, r); x.strokeStyle = `rgba(${c},${a * .8})`; x.lineWidth = 2; x.beginPath(); x.arc(X, Y, r, 0, 6.3); x.stroke(); } };
// street in one-point perspective. o: hw road half width, hy, f, ch, n, sd, lit, lamps
function strt(x, zc, o) { const f = o.f || 900, hy = o.hy || 860, ch = o.ch || 1.7, hw = o.hw || 4, cx = o.cx ?? 540, N = .7, P = (X, Y, z) => [cx + X * f / z, hy + (ch - Y) * f / z], fg = (c, z) => mixD(c, D[4], clamp((z - 3) / 46) * .9);
  fillV(x, -500, hy - 4, 2100, 1700, D[4], D[3], D[2], D[1], D[0]);
  [-1, 1].forEach(s => { PG(x, mixD(D[3], D[2], .3), [P(s * hw, .15, N), P(s * hw, .15, 80), P(s * (hw + 30), .15, 80), P(s * (hw + 30), .15, N)]); LN(x, ED(.35), 4, [P(s * hw, .15, N), P(s * hw, .15, 60)]); });
  for (let i = 0; i < 18; i++) { const z = i * 3.4 + 1 - (((zc % 3.4) + 3.4) % 3.4); if (z < N) continue; PG(x, ED(.22), [P(-.08, 0, z), P(.08, 0, z), P(.08, 0, z + 1.6), P(-.08, 0, z + 1.6)]); }
  const L = 9, i0 = Math.floor(zc / L); for (let q = (o.n || 8); q >= 0; q--) [-1, 1].forEach(s => { const i = i0 + q, sd = (o.sd || 1) + i * 17 + (s > 0 ? 7 : 0), z0 = i * L - zc, z1 = z0 + L - .6, h = 9 + 13 * hsh(sd), W2 = hw + 2.6; if (z1 < N) return; const za = Math.max(N, z0); if (z0 > N) { const a = P(s * W2, h, z0), b = P(s * (W2 + 12), 0, z0); x.fillStyle = fg(D[2], z0); x.fillRect(Math.min(a[0], b[0]), a[1], Math.abs(b[0] - a[0]), b[1] - a[1]); LN(x, ED(.18), 2, [a, [b[0], a[1]]]); }
    const A = P(s * W2, h, za), B = P(s * W2, h, z1); PG(x, vx(x, A[0], B[0], fg(D[1], za), fg(D[3], z1)), [A, B, P(s * W2, 0, z1), P(s * W2, 0, za)]); LN(x, ED(.3), 3, [A, B]);
    for (let c = 0; c < 4; c++) { const a = z0 + (c + .25) * 2.1, b = a + 1.15; if (a < N) continue; for (let k = 1; k * 3 < h - 1.4; k++) { const r = hsh(sd * 3 + c * 31 + k * 7), on = r < (o.lit ?? .2); PG(x, on ? mixD(Z.w, D[4], clamp(a / 70)) : fg(D[0], a), [P(s * W2, k * 3, a), P(s * W2, k * 3 + 1.6, a), P(s * W2, k * 3 + 1.6, b), P(s * W2, k * 3, b)]); if (a < 20) LN(x, fg(D[5], a), Math.max(1, 12 / a), [P(s * W2, k * 3 - .1, a), P(s * W2, k * 3 - .1, b)]); } } });
  if (o.lamps !== 0) for (let q = 5; q >= 0; q--) [-1, 1].forEach(s => { const z = (Math.floor(zc / 12) + q) * 12 - zc + (s > 0 ? 6 : 0); if (z < 1.4) return; const a = P(s * (hw + .5), 0, z), b = P(s * (hw + .5), 6.2, z), c = P(s * (hw - .9), 6.4, z), w = Math.max(2, 80 / z); LN(x, fg(D[1], z), w, [a, b, c]); add(x, () => { glowAt(x, c[0], c[1], f * 1.7 / z, Z.wr, .3); }); OV(x, `rgb(${Z.wr})`, c[0], c[1], 240 / z, 70 / z); const g0 = P(0, 0, z)[1]; x.fillStyle = vgrad(x, g0, g0 + 1700 / z, [[0, WR(.24)], [1, WR(0)]]); x.fillRect(c[0] - 150 / z, g0, 300 / z, 1700 / z); });
  return P; }
// rear of a coach; origin = road under its middle, 1 unit = 1 m
function busR(x, X, Y, s, t, txt) { AT(x, X, Y, s, .004 * Math.sin(t * 9), y => { OV(y, BK(.6), 0, .05, 1.7, .16); [-1, 1].forEach(k => { RR(y, '#05070c', k * .95 - .2, -.55, .4, .6, .08); }); y.fillStyle = vx(y, -1.35, 1.35, D[4], D[5], D[4], D[2]); y.beginPath(); y.roundRect(-1.35, -3.55, 2.7, 3.2, [.32, .32, .1, .1]); y.fill(); y.fillStyle = vy(y, -3.5, -.3, 'rgba(255,255,255,.08)', BK(.1), BK(.55)); y.fillRect(-1.33, -3.4, 2.66, 3.05);
    RR(y, '#0a0d14', -.9, -3.36, 1.8, .36, .05); TXA(y, txt || 'آخر رحلة', 0, -3.17, .3, Z.w); RR(y, '#05070c', -1.16, -2.9, 2.32, 1.12, .14); CL(y, -1.1, -2.84, 2.2, 1, .1, z => { z.fillStyle = vy(z, -2.84, -1.84, mixD(Z.w, D[3], .25), mixD(Z.w2, D[1], .5)); z.fillRect(-1.1, -2.84, 2.2, 1); [[-.72, 0], [-.22, .05], [.3, -.03], [.78, .04]].forEach(([a, b], i) => { const o = .012 * Math.sin(t * 6 + i * 2); OV(z, D[1], a, -2.2 + b + o, .15, .19); RR(z, D[1], a - .24, -2.06 + b + o, .48, .5, .16); }); PG(z, 'rgba(255,255,255,.1)', [[-.9, -2.84], [-.5, -2.84], [-.9, -1.84], [-1.3, -1.84]]); });
    RR(y, Z.w2, -1.35, -1.56, 2.7, .1); RR(y, D[3], -.8, -1.3, 1.6, .5, .05); for (let i = 0; i < 5; i++) RR(y, D[1], -.72, -1.24 + i * .085, 1.44, .04); RR(y, '#aeb8c4', -.3, -.7, .6, .17, .03); LN(y, ED(.6), .03, [[-1.05, -3.54], [1.05, -3.54]]); LN(y, ED(.4), .025, [[-1.33, -3.2], [-1.33, -.5]]); [-1, 1].forEach(k => { RR(y, '#5a221f', k * 1.14 - .13, -1.34, .26, .62, .06); RR(y, '#d4634e', k * 1.14 - .09, -1.3, .18, .28, .05); }); RR(y, D[2], -1.4, -.5, 2.8, .2, .06); }); }
// hand that holds a phone upright. (X, Y) centre, S 2.2, th = [dx, dy] of the thumb tip in phone units
function HPH(x, t, X, Y, S, r, scr, th = [80, 84], sl = ['#8d93a4', '#4c5264'], on = 1) { const sk = '#b98560', sh = '#6a4030', am = Z.amb.join(',') + ',.36', ec = Z.e;
  B_lit(x, X - 480, Y - 100, 1250, 1250, a => AT(a, X, Y, S, r, z => { PG(z, vx(z, 20, 300, ...sl), [[20, 292], [132, 250], [330, 560], [90, 620]]); PG(z, BK(.25), [[20, 292], [58, 278], [170, 600], [90, 620]]); PG(z, sl[1], [[16, 286], [130, 243], [138, 256], [22, 300]]); SM(z, sk, [[-60, 120], [90, 20], [132, 60], [138, 160], [126, 250], [28, 290], [-20, 236], [-70, 190]]); }), { amb: am, key: [X - 200, Y, X + 450, Y + 500, ec, .2], rims: [[-5, 4, ec + ',.6'], [5, 2, ec + ',.35']] });
  phoneN(x, X, Y, S, r, on, scr);
  B_lit(x, X - 360, Y - 160, 820, 860, a => AT(a, X, Y, S, r, z => { for (let i = 0; i < 4; i++) { const y0 = 34 + i * 36, L = [-74, -69, -71, -79][i]; LN(z, sh, 34, [[-104, y0 + 4], [L, y0 + 1]]); LN(z, '#c08b66', 30, [[-104, y0 + 3], [L, y0]]); OV(z, 'rgba(245,222,205,.6)', L + 3, y0 - 1, 9, 8); } z.lineCap = 'round'; [[sh, 45], ['#c08b66', 40]].forEach(([c, w]) => { z.strokeStyle = c; z.lineWidth = w; z.beginPath(); z.moveTo(116, 190); z.quadraticCurveTo(lerp(126, 116 + (th[0] - 80) * .5, .5), lerp(120, th[1] + 50, .5), ...th); z.stroke(); }); SM(z, '#c08b66', [[96, 120], [136, 130], [138, 200], [126, 250], [104, 244], [101, 190]]); AT(z, th[0] - 4, th[1] - 6, 1, -.75, q => { q.fillStyle = 'rgba(245,222,205,.6)'; q.beginPath(); q.roundRect(-9, -13, 18, 19, 8); q.fill(); }); }), { amb: am, rims: [[5, 4, ec + ',.55'], [-5, 2, ec + ',.45']] }); }
// split screen pane
const pane = (x, X, Y, w, h, lab, a, fn, side = 1) => { if (a <= 0) return; x.save(); x.globalAlpha = a; CL(x, X, Y, w, h, 14, y => { y.save(); fn(y); y.restore(); y.fillStyle = vy(y, Y, Y + h, BK(.25), BK(0), BK(.3)); y.fillRect(X, Y, w, h); }); x.globalAlpha = a; x.strokeStyle = ED(.35); x.lineWidth = 3; x.beginPath(); x.roundRect(X, Y, w, h, 14); x.stroke(); if (lab && !NOSUB) { x.font = '700 44px Amiri'; const tw = x.measureText(lab).width + 50, lx = side > 0 ? X + w - tw - 18 : X + 18; RR(x, BK(.78), lx, Y + 18, tw, 70, 12); TXA(x, lab, lx + tw / 2, Y + 55, 44, Z.w); } x.restore(); };
// place a 1080-wide picture piece: origin (X, Y) scaled by s
const IN = (x, X, Y, s, fn) => { x.save(); x.translate(X, Y); x.scale(s, s); fn(x); x.restore(); };
const caseV = (x, X, Y, s, c = ['#5d6b7e', '#343f50']) => AT(x, X, Y, s, 0, y => { OV(y, BK(.5), 8, 0, 120, 14); LN(y, D[6], 8, [[-34, -250], [-34, -360], [34, -360], [34, -250]]); y.fillStyle = vx(y, -95, 95, c[0], c[1]); y.beginPath(); y.roundRect(-95, -262, 190, 246, 24); y.fill(); for (let i = -2; i <= 2; i++) RR(y, BK(.25), i * 34 - 4, -244, 8, 210, 4); LN(y, ED(.5), 4, [[-88, -236], [-88, -50]]); [-62, 62].forEach(q => OV(y, '#090b10', q, -10, 14)); });
// closed covered book lying / standing, 300 x 400 at s = 1, centre
const bookV = (x, X, Y, s, r, c, g) => AT(x, X, Y, s, r, y => { RR(y, BK(.5), -140, -186, 300, 400, 10); RR(y, c[1], -150, -200, 300, 400, 12); RR(y, '#cfc6b8', 132, -190, 14, 380, 3); y.fillStyle = vx(y, -150, 134, c[1], c[0], c[1]); y.beginPath(); y.roundRect(-150, -200, 284, 400, [12, 4, 4, 12]); y.fill(); y.strokeStyle = g; y.lineWidth = 6; y.strokeRect(-112, -172, 218, 344); y.lineWidth = 2.5; y.strokeRect(-98, -158, 190, 316); for (let i = 0; i < 8; i++) AT(y, -3, 0, 1, i * .785, z => { z.strokeStyle = g; z.lineWidth = 4; z.beginPath(); z.ellipse(0, -34, 14, 34, 0, 0, 6.3); z.stroke(); }); OV(y, g, -3, 0, 10); [[-90, -150], [84, -150], [-90, 150], [84, 150]].forEach(q => OV(y, g, ...q, 9)); });
{ const a0 = mArm; mArm = (F, J, a, sd, col) => { if (a[2] !== 'f') return a0(F, J, a, sd, col); const e = [J[0] + sd * .17 * Math.sin(a[0]), J[1] + .17 * Math.cos(a[0])]; F.lineCap = F.lineJoin = 'round'; F.strokeStyle = 'rgba(6,8,14,.3)'; F.lineWidth = .108; F.beginPath(); F.moveTo(J[0], J[1] + .006); F.lineTo(e[0], e[1] + .006); F.stroke(); F.strokeStyle = col; F.lineWidth = .1; F.beginPath(); F.moveTo(...J); F.lineTo(...e); F.lineTo(e[0] - sd * .05, e[1] - .012); F.stroke(); }; }
const FOLD = [.3, 0, 'f'];
// walker from straight above, facing a; c = [jacket, dark, hair]; phone 0/1
function topP(x, X, Y, a, s, ph, c, phn = 1) { AT(x, X, Y, s, a + Math.PI / 2, y => { AT(y, -40, 60, 1, 0, z => OV(z, BK(.4), 0, 0, 66, 44)); const w = Math.sin(ph); y.lineCap = 'round'; [-1, 1].forEach(d => { OV(y, '#0a0a0e', d * 20, -26 * w * d, 14, 26); }); [-1, 1].forEach(d => { const P = phn ? [[d * 46, 2], [d * 56, -44], [d * 16, -76]] : [[d * 46, 2], [d * 66, -18 * w * d + 8], [d * 60, -44 * w * d]]; LN(y, BK(.35), 38, P); LN(y, c[1], 33, P); OV(y, '#a5765a', ...P[2], 12); }); OV(y, c[0], 0, 4, 62, 34); OV(y, c[1], 0, 16, 40, 20); if (phn) { RR(y, '#06080c', -19, -104, 38, 46, 6); RR(y, `rgb(${Z.e})`, -15, -100, 30, 38, 4); } OV(y, c[2], 0, -2, 29, 31); CV(y, ED(.45), 4, [-20, -22], [0, -36], [20, -22]); CV(y, ED(.3), 4, [-58, -4], [-40, -30], [-24, -22]); }); }
// saloon car, side view, facing right, 1000 long, ground y = 0
function carV(x, X, Y, s, face, t, go = 0) { AT(x, X, Y, [s * face, s], 0, y => { OV(y, BK(.6), 500, 2, 540, 22); const B = [[10, -70], [0, -190], [60, -250], [200, -268], [300, -380], [420, -408], [600, -404], [720, -290], [930, -250], [995, -200], [1000, -80], [940, -54], [60, -54]]; smooth(y, B, { 0: 1, 10: 1 }); y.fillStyle = vy(y, -410, -50, D[5], D[4], D[3], D[1]); y.fill(); CV(y, ED(.7), 4, [40, -236], [400, -270], [720, -262], [960, -220]); LN(y, ED(.7), 4, [[310, -384], [420, -406], [600, -402]]); PG(y, D[0], [[238, -272], [318, -368], [450, -388], [450, -272]]); PG(y, D[0], [[466, -272], [466, -388], [590, -384], [690, -280]]); PG(y, ED(.14), [[480, -272], [530, -388], [560, -386], [520, -272]]); [[250, -262], [458, -262], [690, -262]].forEach(q => LN(y, BK(.5), 4, [q, [q[0] + 6, -90]])); [390, 600].forEach(q => RR(y, D[6], q - 10, -236, 44, 9, 4)); RR(y, '#8c443c', 0, -206, 42, 44, 8); RR(y, `rgb(${Z.wr})`, 944, -206, 46, 30, 8); [210, 790].forEach(q => { OV(y, '#050407', q, -70, 84); OV(y, '#0c0b10', q, -62, 68); OV(y, D[5], q, -62, 42); for (let i = 0; i < 6; i++) { const a = i * 1.047 + go * t; LN(y, D[2], 7, [[q, -62], [q + 38 * Math.cos(a), -62 + 38 * Math.sin(a)]]); } OV(y, D[2], q, -62, 9); }); }); }
// ============ 037n: loud, live, and lost ============
const BR = Z.w, LD = { j: '#8a6a3c', j2: '#5f4728', l: '#1b2130', l2: '#121722', head: 'hair', len: .04 }, FW = [{ j: '#41506a', j2: '#2d394e', head: 'hood' }, { j: '#55596a', j2: '#3b3f4e', thobe: '#8f96a6', head: 'hair', len: .02 }, { j: '#33435a', j2: '#232f42', head: 'hair' }, { j: '#5c5660', j2: '#403b46', head: 'hood' }];
// map pin with a crack; w = -1..1 horizontal turn
const pinV = (x, X, Y, s, w, c = ['#e2b55c', '#8a6226']) => AT(x, X, Y, s, 0, y => { const q = Math.max(.1, Math.abs(w)); y.save(); y.scale(q, 1); const sh = () => { y.beginPath(); y.moveTo(0, 0); y.bezierCurveTo(-40, -110, -150, -170, -150, -290); y.bezierCurveTo(-150, -380, -80, -440, 0, -440); y.bezierCurveTo(80, -440, 150, -380, 150, -290); y.bezierCurveTo(150, -170, 40, -110, 0, 0); }; y.save(); y.translate(26 * w, 0); sh(); y.fillStyle = '#4d3513'; y.fill(); y.restore(); sh(); y.fillStyle = vx(y, -150, 150, c[w > 0 ? 0 : 1], c[w > 0 ? 1 : 0]); y.fill(); y.strokeStyle = 'rgba(255,236,190,.6)'; y.lineWidth = 5; y.stroke(); OV(y, D[1], 0, -290, 62); OV(y, D[3], 6, -284, 50); LN(y, D[0], 9, [[30, -440], [4, -372], [46, -330], [66, -240], [20, -180], [44, -110]]); LN(y, D[0], 6, [[46, -330], [120, -310], [148, -330]]); LN(y, D[0], 6, [[66, -240], [118, -214]]); PG(y, D[1], [[96, -424], [150, -360], [120, -330], [84, -380]]); y.restore(); });
const zig = (x, X, Y, a, L, h, n, c, w, t, sd) => { const P = []; for (let i = 0; i <= n; i++) P.push([X + L * i / n * Math.cos(a) + (i % 2 ? h : -h) * Math.sin(a) * (1 + .4 * Math.sin(t * 19 + i + sd)), Y + L * i / n * Math.sin(a) - (i % 2 ? h : -h) * Math.cos(a) * (1 + .4 * Math.sin(t * 19 + i + sd))]); LN(x, c, w, P); };
const TW = townZ(1420, [[-430, 300, 700, 11], [-110, 280, 900, 12], [190, 320, 640, 13], [530, 260, 820, 14], [810, 300, 700, 15], [1130, 340, 900, 16]], .5, .34);
// 1 ---- live
const S1 = [SKZ, ...TW, Ly((x, t) => { fogZ(x, 900, 700, .25); bokV(x, t, 16, 5, 900, 1350, [Z.wr, '120,140,180'], .16); fillV(x, -500, 1420, 2200, 900, D[3], D[1], D[0]); }, .7),
  Ly((x, t) => { const sk = Math.sin(t * 13) * .02, f = { x: 800, y: 1790, h: 1180, face: -1, lit: LZ(-1, .9), mod: LD, sh: 0, pose: { bend: .13 + sk, nod: -.1 + sk * 2.4, na: [1.28 + .03 * Math.sin(t * 9), .16], fa: [2.0 + .3 * Math.sin(t * 8.5), .7 + .35 * Math.sin(t * 8.5)], stride: .05 } }; RR(x, D[2], 580, 1740, 460, 220, 10); RR(x, D[4], 566, 1724, 488, 30, 6); MM(x, f); const H1 = mhand(f); LN(x, '#0a0d14', 16, [[H1[0] + 20, H1[1] + 12], [H1[0] - 150, H1[1] - 110]]); AT(x, H1[0] - 175, H1[1] - 150, .62, -.18, y => { phoneN(y, 0, 0, 1, 0, 1, z => { fillV(z, -90, -194, 180, 388, D[3], D[1]); OV(z, D[5], 0, -40, 40); RR(z, '#8a6a3c', -58, 2, 116, 150, 40); RR(z, '#b9503f', -80, -160, 74, 30, 8); TXA(z, 'مباشر', -43, -145, 21, '#fff'); }); });
    x.lineWidth = 5; x.strokeStyle = `rgb(${Z.wr})`; x.beginPath(); x.ellipse(H1[0] - 175, H1[1] - 150, 92, 150, -.18, 0, 6.3); x.stroke(); [[-.5, 0], [-.1, 1], [.34, 2]].forEach(([a, i]) => { const u = (t * 1.7 + i / 3) % 1; x.globalAlpha = Math.sin(Math.PI * u); zig(x, 600 - 130 * u, 800 + i * 34, Math.PI + a * .6, 190, 18, 7, WR(.9), 8, t, i); x.globalAlpha = 1; }); }),
  Em((x, t) => glow(x, 330, 860, 420, Z.wr, .2)),
  Ly((x, t) => { [[-10, 1900, 660, 0], [290, 1960, 620, 1], [600, 1990, 640, 2], [930, 1930, 680, 3]].forEach(([X, Y, h, i]) => { const o = 12 * Math.sin(t * 5 + i * 1.7), f = { x: X, y: Y + 200 + o, h: h * 1.25, back: 1, sh: 0, lit: LZ(-1, .5), mod: FW[i], pose: { ra: [2.3, .5 + .06 * Math.sin(t * 4 + i)], la: [.3, .3] } }; MM(x, f); const q = mhandB(f, 1); AT(x, q[0] - 6, q[1] - 74, .4, .08, y => { RR(y, '#06080d', -100, -205, 200, 410, 26); RR(y, '#33425c', -88, -192, 176, 384, 18); RR(y, '#8a6a3c', -40, -40, 80, 150, 30); OV(y, '#a5765a', 0, -80, 30); RR(y, '#b9503f', -76, -176, 60, 24, 6); }); }); }, 1.15), Ly((x, t) => rainB(x, t, 40, -300, -200, 1800, 2400, -.1, Z.e, .2), 1.2)];
const C1 = CM(0, 2.1, [560, 960, 1.16], [545, 965, 1.0]);
// 2 ---- the comments shout at each other
const CMT = ['لا!', 'بل أنا!', 'اسمعني!', '؟!', 'غلط!', 'أنا أعرف!', 'لا لا!', '!!!'];
const S2 = [Ly((x, t) => { fillV(x, -410, -300, 1900, 2600, D[0], D[2], D[1]); bokV(x, t, 20, 9, 420, 1700, [Z.wr, '120,140,180'], .1); }, .6), Ly((x, t) => { const jx = 6 * Math.sin(t * 31), jy = 5 * Math.cos(t * 27); x.save(); x.translate(540 + jx, 1300 + jy); x.rotate(.02 * Math.sin(t * 6)); RR(x, BK(.6), -440, -740, 900, 1700, 90); RR(x, '#05070d', -456, -760, 900, 1700, 90); x.strokeStyle = ED(.5); x.lineWidth = 5; x.beginPath(); x.roundRect(-456, -760, 900, 1700, 90); x.stroke(); CL(x, -426, -730, 840, 1640, 66, z => { fillV(z, -426, -730, 840, 1640, D[3], D[1]); const v = (t - 1.8) * 620; for (let i = 0; i < 20; i++) { const Y = 700 + i * 178 - v - 400, s = i % 2 ? 1 : -1; if (Y < -620 || Y > 1000) continue; const w = 300 + 170 * hsh(i * 3), push = 46 * Math.max(0, Math.sin(t * 8 + i)) , X = s * (185 - push * .7) - 6; AT(z, X, Y, 1, .03 * Math.sin(t * 15 + i), y => { RR(y, BK(.4), -w / 2 + 8, -62 + 10, w, 130, 34); RR(y, s > 0 ? '#c2934a' : '#4a5d7c', -w / 2, -62, w, 130, 34); PG(y, s > 0 ? '#c2934a' : '#4a5d7c', s > 0 ? [[w / 2 - 50, 50], [w / 2 + 26, 92], [w / 2 - 6, 10]] : [[-w / 2 + 50, 50], [-w / 2 - 26, 92], [-w / 2 + 6, 10]]); TXA(y, CMT[(i * 3) % 8], 0, 4, 78, s > 0 ? '#1a1206' : '#e4ebf6'); }); }
      fillV(z, -426, -730, 840, 190, D[1], D[1]); OV(z, D[4], 340, -640, 48); RR(z, '#b9503f', 110, -676, 160, 72, 16); TXA(z, 'مباشر', 190, -638, 48, '#fff'); TXA(z, arD(Math.round(41200 + (t - 1.8) * 8300)).replace(/(.*)(...)$/, '$1٬$2'), -230, -638, 62, BR); }); x.restore(); [[120, 700], [960, 1040], [140, 1420]].forEach(([X, Y], i) => zig(x, X, Y, i % 2 ? 2.6 : .5, 170, 22, 6, WR(.5 + .4 * Math.sin(t * 9 + i)), 9, t, i)); })];
const C2 = CM(1.85, 4.3, [540, 1010, 1.1], [540, 990, 1.0]);
// 3 ---- the broken pin turns over a map with nothing on it
const M3 = persp(540, 700, 900), mq = (x, c, a, b, z0, z1) => PG(x, c, [M3(a, 1.1, z0), M3(b, 1.1, z0), M3(b, 1.1, z1), M3(a, 1.1, z1)]);
const S3 = [Ly((x, t) => { fillV(x, -410, -300, 1900, 1300, D[0], D[2], D[3]); fillV(x, -410, 740, 1900, 1600, D[3], D[2], D[1]); for (let i = -12; i <= 12; i++) LN(x, ED(.12), 2, [M3(i * .6, 1.1, .8), M3(i * .6, 1.1, 12)]); const o = (t * .5) % .6; for (let i = 0; i < 20; i++) { const z = .9 + i * .6 - o; if (z > .75) LN(x, ED(.14), 2, [M3(-9, 1.1, z), M3(9, 1.1, z)]); } const c = D[4]; mq(x, c, -.12, .12, .8, 1.5); mq(x, c, -1.3, .12, 1.36, 1.5); mq(x, c, -1.3, -1.12, 1.36, 2.4); mq(x, c, .5, 1.4, 1.9, 2.06); mq(x, c, .5, .66, 1.9, 3.4); mq(x, c, -.5, .5, 3.1, 3.3); mq(x, c, -.5, -.34, 2.5, 3.3); [[-1.21, 2.4], [1.4, 1.98], [-.42, 2.5]].forEach(q => { const p = M3(q[0], 1.1, q[1]), s = 1 / q[1]; LN(x, BR, 16 * s, [[p[0] - 50 * s, p[1] - 30 * s], [p[0] + 50 * s, p[1] + 30 * s]]); LN(x, BR, 16 * s, [[p[0] + 50 * s, p[1] - 30 * s], [p[0] - 50 * s, p[1] + 30 * s]]); }); fogZ(x, 560, 420, .3); }),
  Ly((x, t) => { const b = 24 * Math.abs(Math.sin(t * 3.2)), a = t * 7.5 + .6 * Math.sin(t * 5); OV(x, BK(.5), 540, 1460, 190 - b, 50); [0, 1].forEach(i => { const u = (t * .9 + i / 2) % 1; ringW(x, 540, 1460, 120 + 420 * u, .5 * (1 - u), .28, Z.wr, 7); }); AT(x, 540, 1450 - b, 1, .1 * Math.sin(t * 6.2), y => pinV(y, 0, 0, 1.75, Math.cos(a))); for (let i = 0; i < 6; i++) { const q = a * .7 + i * 1.05; AT(x, 540 + 330 * Math.cos(q), 1150 + 60 * Math.sin(q) + 30 * Math.sin(t * 3 + i), .8, q, y => PG(y, '#a87d38', [[-18, -10], [16, -16], [10, 18]])); } RR(x, BK(.7), 340, 1590, 400, 100, 22); TXA(x, 'لا توجد إشارة', 540, 1642, 58, '#dfe6f0'); })];
const C3 = CM(4.0, 6, [540, 1060, 1.2], [540, 1080, 1.0]);
// 4 ---- they follow
const S4b = PLT(x => { const r = rng(5); for (let i = 0; i < 6; i++) { const X = -400 + i * 330; RR(x, i % 2 ? D[3] : D[2], X, 560, 326, 900, 0); RR(x, D[4], X, 800, 326, 20); fillV(x, X + 30, 900, 266, 540, D[1], D[2]); for (let j = 0; j < 24; j++) RR(x, j % 2 ? D[2] : D[1], X + 30, 900 + j * 23, 266, 21); RR(x, D[1], X + 30, 826, 266, 60, 6); if (r() < .5) { RR(x, Z.w2, X + 50, 840, 226, 32, 4); } for (let k = 0; k < 2; k++) { RR(x, r() < .4 ? Z.w : D[0], X + 50 + k * 130, 620, 90, 120, 4); RR(x, D[4], X + 42 + k * 130, 744, 106, 9); } } }, .9);
const S4 = [SKZ, ...TW, Ly((x, t) => { fogZ(x, 700, 600, .2); const sh = -(t - 5.7) * 150; [0, 1].forEach(k => x.drawImage(S4b.c, S4b.x + sh + k * 1980, S4b.y)); fillV(x, -500, 1460, 2200, 900, D[4], D[2], D[1], D[0]); RR(x, ED(.4), -500, 1458, 2200, 5); wetZ(x, t, 1480, 2000, 4, 40, -260); }, .95),
  Ly((x, t) => { const u = t - 5.7, X0 = 720; [[3, 2], [2, 1], [1, 0], [0, 3]].forEach(([k, m]) => { const ph = t * 6.4 + k * .9, X = X0 - 285 - k * 290 - 12 * u; const f = { x: X, y: 1740 + (k % 2) * 30 - 7 * Math.abs(Math.sin(ph)), h: 900 + (k % 2) * 24, face: 1, lit: LZ(1, .6), mod: FW[m], pose: { bend: .12, nod: .42, stride: .15, phase: ph, na: [.55, 1.3], fa: [.45, 1.25] } }; MM(x, f); const q = mhand(f); AT(x, q[0] + 12, q[1] - 40, [.24, .36], .3, y => { RR(y, '#05070c', -110, -215, 230, 430, 34); RR(y, '#c9d8ee', -92, -195, 180, 390, 22); RR(y, '#6d84a6', -70, -150, 136, 150, 12); RR(y, '#6d84a6', -70, 30, 110, 24, 8); }); glowAt(x, q[0], q[1] - 50, 190, Z.e, .28); });
    const ph = t * 6.4, f = { x: X0 + 20 * u, y: 1760 - 8 * Math.abs(Math.sin(ph)), h: 1010, face: 1, lit: LZ(1, .9), mod: LD, pose: { bend: -.03, nod: -.14, stride: .17, phase: ph, na: [1.9 + .05 * Math.sin(t * 5), .45], fa: [.5 * Math.sin(ph), .4] } }; MM(x, f); const q = mhand(f); pinV(x, q[0] + 4, q[1] + 6, .5, Math.cos(t * 8)); }), Ly((x, t) => rainB(x, t, 60, -300, -200, 1800, 2400, -.16, Z.e, .24), 1.2)];
const C4 = CM(5.7, 8, [640, 1120, 1.16], [530, 1060, 1.0]);
// 5, 6 ---- round and round
const RCX = 540, RCY = 1090, RR0 = 400, RD5 = PLT(x => { fillV(x, -410, -390, 1900, 2700, D[2], D[2]); blotch(x, 60, 3, -410, -390, 1900, 2700, .07); // blocks at the corners
  [[-410, -390, 560, 780], [930, -390, 560, 780], [-410, 1790, 560, 600], [930, 1790, 560, 600]].forEach(([X, Y, w, h], i) => { RR(x, D[1], X, Y, w, h, 60); x.strokeStyle = ED(.3); x.lineWidth = 6; x.beginPath(); x.roundRect(X, Y, w, h, 60); x.stroke(); RR(x, D[3], X + 50, Y + 50, w - 100, h - 100, 10); RR(x, D[2], X + 80, Y + 80, w - 160, h - 160, 6); for (let k = 0; k < 4; k++) RR(x, D[4], X + 110 + k * 90, Y + 130 + (k % 2) * 120, 60, 50, 6); });
  OV(x, D[3], RCX, RCY, 640); OV(x, D[2], RCX, RCY, 624); x.setLineDash([46, 40]); x.strokeStyle = ED(.22); x.lineWidth = 7; x.beginPath(); x.arc(RCX, RCY, 530, 0, 6.3); x.stroke(); x.setLineDash([]); OV(x, ED(.4), RCX, RCY, 262); OV(x, D[1], RCX, RCY, 250); const r = rng(8); for (let i = 0; i < 80; i++) { const a = r() * 6.28, q = 215 * Math.sqrt(r()); OV(x, mixD('#1d2c2c', '#0d1518', r()), RCX + q * Math.cos(a), RCY + q * Math.sin(a), 20 + 20 * r()); } OV(x, D[4], RCX, RCY, 84); OV(x, D[2], RCX, RCY, 70);
  [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([a, b]) => { for (let i = -2; i <= 2; i++) { const X = RCX + a * 690 + (b ? i * 44 : 0), Y = RCY + b * 690 + (a ? i * 44 : 0); RR(x, ED(.28), X - (b ? 14 : 46), Y - (b ? 46 : 14), b ? 28 : 92, b ? 92 : 28); } }); });
const A0 = -1.9, AV = t => A0 + .98 * (t - 7.2);
const ringP = (x, t, n) => { const L = AV(t); x.lineCap = 'butt'; x.strokeStyle = WR(.3); x.lineWidth = 46; x.beginPath(); x.arc(RCX, RCY, RR0, A0, Math.min(L, A0 + 6.283)); x.stroke(); x.strokeStyle = WR(.16); x.lineWidth = 78; x.beginPath(); x.arc(RCX, RCY, RR0, A0, Math.min(L, A0 + 6.283)); x.stroke(); AT(x, RCX + RR0 * Math.cos(A0), RCY + RR0 * Math.sin(A0), 1, A0, y => { LN(y, BR, 14, [[-46, -46], [46, 46]]); LN(y, BR, 14, [[46, -46], [-46, 46]]); });
  for (let i = n; i >= 0; i--) { const a = L - i * .335, wob = 9 * Math.sin(i * 2.3), X = RCX + (RR0 + wob) * Math.cos(a), Y = RCY + (RR0 + wob) * Math.sin(a); if (i) { glowAt(x, X + 60 * Math.cos(a + 1.57), Y + 60 * Math.sin(a + 1.57), 100, Z.e, .3); topP(x, X, Y, a + 1.57, .8, t * 6.4 + i, [['#41506a', '#2d394e', '#141823'], ['#55596a', '#3b3f4e', '#1b1a20'], ['#33435a', '#232f42', '#8b93a5'], ['#5c5660', '#403b46', '#15141a']][i % 4]); } else { topP(x, X, Y, a + 1.57, .96, t * 6.4, ['#a07a42', '#6f5330', '#17130f'], 0); AT(x, X + 100 * Math.cos(a + 1.5), Y + 100 * Math.sin(a + 1.5), .17, .2 * Math.sin(t * 6), y => pinV(y, 0, 150, 1, Math.cos(t * 9))); } } };
const carsT = (x, t) => [[330, 20, 1.57, 0], [770, 2010, -1.57, 1], [-130, 1210, 0, 2], [1230, 960, 3.14, 3]].forEach(([X, Y, a, i]) => AT(x, X + 4 * Math.sin(t * 2 + i), Y, 1, a, y => { RR(y, BK(.5), -118, -46, 250, 112, 30); RR(y, [D[5], '#7a6238', D[4], D[6]][i], -124, -56, 248, 112, 34); RR(y, D[0], -62, -46, 120, 92, 20); RR(y, [D[5], '#7a6238', D[4], D[6]][i], -40, -42, 70, 84, 12); [-40, 40].forEach(q => { OV(y, `rgb(${Z.wr})`, 116, q, 9, 13); }); PG(y, WR(.13), [[120, -50], [330, -130], [330, 130], [120, 50]]); }));
const S5 = [RD5, Ly((x, t) => { dropsZ(x, t, 40, 5, -100, 1300, 200, 1700, .35); ringP(x, t, 10); }), Ly((x, t) => rainB(x, t, 40, -300, -200, 1800, 2400, -.1, Z.e, .2), 1.3)];
const C5 = t => { const u = .9 * (t - 7.7), a = AV(t) - .5; return cam(RCX + 240 * Math.cos(a), RCY + 240 * Math.sin(a) - 90, 1.85 - .05 * u); };
const S6 = [RD5, Ly((x, t) => { carsT(x, t); dropsZ(x, t, 40, 5, -100, 1300, 200, 1700, .35); ringP(x, t, 17); }), Ly((x, t) => rainB(x, t, 50, -300, -200, 1800, 2400, -.1, Z.e, .22), 1.3)];
const C6 = t => { const k = ss(seg(t, 10.1, 13.6)); return cam(540, lerp(1080, 1040, k), lerp(1.22, .96, k)); };
const SHOTS = [[0, 2.1, S1, t => shakeC(C1(t), 5, t)], [1.82, 4.3, S2, C2], [4.0, 6.0, S3, C3], [5.7, 8.0, S4, C4], [7.7, 10.4, S5, C5], [10.1, DUR + 1, S6, C6]];
EMFIX(SHOTS); const GRADES = [...GR, (g, t) => { if (NOSUB) return; const a = E(t, 4.05, 4.45); if (a <= 0) return; const X = 122, Y = 520; g.save(); g.globalAlpha = a; RR(g, BK(.72), 36, 424, 172, 244, 22); g.strokeStyle = WR(.6); g.lineWidth = 3; g.beginPath(); g.roundRect(36, 424, 172, 244, 22); g.stroke(); OV(g, D[1], X, Y, 72); g.strokeStyle = BR; g.lineWidth = 6; g.beginPath(); g.arc(X, Y, 70, 0, 6.3); g.stroke(); for (let i = 0; i < 12; i++) { const q = i * .5236; LN(g, ED(.6), i % 3 ? 2 : 5, [[X + 56 * Math.cos(q), Y + 56 * Math.sin(q)], [X + 64 * Math.cos(q), Y + 64 * Math.sin(q)]]); } AT(g, X, Y, 1, t * 6 + 1.6 * Math.sin(t * 2.7), y => { PG(y, BR, [[-9, 0], [0, -52], [9, 0]]); PG(y, D[6], [[-9, 0], [0, 52], [9, 0]]); OV(y, '#fff', 0, 0, 5); }); TXA(g, 'بلا وجهة', X, 632, 40, '#e6ebf3'); g.restore(); }];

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
