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
const DUR = 26.8, NOFADE = true;
const HOOK = '', HOOK_END = 0, BIG = ['', -9, -9];
const CAP_Y = 250, CREDIT = '', SRC = '';
const CUES = [[0, 3.62, "الْيَوْمَ نَخْتِمُ عَلَىٰ أَفْوَٰهِهِمْ", 1, [["الْيَوْمَ", 0.0, 0.5], ["نَخْتِمُ", 0.5, 1.22], ["عَلَىٰ", 1.22, 1.6], ["أَفْوَٰهِهِمْ", 1.6, 3.68]]], [3.64, 7.24, "وَتُكَلِّمُنَا أَيْدِيهِمْ", 1, [["وَتُكَلِّمُنَا", 3.7, 5.42], ["أَيْدِيهِمْ", 5.42, 7.3]]], [7.26, 9.42, "وَتَشْهَدُ أَرْجُلُهُم", 1, [["وَتَشْهَدُ", 7.32, 8.54], ["أَرْجُلُهُم", 8.54, 9.48]]], [9.44, 13.6, "بِمَا كَانُواْ يَكْسِبُونَ", 1, [["بِمَا", 9.5, 10.18], ["كَانُواْ", 10.18, 11.11], ["يَكْسِبُونَ", 11.11, 13.15]]], [14.34, 16.1, "وَلَوْ نَشَاءُ", 1, [["وَلَوْ", 14.4, 14.95], ["نَشَاءُ", 14.95, 16.16]]], [16.12, 20.5, "لَطَمَسْنَا عَلَىٰ أَعْيُنِهِمْ", 1, [["لَطَمَسْنَا", 16.18, 17.71], ["عَلَىٰ", 17.71, 18.18], ["أَعْيُنِهِمْ", 18.18, 20.56]]], [20.52, 22.62, "فَاسْتَبَقُواْ الصِّرَٰطَ", 1, [["فَاسْتَبَقُواْ", 20.58, 21.76], ["الصِّرَٰطَ", 21.76, 22.68]]], [22.64, 26.59, "فَأَنَّىٰ يُبْصِرُونَ", 1, [["فَأَنَّىٰ", 22.7, 23.66], ["يُبْصِرُونَ", 23.66, 26.14]]]];
const ENG = [[0, 3.62, "This Day We seal their mouths,"], [3.64, 7.24, "and their hands speak to Us,"], [7.26, 9.42, "and their feet bear witness"], [9.44, 13.6, "to all they used to earn."], [14.34, 16.1, "And had We willed,"], [16.12, 20.5, "We would have wiped out their eyes;"], [20.52, 22.62, "they would race for the path,"], [22.64, 26.59, "but how could they see?"]];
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
// ===== Ya-Sin 65-66: the mouth is covered, the hands and the footprints tell =====
const ROB = '#ddd6c8';
// a sandal print, pointing to angle a; s = 1 is 92 px long
function print(x, px, py, a, s, side, al, sq = 1, col = '52,33,22') { if (al <= 0) return; x.save(); x.translate(px, py); x.scale(1, sq); x.rotate(a + Math.PI / 2); x.translate(side * 21 * s, 0); x.rotate(side * .1); x.scale(s * side, s); x.fillStyle = `rgba(${col},${al})`; x.beginPath(); x.moveTo(-4, -46); x.bezierCurveTo(16, -46, 21, -26, 17, -8); x.quadraticCurveTo(14, 2, 10, 6); x.lineTo(-12, 6); x.bezierCurveTo(-20, -10, -20, -44, -4, -46); x.fill(); x.beginPath(); x.ellipse(-1, 28, 13, 17, 0, 0, 6.3); x.fill();
  x.strokeStyle = `rgba(190,205,240,${al * .32})`; x.lineWidth = 2.4; x.beginPath(); x.moveTo(-15, -30); x.bezierCurveTo(-13, -42, -4, -45, 6, -41); x.stroke(); x.fillStyle = `rgba(${col},${al * .8})`; [[24, -30, 3], [-22, 14, 3.5], [17, 40, 2.4]].forEach(q => { x.beginPath(); x.arc(...q, 0, 6.3); x.fill(); }); x.restore(); }
// a man seen from straight above, facing angle a
function topMan(x, px, py, a, s, arm, ph, lit = 1, teal = 1) { x.save(); x.translate(px, py); x.save(); x.translate(-46 * s, 66 * s); x.rotate(a + Math.PI / 2); x.fillStyle = 'rgba(2,4,16,.5)'; x.beginPath(); x.ellipse(0, 0, 66 * s, 44 * s, 0, 0, 6.3); x.fill(); x.restore(); x.rotate(a + Math.PI / 2); x.scale(s, s); x.lineCap = 'round';
  const c = lit > .5 ? ['#e4dfd4', '#b9b5b4', '#f6f1e6'] : ['#8d96b4', '#646d8e', '#b4bcd6']; x.fillStyle = c[1]; x.beginPath(); x.ellipse(0, 12, 50, 44, 0, 0, 6.3); x.fill(); [-1, 1].forEach(d => { const w = 10 * Math.sin(ph + d), ex = d * lerp(62, 80, arm), ey = lerp(18, -14, arm), hx = d * lerp(58, 74, arm) , hy = lerp(-10, -76, arm) + w * arm; x.strokeStyle = c[0]; x.lineWidth = 34; x.lineJoin = 'round'; x.beginPath(); x.moveTo(d * 42, 2); x.lineTo(ex, ey); x.lineTo(hx, hy); x.stroke(); x.fillStyle = '#b88a62'; x.beginPath(); x.ellipse(hx, hy - 17, 9, 13, 0, 0, 6.3); x.fill(); });
  x.fillStyle = c[0]; x.beginPath(); x.ellipse(0, 4, 62, 34, 0, 0, 6.3); x.fill(); if (teal) { x.fillStyle = '#1f5f68'; x.beginPath(); x.ellipse(0, 2, 44, 36, 0, 0, 6.3); x.fill(); } x.fillStyle = c[2]; x.beginPath(); x.moveTo(-30, -10); x.quadraticCurveTo(-46, 40, -30, 60); x.quadraticCurveTo(0, 74, 30, 60); x.quadraticCurveTo(46, 40, 30, -10); x.fill(); x.beginPath(); x.arc(0, -4, 31, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(80,70,90,.3)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-10, 26); x.lineTo(-14, 62); x.moveTo(10, 26); x.lineTo(14, 62); x.stroke(); x.strokeStyle = '#17120e'; x.lineWidth = 6; x.beginPath(); x.arc(0, -5, 23, 0, 6.3); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(0, -5, 16, 0, 6.3); x.stroke(); x.restore(); }

// ---------- 1. the scarf ----------
const HP = 2000, HX = 500, HYF = 2790, BC = mk(1300, 1800), BX = BC.getContext('2d'), BR2 = mk(1300, 1800), BY = BR2.getContext('2d'), OX = -110, OY = 260;
const town1 = plate(1900, 1700, -410, 300, .7, x => { const r = rng(12); let X = -410; while (X < 1490) { const w = 170 + r() * 190, h = 420 + r() * 420, y = 1500 - h; x.fillStyle = vgrad(x, y, 1700, [[0, '#26365f'], [1, '#101a38']]); x.fillRect(X, y, w + 4, 1300); x.fillStyle = '#2f4170'; x.fillRect(X, y, w, 16); for (let i = 0; i < 5; i++) { const wx = X + 30 + r() * (w - 80), wy = y + 60 + r() * 420; x.fillStyle = r() < .4 ? '#ffc678' : '#0c1430'; x.beginPath(); x.roundRect(wx, wy, 34, 56, [17, 17, 0, 0]); x.fill(); } X += w; } }, 7);
const headOf = t => { const n = .06 + .05 * Math.sin(t * 2.3) + .22 * sh2(t, .18, .4, .7, 1.4) + .16 * sh2(t, 1.7, 2.1, 2.7, 3.5), b = .06 + .05 * sh2(t, .2, .5, 1, 2) + .03 * Math.sin(t * 1.7); return { bend: b, nod: n, na: [-.04 + .04 * Math.sin(t * 2), .08], fa: [0, .05] }; };
function bigMan(x, t) { const p = headOf(t); BX.setTransform(1, 0, 0, 1, 0, 0); BX.globalCompositeOperation = 'source-over'; BX.clearRect(0, 0, 1300, 1800); BX.setTransform(HP, 0, 0, HP, HX - OX, HYF - OY); sidePaint(BX, p, HP); BX.setTransform(1, 0, 0, 1, 0, 0); BX.globalCompositeOperation = 'source-atop'; BX.fillStyle = 'rgba(20,26,66,.52)'; BX.fillRect(0, 0, 1300, 1800); let gr = BX.createLinearGradient(860, 0, 480, 0); gr.addColorStop(0, 'rgba(160,188,250,.6)'); gr.addColorStop(1, 'rgba(160,188,250,0)'); BX.fillStyle = gr; BX.fillRect(0, 0, 1300, 1800); gr = BX.createLinearGradient(330, 0, 600, 0); gr.addColorStop(0, 'rgba(255,190,110,.5)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); BX.fillStyle = gr; BX.fillRect(0, 0, 1300, 1800);
  BY.globalCompositeOperation = 'source-over'; [[1, '190,212,255', .75], [-1, '255,204,130', .7]].forEach(([d, c, a]) => { BY.globalCompositeOperation = 'source-over'; BY.clearRect(0, 0, 1300, 1800); BY.drawImage(BC, 0, 0); BY.globalCompositeOperation = 'destination-out'; BY.drawImage(BC, -d * 13, 5); BY.globalCompositeOperation = 'source-in'; BY.fillStyle = `rgba(${c},${a})`; BY.fillRect(0, 0, 1300, 1800); BX.globalCompositeOperation = 'source-atop'; BX.drawImage(BR2, 0, 0); }); BX.globalCompositeOperation = 'source-over'; x.drawImage(BC, OX, OY);
  // scarf, in head space
  const J = sideJ(p), N = J.N; x.save(); x.translate(HX, HYF); x.scale(HP, HP); x.translate(N[0], N[1]); x.rotate(p.bend + p.nod);
  const up = back(t, .1, .52), dy = lerp(.115, 0, up), w2 = E(t, 1.62, 2.5), fl = i => .007 * Math.sin(t * 13 + i * 1.7);
  const tail = (y0, L, wd, ph, col, st, a) => { const n = 26, A = [], B = []; for (let i = 0; i <= n; i++) { const u = i / n, X = -.085 - L * u, Y = y0 + .06 * u + .075 * u * Math.sin(u * 6 - t * 8.5 + ph) + .03 * u * Math.sin(u * 13 - t * 13 + ph), h = wd * (1 + .25 * Math.sin(u * 5 - t * 6 + ph)); A.push([X, Y - h]); B.push([X, Y + h]); } x.globalAlpha = a; const gr = x.createLinearGradient(-.08, 0, -.08 - L, 0); gr.addColorStop(0, col[0]); gr.addColorStop(.4, col[1]); gr.addColorStop(.7, col[0]); gr.addColorStop(1, col[1]); x.fillStyle = gr; poly(x, [...A, ...B.slice().reverse()]); x.fill(); x.strokeStyle = st; x.lineWidth = .0055; x.beginPath(); B.forEach((q, i) => { const v = lerp(A[i][1], q[1], .82); i ? x.lineTo(q[0], v) : x.moveTo(q[0], v); }); x.stroke(); x.strokeStyle = 'rgba(200,220,255,.45)'; x.lineWidth = .003; x.beginPath(); A.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.stroke(); for (let i = 0; i < 7; i++) { const e0 = lerp(A[n][1], B[n][1], i / 6); x.strokeStyle = col[1]; x.lineWidth = .004; x.beginPath(); x.moveTo(A[n][0], e0); x.lineTo(A[n][0] - .03, e0 + .012 * Math.sin(t * 15 + i)); x.stroke(); } x.globalAlpha = 1; };
  tail(.03 + dy * .5, .52, .034, 0, ['#1d5a60', '#123c44'], '#d6a552', 1); if (w2 > 0) tail(.0, .4 * w2, .028, 2.2, ['#25707a', '#154650'], '#d6a552', w2);
  const band = (o, k, c0, c1) => { const F = lerp(-.1, .082, k); x.save(); x.beginPath(); x.rect(-.3, -.4, .3 + F, .8); x.clip(); x.translate(0, o); const gr = x.createLinearGradient(-.1, 0, .08, 0); gr.addColorStop(0, c1); gr.addColorStop(.55, c0); gr.addColorStop(1, '#4d93a4'); x.fillStyle = gr; x.shadowColor = 'rgba(0,0,10,.5)'; x.shadowBlur = 26; x.shadowOffsetY = 12; smooth(x, [[.05, -.1], [.078 + fl(1) * .4, -.062], [.078, -.012], [.056, .034 + fl(2) * .4], [0, .05], [-.07, .068], [-.112, .055], [-.108, -.01], [-.06, -.032], [0, -.068]]); x.fill(); x.shadowColor = 'transparent'; x.lineCap = 'round'; [[-.052, -.03], [-.028, 0], [-.004, .026]].forEach(([a, b], i) => { x.strokeStyle = i % 2 ? 'rgba(160,210,225,.35)' : 'rgba(5,24,34,.5)'; x.lineWidth = .005; x.beginPath(); x.moveTo(.072 - i * .003, a); x.bezierCurveTo(.03, a + .022 + fl(i) * .5, -.04, b + .02, -.1, b + .03); x.stroke(); }); x.strokeStyle = '#d6a552'; x.lineWidth = .006; x.beginPath(); x.moveTo(.06, .02); x.bezierCurveTo(.01, .046, -.05, .044, -.11, .046); x.stroke(); x.restore(); };
  band(dy, 1, '#22666f', '#123c44'); if (w2 > 0) band(-.008, w2, '#2c7a86', '#174b56'); x.restore(); }
const S1 = [skyB, town1,
 { p: .85, fn: (x, t) => { x.strokeStyle = '#0b0f20'; x.lineWidth = 12; x.beginPath(); x.moveTo(-60, 770); x.lineTo(90, 770); x.stroke(); x.save(); x.translate(80, 772); x.rotate(.16 * Math.sin(t * 3.4) + .12); x.fillStyle = '#4a3212'; x.fillRect(-4, 0, 8, 40); x.beginPath(); x.moveTo(-46, 78); x.quadraticCurveTo(0, 20, 46, 78); x.fill(); x.fillStyle = '#ffcf86'; x.beginPath(); x.roundRect(-38, 78, 76, 110, 8); x.fill(); x.fillStyle = '#4a3212'; [-38, -4, 30].forEach(a => x.fillRect(a, 78, 8, 110)); x.fillRect(-48, 186, 96, 14); x.restore(); } },
 { p: .85, em: (x, t) => { const a = .16 * Math.sin(t * 3.4) + .12; glow(x, 80 - 130 * Math.sin(a), 900, 420, '255,176,90', .5 + .05 * Math.sin(t * 17)); } },
 { fn: (x, t) => { wind(x, t, 26, 40, -300, 420, 1700, 1500, -1500, '190,208,245', .3); bigMan(x, t);
   // breath, until the cloth covers it
   for (let i = 0; i < 9; i++) { const b = -.75 + i * .12, u = (t - b) / .8; if (u <= 0 || u >= 1) continue; const px = 640 + 230 * u - 130 * u * u, py = 990 + 26 * Math.sin(i * 2) - 60 * u; glowAt(x, px, py, 60 + 120 * u, '215,226,250', .5 * (1 - u) * Math.min(1, u * 6)); } } },
 { p: 1.3, fn: (x, t) => wind(x, t, 14, 90, -400, 300, 1900, 1700, -2600, '210,222,250', .34) }];
const cam1 = t => shakeC(camK([[-1, 610, 1010, 1.75], [.1, 600, 1005, 1.7], [.9, 540, 1000, 1.22], [1.7, 500, 1010, 1.12], [2.6, 560, 985, 1.4], [3.8, 580, 975, 1.62]], .22)(t), 13 * sh2(t, .26, .32, .4, .9), t);

// ---------- 2. the hands ----------
const table = plate(1900, 2300, -410, -190, 1, x => { x.fillStyle = vgrad(x, -190, 2100, [[0, '#4c3426'], [.5, '#33231f'], [1, '#17111a']]); x.fillRect(-410, -190, 1900, 2300); const r = rng(5); for (let i = 0; i < 7; i++) { const y = -190 + i * 330; x.fillStyle = `rgba(0,0,0,${.05 + .1 * r()})`; x.fillRect(-410, y, 1900, 330); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(-410, y, 1900, 6); x.fillStyle = 'rgba(255,200,130,.1)'; x.fillRect(-410, y + 6, 1900, 3); for (let j = 0; j < 14; j++) { x.strokeStyle = `rgba(${r() < .5 ? '10,5,4' : '190,130,80'},.09)`; x.lineWidth = 2 + 4 * r(); const yy = y + 20 + r() * 290, a = -410 + r() * 1200; x.beginPath(); x.moveTo(a, yy); x.bezierCurveTo(a + 200, yy + 16 * (r() - .5), a + 400, yy + 24 * (r() - .5), a + 500 + 300 * r(), yy); x.stroke(); } } glowAt(x, 40, 560, 900, '255,170,80', .34); glowAt(x, 1100, 1300, 800, '90,130,240', .2); });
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
const opH = (t, d) => E(t, 5.0 + d * .16, 5.95 + d * .16);
const COI = Array.from({ length: 9 }, (_, i) => ({ b: 5.45 + .07 * i, X: 300 + 480 * hsh(i * 3 + 1), Y: 780 + 110 * hsh(i * 5), v: hsh(i * 7) }));
const S2 = [table,
 { fn: (x, t) => { // the ink pot on its side, its ink creeping out
   const k = E(t, 3.5, 7.2); x.fillStyle = '#0a1128'; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, r = (60 + 210 * k) * (1 + .16 * Math.sin(a * 3 + 1) + .1 * Math.sin(a * 5 + 2) + .015 * Math.sin(t * 3 + a * 4)); x.lineTo(700 + r * 1.15 * Math.cos(a), 590 + r * .62 * Math.sin(a)); } x.fill(); x.strokeStyle = 'rgba(130,160,240,.4)'; x.lineWidth = 6; x.beginPath(); x.ellipse(690, 590, 130 + 120 * k, 60 + 60 * k, 0, 3.5, 4.9); x.stroke();
   x.save(); x.translate(850, 560); x.rotate(-1.42); x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(-14, 20, 80, 90, 0, 0, 6.3); x.fill(); x.fillStyle = '#7b5a2c'; x.beginPath(); x.roundRect(-66, -40, 132, 130, 26); x.fill(); x.fillStyle = '#c99a4c'; x.fillRect(-60, -14, 120, 9); x.fillRect(-60, 58, 120, 9); x.fillStyle = '#5c421e'; x.fillRect(-30, -76, 60, 42); x.fillStyle = '#c99a4c'; x.beginPath(); x.roundRect(-40, -88, 80, 20, 8); x.fill(); x.restore();
   // lamp on the table
   x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(130, 800, 110, 60, 0, 0, 6.3); x.fill(); x.fillStyle = '#5c421e'; x.beginPath(); x.arc(110, 760, 84, 0, 6.3); x.fill(); x.fillStyle = '#c99a4c'; x.beginPath(); x.arc(110, 760, 66, 0, 6.3); x.fill(); x.fillStyle = '#ffe6ae'; x.beginPath(); x.arc(110, 760, 46, 0, 6.3); x.fill(); } },
 { em: (x, t) => { glow(x, 110, 760, 520 + 14 * Math.sin(t * 11), '255,178,90', .5); } },
 { fn: (x, t) => { const tr1 = (1 - opH(t, 0)) * 4, j = tr1 * Math.sin(t * 38), r = 70 * (1 - E(t, 3.4, 4.5)); [0, 1].forEach(i => hand(x, t, (i ? 760 : 320) + j * (i ? -1 : 1), 1500 + r + 10 * Math.sin(t * 1.6 + i), i ? 1 : -1, opH(t, i), seg(t, 5.4 + i * .16, 6.7)));
   // what the fists were holding
   COI.forEach((c, i) => { const u = seg(t, c.b, c.b + .75), a = E(t, c.b - .15, c.b + .1); if (a <= 0) return; const s = i % 2 ? 1 : -1, x0 = i % 2 ? 745 : 335, px = lerp(x0, 540 + s * (30 + 190 * c.v), u), py = 1290 + 40 * u - 330 * u * (1 - u) + 330 * u * u * (.4 + .6 * c.v); x.save(); x.globalAlpha = a; x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(px + 6, py + 12, 38, 26, 0, 0, 6.3); x.fill(); x.translate(px, py); x.rotate(u * 5 * s); x.scale(1, lerp(.35 + .65 * Math.abs(Math.cos(u * 9 + i)), .92, u)); coin(x, 0, 0, 36, 1); x.restore(); }); } }];
const cam2 = camK([[3.3, 540, 1330, 1.25], [4.9, 540, 1290, 1.4], [5.5, 540, 1200, 1.18], [6.4, 540, 1130, 1.04], [7.6, 540, 1110, 1.12]], .28);

// ---------- 3. the prints that led to him ----------
const floor3 = plate(1700, 1500, -310, FL, 1, x => { x.fillStyle = vgrad(x, FL, 2200, [[0, '#56628c'], [.4, '#434d76'], [1, '#262c4c']]); x.fillRect(-310, FL, 1700, 1500); x.strokeStyle = 'rgba(14,18,44,.55)'; [0, 26, 66, 126, 214, 340, 520, 780, 1120].forEach((y, i) => { x.lineWidth = 2 + i * .9; x.beginPath(); x.moveTo(-310, FL + y); x.lineTo(1400, FL + y); x.stroke(); }); for (let i = -14; i <= 14; i++) { x.lineWidth = 3; x.beginPath(); x.moveTo(540 + i * 96, FL); x.lineTo(540 + i * 96 * 5, FL + 1500); x.stroke(); } const r = rng(4); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${r() < .5 ? '10,14,40' : '170,190,240'},.05)`; x.beginPath(); x.ellipse(-310 + r() * 1700, FL + r() * 860, 60 + r() * 120, 16 + r() * 30, 0, 0, 6.3); x.fill(); } glowAt(x, 460, FL + 120, 560, '130,160,240', .3); });
const PR3 = Array.from({ length: 11 }, (_, i) => { const u = i / 10, d = (1 - u) ** 1.7, y = FL + 74 + 640 * d; return { x: 470 + 420 * d + 50 * Math.sin(u * 4) * d, y, s: .62 + 2.0 * d, b: 7.12 + i * .185, k: i % 2 ? 1 : -1, a: -Math.PI / 2 - .5 * d - .12 }; });
const S3 = [bgE, floor3,
 { fn: (x, t) => { x.save(); x.beginPath(); x.rect(-310, FL, 1700, 1500); x.clip(); PR3.forEach(p => { const k = E(t, p.b, p.b + .16); print(x, p.x, p.y, p.a, p.s * lerp(1.12, 1, k), p.k, k * .92, .52); }); x.restore(); const u = E(t, 8.4, 9.6); x.fillStyle = 'rgba(4,6,20,.45)'; x.beginPath(); x.ellipse(452, FL + 58, 130, 20, 0, 0, 6.3); x.fill(); hero(x, { x: 470, y: FL + 56, h: 760, view: 'back', pose: { la: [.12 + .03 * Math.sin(t * 2), .12], ra: [.12, .12 + .04 * Math.sin(t * 2.4)], up: -.35 * u }, lit: { amb: [16, 20, 56, .44], rims: [{ side: 1, col: '176,200,255', a: .8, w: .015 }, { side: -1, col: '110,130,200', a: .4, w: .012 }] } });
   x.save(); x.translate(470, FL + 56 - 760 * .83); x.fillStyle = '#1d5a60'; x.beginPath(); x.moveTo(-60, 24); x.quadraticCurveTo(0, 48, 60, 24); x.lineTo(74, 60); x.quadraticCurveTo(0, 92, -74, 60); x.closePath(); x.fill(); x.strokeStyle = '#d6a552'; x.lineWidth = 4; x.beginPath(); x.moveTo(-72, 54); x.quadraticCurveTo(0, 84, 72, 54); x.stroke(); x.fillStyle = '#184c52'; const s = 8 * Math.sin(t * 2); x.beginPath(); x.moveTo(22, 70); x.lineTo(62, 62); x.quadraticCurveTo(76 + s, 160, 66 + s * 1.5, 250); x.lineTo(26 + s * 1.5, 254); x.quadraticCurveTo(34 + s, 160, 22, 70); x.fill(); x.strokeStyle = '#d6a552'; x.beginPath(); x.moveTo(28 + s * 1.5, 236); x.lineTo(66 + s * 1.5, 232); x.stroke(); x.restore(); } },
 { em: (x, t) => motes(x, t, 30, 5, 0, 400, 1080, 1000, '190,205,245', .3) }];
const cam3 = camK([[7.1, 790, 1800, 1.6], [7.9, 690, 1600, 1.3], [8.8, 540, 1330, 1.12], [9.8, 500, 1190, 1.2]], .3);

// ---------- 4. the route, replayed from above ----------
const RT = [[1080, -780], [900, -600], [700, -480], [420, -360], [250, -180], [190, 20], [330, 230], [600, 330], [800, 470], [800, 640], [600, 780], [520, 960], [530, 1140], [560, 1330]], R4 = route(RT, 116);
const wall = (x, a, b, w, h, c) => { x.fillStyle = 'rgba(4,8,30,.55)'; poly(x, [[a, b], [a - 70, b + 90], [a - 70, b + h + 90], [a + w - 70, b + h + 90], [a + w, b + h]]); x.fill(); x.fillStyle = c[0]; x.fillRect(a, b, w, h); x.fillStyle = c[1]; x.fillRect(a + 22, b + 22, w - 44, h - 44); x.fillStyle = 'rgba(4,8,30,.35)'; poly(x, [[a + w - 22, b + 22], [a + w - 62, b + 62], [a + 22, b + 62], [a + 22, b + 22]]); x.fill(); x.fillStyle = 'rgba(200,215,255,.35)'; x.fillRect(a, b, w, 5); x.fillRect(a + w - 5, b, 5, h); };
const map4 = plate(2000, 4100, -460, -1500, 1, x => { const r = rng(8); x.fillStyle = '#8792b4'; x.fillRect(-460, -1500, 2000, 4100); for (let row = 0; row < 42; row++) { let X = -460 - r() * 90; while (X < 1540) { const w = 90 + r() * 110; x.fillStyle = `rgb(${mixc([112, 124, 162], [158, 168, 198], r())})`; x.beginPath(); x.roundRect(X + 4, -1500 + row * 98 + 4, w - 8, 90, 12); x.fill(); X += w; } } x.fillStyle = 'rgba(30,44,98,.3)'; x.fillRect(-460, -1500, 2000, 4100);
  // orchard, top right, behind a low wall with a gap
  x.fillStyle = '#2b3f4a'; x.fillRect(640, -1500, 900, 760); for (let i = 0; i < 260; i++) { x.fillStyle = r() < .5 ? 'rgba(20,40,44,.5)' : 'rgba(96,130,120,.25)'; x.beginPath(); x.ellipse(640 + r() * 900, -1500 + r() * 760, 16 + r() * 30, 6 + r() * 10, r() * 3, 0, 6.3); x.fill(); } wall(x, 620, -790, 220, 66, ['#a9a6b8', '#8d8ba4']); wall(x, 1140, -790, 400, 66, ['#a9a6b8', '#8d8ba4']); [[862, -742, 30], [905, -700, 24], [1100, -730, 32], [1060, -690, 20], [958, -735, 18]].forEach(q => { x.fillStyle = 'rgba(4,8,30,.4)'; x.fillRect(q[0] - q[2] - 10, q[1] - q[2] * .5 + 14, q[2] * 2, q[2] * 1.3); x.fillStyle = '#a9a6b8'; x.save(); x.translate(q[0], q[1]); x.rotate(q[0]); x.fillRect(-q[2], -q[2] * .6, q[2] * 2, q[2] * 1.2); x.restore(); });
  const tree = (cx, cy, R) => { x.fillStyle = 'rgba(4,8,30,.5)'; x.beginPath(); x.ellipse(cx - 60, cy + 76, R, R * .95, 0, 0, 6.3); x.fill(); for (let i = 0; i < 70; i++) { const a = r() * 6.3, d = R * Math.sqrt(r()) * .9, k = clamp(.5 + (Math.cos(a) - Math.sin(a)) * d / R * .4); x.fillStyle = `rgb(${mixc([26, 58, 58], [92, 138, 112], k)})`; x.beginPath(); x.arc(cx + d * Math.cos(a), cy + d * Math.sin(a), R * (.14 + .12 * r()), 0, 6.3); x.fill(); } for (let i = 0; i < 9; i++) { const a = r() * 6.3, d = R * .8 * r(); x.fillStyle = '#c4553c'; x.beginPath(); x.arc(cx + d * Math.cos(a), cy + d * Math.sin(a), 17, 0, 6.3); x.fill(); x.fillStyle = '#eda07a'; x.beginPath(); x.arc(cx + d * Math.cos(a) + 5, cy + d * Math.sin(a) - 5, 5, 0, 6.3); x.fill(); } }; tree(820, -960, 150); tree(1230, -960, 170); tree(1010, -1190, 160);
  // the fruit he dropped
  [[960, -560, 20], [820, -470, 18], [640, -545, 17], [1010, -600, 15]].forEach(q => { x.fillStyle = 'rgba(4,8,30,.4)'; x.beginPath(); x.ellipse(q[0] - 9, q[1] + 11, q[2], q[2] * .8, 0, 0, 6.3); x.fill(); x.fillStyle = '#c4553c'; x.beginPath(); x.arc(...q, 0, 6.3); x.fill(); x.fillStyle = '#eda07a'; x.beginPath(); x.arc(q[0] + 5, q[1] - 6, 5, 0, 6.3); x.fill(); });
  // shop on the left: awning, forced lock, box of coins
  wall(x, -460, -420, 480, 860, ['#8d86a0', '#5d5a7c']); for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#d9cdb4' : '#2f6d70'; x.fillRect(20, -170 + i * 40, 84, 40); } x.fillStyle = 'rgba(4,8,30,.3)'; x.fillRect(20, 190, 84, 12); x.save(); x.translate(330, 40); x.rotate(.5); x.fillStyle = 'rgba(4,8,30,.45)'; x.fillRect(-60, -28, 120, 90); x.fillStyle = '#6f4526'; x.fillRect(-52, -42, 104, 84); x.fillStyle = '#3a2415'; x.fillRect(-42, -32, 84, 64); x.fillStyle = '#8a5a34'; x.fillRect(-52, -84, 104, 34); x.restore(); [[300, 30], [340, 52], [398, 96], [420, 40], [300, 120], [366, 146], [436, 128], [350, 20]].forEach(q => coin(x, q[0], q[1], 17)); x.save(); x.translate(150, 165); x.rotate(-.6); x.strokeStyle = '#c9cede'; x.lineWidth = 9; x.beginPath(); x.arc(14, -30, 19, 2.6, 6.6); x.stroke(); x.fillStyle = '#c99a4c'; x.beginPath(); x.roundRect(-28, -22, 56, 46, 8); x.fill(); x.fillStyle = '#3a2415'; x.beginPath(); x.arc(0, -2, 7, 0, 6.3); x.fill(); x.restore();
  // the neighbour's window on the right, its light on the ground
  wall(x, 960, 60, 580, 820, ['#8d86a0', '#5d5a7c']); x.save(); x.globalCompositeOperation = 'lighter'; const lg = x.createLinearGradient(960, 0, 690, 0); lg.addColorStop(0, 'rgba(255,186,96,.65)'); lg.addColorStop(1, 'rgba(255,186,96,0)'); x.fillStyle = lg; poly(x, [[960, 480], [960, 620], [680, 700], [680, 400]]); x.fill(); x.restore(); x.fillStyle = '#ffd48c'; x.fillRect(950, 480, 16, 140); x.fillStyle = '#5c421e'; x.fillRect(946, 546, 22, 8);
  // his own room, roof lifted off
  const wl = '#b9b3c4'; x.fillStyle = 'rgba(4,8,30,.5)'; x.fillRect(110, 1090, 790, 690); x.fillStyle = '#4b5580'; x.fillRect(190, 1020, 740, 700); for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) { x.fillStyle = `rgb(${mixc([92, 104, 146], [118, 130, 170], r())})`; x.fillRect(193 + i * 93, 1023 + j * 100, 88, 95); } x.fillStyle = '#1f4a43'; x.fillRect(300, 1450, 500, 210); x.strokeStyle = '#d6aa5c'; x.lineWidth = 6; x.strokeRect(318, 1468, 464, 174); x.fillStyle = '#6f4526'; x.fillRect(720, 1090, 150, 210); x.fillStyle = '#8a5a34'; x.fillRect(728, 1098, 134, 194); x.fillStyle = '#c99a4c'; x.beginPath(); x.arc(795, 1160, 34, 0, 6.3); x.fill(); x.fillStyle = '#ffe6ae'; x.beginPath(); x.arc(795, 1160, 22, 0, 6.3); x.fill(); glowAt(x, 795, 1160, 380, '255,180,96', .4);
  x.fillStyle = 'rgba(4,8,30,.35)'; x.fillRect(860, 1020, 70, 700); x.fillRect(190, 1020, 740, 40); x.fillStyle = wl; x.fillRect(160, 980, 270, 44); x.fillRect(620, 980, 340, 44); x.fillRect(160, 980, 44, 760); x.fillRect(916, 980, 44, 760); x.fillRect(160, 1700, 800, 44); x.fillStyle = 'rgba(230,238,255,.5)'; x.fillRect(160, 980, 270, 5); x.fillRect(620, 980, 340, 5); x.fillStyle = '#7a4d2c'; x.save(); x.translate(430, 1020); x.rotate(1.15); x.fillRect(0, 0, 190, 18); x.restore(); });
const u4 = t => (R4.length - 1) * tr(t, [[9.3, .02], [12.5, 1]].map(k => k)) * 0 + (R4.length - 1) * (lerp(seg(t, 9.25, 12.55), ss(seg(t, 9.25, 12.55)), .5));
const S4 = [map4, { fn: (x, t) => { const u = u4(t); R4.forEach((p, i) => { if (i > R4.length - 2) return; print(x, p[0], p[1], p[2], 1.12, i % 2 ? 1 : -1, .94 * clamp((u - i + .6) * 1.4)); }); topMan(x, 560, 1352, Math.PI / 2 + .15 * Math.sin(t * 1.1) - .5 * E(t, 12.5, 13.4), 1.45, 0, 0); } }, { p: 1.2, fn: (x, t) => wind(x, t, 12, 300, -500, -1300, 2200, 3300, -900, '215,226,250', .22) }];
const cam4 = t => { const q = [0, 0]; let w = 0; for (let i = -6; i <= 6; i++) { const g0 = Math.exp(-i * i / 14), p = at(R4, u4(t + i * .07)); q[0] += p[0] * g0; q[1] += p[1] * g0; w += g0; } return cam(lerp(q[0] / w, 540, .42), q[1] / w + 20, tr(t, [[9.3, 1.25], [10.4, 1.0], [12.3, 1.05], [13.9, 1.42]])); };

// ---------- 5. the lamps go out in the wind ----------
const LX = [90, 800, 1200, 1660], LT = [18.0, 17.35, 16.75, 16.2], LY = 760;
const lampK = (t, i) => 1 - E(t, LT[i], LT[i] + .75), mineK = t => (1 - E(t, 19.15, 20.15)) * (1 - .45 * sh2(t, 18.3, 18.6, 18.75, 19.1));
const dark = t => (4 - LX.reduce((s, _, i) => s + lampK(t, i), 0)) / 4 * .55 + .45 * (1 - mineK(t));
const street = plate(3000, 1800, -500, 250, 1, x => { const r = rng(21); x.fillStyle = vgrad(x, 520, FL, [[0, '#4a4866'], [1, '#2b2a48']]); x.fillRect(-500, 520, 3000, FL - 520); for (let i = 0; i < 15; i++) for (let j = 0; j < 44; j++) { x.fillStyle = `rgba(${r() < .5 ? '14,16,44' : '170,170,220'},${.04 + .09 * r()})`; x.beginPath(); x.roundRect(-500 + j * 72 + (i % 2) * 36, 524 + i * 52, 66, 46, 8); x.fill(); } x.fillStyle = '#5d5a7c'; x.fillRect(-500, 500, 3000, 30); x.fillStyle = 'rgba(190,205,250,.4)'; x.fillRect(-500, 498, 3000, 4);
  [[-60, 1], [480, 0], [960, 1], [1430, 0], [1900, 1]].forEach(([a, k]) => { if (k) { x.fillStyle = '#1a1730'; arch(x, a, FL, 200, 420); x.fill(); x.fillStyle = '#5a3a22'; arch(x, a, FL, 170, 396); x.fill(); x.fillStyle = 'rgba(0,0,0,.35)'; [-50, 0, 50].forEach(q => x.fillRect(a + q - 2, FL - 330, 4, 330)); x.fillStyle = '#c99a4c'; x.beginPath(); x.arc(a + 50, FL - 170, 9, 0, 6.3); x.fill(); } else { x.fillStyle = '#1a1730'; x.beginPath(); x.roundRect(a - 56, 760, 112, 150, [56, 56, 0, 0]); x.fill(); x.strokeStyle = '#4e4a6c'; x.lineWidth = 6; for (let q = -36; q <= 36; q += 24) { x.beginPath(); x.moveTo(a + q, 770); x.lineTo(a + q, 908); x.stroke(); } } });
  x.fillStyle = vgrad(x, FL, 2050, [[0, '#5b608a'], [.35, '#3a3f66'], [1, '#141730']]); x.fillRect(-500, FL, 3000, 760); for (let i = 0; i < 6; i++) { const y = FL + 8 + i * i * 16 + i * 20, h = 22 + i * 26; let X = -500 - r() * 90; while (X < 2500) { const w = 110 + 60 * i * r() + 60; x.fillStyle = `rgba(${mixc([70, 76, 116], [122, 128, 168], r())},.55)`; x.beginPath(); x.roundRect(X + 4, y, w - 8, h - 5, 10); x.fill(); X += w; } } });
function wlamp(x, a, k, t) { const s = .13 * Math.sin(t * 4 + a) * (.5 + k); x.fillStyle = '#14101e'; x.fillRect(a - 4, LY - 44, 60, 9); x.save(); x.translate(a, LY - 36); x.rotate(s); x.fillStyle = '#5b3f18'; x.beginPath(); x.moveTo(-34, 44); x.quadraticCurveTo(0, -14, 34, 44); x.fill(); x.fillStyle = `rgb(${mixc([38, 40, 66], [255, 208, 130], k)})`; x.beginPath(); x.moveTo(-30, 44); x.lineTo(-38, 80); x.lineTo(-26, 124); x.lineTo(26, 124); x.lineTo(38, 80); x.lineTo(30, 44); x.fill(); x.fillStyle = '#5b3f18'; x.fillRect(-3, 44, 6, 80); x.fillRect(-32, 122, 64, 11); x.restore(); }
const m5 = t => { const d = lerp(0, 330, seg(t, 13.3, 17.6)) + 40 * ss(seg(t, 17.2, 18.4)) , st = .13 * (1 - E(t, 17.2, 18.1)); return { x: 330 + d, y: FL + 40, h: 680, face: 1, pose: { stride: st, phase: (330 + d) / (2 * .13 * 680) * Math.PI, bend: .06 + .1 * E(t, 16.2, 18) + .02 * Math.sin(t * 3), nod: .06 + .12 * E(t, 16.4, 18), na: [.72, .62 + .04 * Math.sin(t * 4)], fa: [lerp(.1, .95, E(t, 17.9, 18.8)), lerp(.2, .85, E(t, 17.9, 18.8))] } }; };
const lampP = t => { const p = handS(m5(t)); return [p[0] + 8, p[1] + 14, .1 + .16 * Math.sin(t * 4.2) + .12 * E(t, 16, 18.5)]; };
function hlamp(x, t) { const [px, py, a] = lampP(t), k = mineK(t); x.save(); x.translate(px, py); x.rotate(a); x.strokeStyle = '#b98a3e'; x.lineWidth = 5; x.beginPath(); x.arc(0, 26, 25, 3.3, 6.12); x.stroke(); x.fillStyle = '#7a5424'; x.beginPath(); x.moveTo(-30, 52); x.quadraticCurveTo(0, 8, 30, 52); x.fill(); x.fillStyle = `rgba(${mixc([54, 62, 100], [120, 74, 30], k)},.9)`; x.fillRect(-30, 52, 60, 88); x.fillStyle = 'rgba(200,220,255,.18)'; x.fillRect(-25, 56, 9, 80); if (k > .02) { const f = 1 + .1 * Math.sin(t * 19) + .06 * Math.sin(t * 31), l = -8 - 14 * E(t, 16.5, 19) + 4 * Math.sin(t * 9); [[1, '#ff9f3c'], [.62, '#ffe7a8']].forEach(([s, c]) => { x.fillStyle = c; x.beginPath(); x.moveTo(-11 * s * k, 130); x.quadraticCurveTo(-15 * s * k, 108, l * s, 130 - 58 * s * f * k); x.quadraticCurveTo(17 * s * k, 108, 11 * s * k, 130); x.fill(); }); } x.fillStyle = '#2a1c14'; x.fillRect(-2, 126, 4, 12); x.fillStyle = '#b98a3e'; [-30, -2.5, 25].forEach(q => x.fillRect(q, 52, 5, 88)); x.fillStyle = '#7a5424'; x.beginPath(); x.roundRect(-36, 138, 72, 16, 5); x.fill(); x.restore();
  const s = E(t, 19.7, 20.2); if (s > 0) { x.save(); x.lineCap = 'round'; for (let i = 0; i < 22; i++) { const u = i / 22, v = (u + t * .9) % 1; const X = px - Math.sin(a) * 60 - 170 * v * v + 16 * Math.sin(v * 9 + t * 2), Y = py + 40 - 230 * v; glowAt(x, X, Y, 12 + 34 * v, '190,200,230', .3 * s * (1 - v)); } x.restore(); } }
function scarfOn(x, f, d, t) { const J = sideJ(f.pose), N = J.N; x.save(); x.translate(f.x, f.y); x.scale(f.h * (f.face || 1), f.h); x.translate(...N); x.rotate(f.pose.bend + f.pose.nod); x.fillStyle = `rgb(${mixc([34, 104, 112], [16, 48, 62], d)})`; smooth(x, [[.05, -.1], [.076, -.06], [.072, 0], [.03, .045], [-.07, .066], [-.11, .05], [-.1, -.01], [0, -.068]]); x.fill(); x.strokeStyle = '#a98446'; x.lineWidth = .006; x.beginPath(); x.moveTo(.055, .024); x.quadraticCurveTo(-.03, .05, -.1, .046); x.stroke(); x.fillStyle = `rgb(${mixc([29, 90, 96], [14, 42, 54], d)})`; const A = [], B = []; for (let i = 0; i <= 12; i++) { const u = i / 12, Y = .03 + .05 * u + .05 * u * Math.sin(u * 5 - t * 8); A.push([-.09 - .36 * u, Y - .025]); B.unshift([-.09 - .36 * u, Y + .025]); } poly(x, [...A, ...B]); x.fill(); x.restore(); }
const S5 = [skyB, street,
 { fn: (x, t) => LX.forEach((a, i) => wlamp(x, a, lampK(t, i), t)) },
 { em: (x, t) => { LX.forEach((a, i) => { const k = lampK(t, i) * (1 + .06 * Math.sin(t * 13 + i * 2)); if (k <= 0) return; glow(x, a, LY + 46, 360, '255,176,90', .55 * k); glow(x, a, FL + 60, 250, '255,176,90', .2 * k); }); } },
 { fn: (x, t) => { x.fillStyle = `rgba(3,5,20,${.62 * dark(t)})`; x.fillRect(-500, 200, 3000, 2000); wind(x, t, 22, 500, -300, 500, 2200, 1100, -900 - 500 * 0, '190,205,245', .1 + .22 * E(t, 15.8, 17)); const d = dark(t), k = 1 - d, f = m5(t); hero(x, { ...f, lit: { amb: [16, 18, 50, lerp(.3, .62, d)], key: { side: 1, col: '255,190,110', a: .55 * mineK(t) }, rims: [{ side: 1, col: mixc([140, 165, 235], [255, 206, 140], mineK(t)), a: .7, w: .013 }, { side: -1, col: mixc([110, 130, 200], [255, 190, 120], k), a: .4, w: .011 }] }, shadow: { ...SH, a: .35 * k, sk: -.5 } });
   scarfOn(x, f, d, t); hlamp(x, t); } },
 { em: (x, t) => { const [px, py, a] = lampP(t), k = mineK(t) * (1 + .07 * Math.sin(t * 17)); if (k > .01) { glow(x, px - 100 * Math.sin(a), py + 100, 330, '255,180,96', .6 * k); glow(x, px, FL + 50, 260, '255,176,90', .22 * k); } } },
 { p: 1.25, fn: (x, t) => wind(x, t, 12, 700, -400, 400, 2400, 1300, -2200, '205,218,250', .3 * E(t, 15.8, 16.8)) }];
const cam5 = camK([[13.3, 520, 1000, 1.02], [15.6, 760, 960, 1.0], [16.6, 900, 930, 1.12], [17.6, 820, 960, 1.18], [18.5, 860, 955, 1.6], [19.6, 850, 935, 1.95], [20.9, 830, 920, 1.85]], .34);

// ---------- 6. hands out in the dark ----------
const run = (t, x0, v, a) => { const X = x0 + v * (t - 20.4); return { x: X, face: Math.sign(v), h: 700, y: FL + 60, pose: { stride: .19, phase: Math.abs(X - x0) / (2 * .19 * 700) * Math.PI + a, bend: .24 + .05 * Math.sin(t * 7 + a), nod: .1, na: [1.35 + .22 * Math.sin(t * 6.1 + a), .3 + .15 * Math.sin(t * 5)], fa: [1.6 + .22 * Math.sin(t * 5.3 + 2 + a), .1] } }; };
const NL = { amb: [18, 24, 66, .6], key: { side: 1, col: '130,160,235', a: .4 }, rims: [{ side: 1, col: '165,190,255', a: .8, w: .014 }, { side: -1, col: '110,135,215', a: .55, w: .012 }] };
const field6 = plate(2600, 1200, -700, FL - 40, 1, x => { x.fillStyle = vgrad(x, FL, 2100, [[0, '#2a3a6c'], [.4, '#1a2650'], [1, '#080c1e']]); x.beginPath(); x.moveTo(-700, 2500); for (let X = -700; X <= 1900; X += 20) x.lineTo(X, FL + 14 * Math.sin(X / 120) + 5 * Math.sin(X / 33)); x.lineTo(1900, 2500); x.fill(); const r = rng(6); for (let i = 0; i < 150; i++) { const X = -700 + r() * 2600, k = r(), y = FL + 24 + 520 * k * k; x.strokeStyle = `rgba(130,155,220,${.14 + .2 * r()})`; x.lineWidth = 2 + 2 * k; for (let j = -2; j <= 2; j++) { x.beginPath(); x.moveTo(X, y); x.quadraticCurveTo(X + j * 5 - 8, y - 16 - 24 * k, X + j * 10 - 22, y - 26 - 36 * k); x.stroke(); } } });
const S6 = [skyB, dB2, field6,
 { p: .8, fn: (x, t) => { const f2 = run(t, 60, -120, .4); hero(x, { ...f2, h: 330, y: FL + 6, lit: { ...NL, amb: [18, 28, 74, .8] } }); const f = run(t, 1130, -85, 1.5); hero(x, { ...f, h: 430, y: FL + 30, lit: { ...NL, amb: [14, 20, 58, .74] } }); } },
 { fn: (x, t) => { const f = run(t, 210, 230, 0); x.fillStyle = 'rgba(2,4,16,.5)'; x.beginPath(); x.ellipse(f.x, f.y + 4, 150, 18, 0, 0, 6.3); x.fill(); hero(x, { ...f, lit: NL }); scarfOn(x, f, 1, t); wind(x, t, 18, 800, -300, 500, 1900, 1100, -1300, '180,198,245', .3); } },
 ];
const cam6 = t => shakeC(camK([[20.3, 420, 1010, 1.45], [21.4, 560, 1010, 1.22], [22.9, 720, 1000, 1.3]], .3)(t), 4 * sh2(t, 20.6, 21, 22.4, 22.8), t);

// ---------- 7. round and round, a step from the road ----------
const LP = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.283 * 3.35 + 2.2, r = 330 * (.62 + .38 * Math.sin(a * .77 + 1)); LP.push([395 + r * Math.cos(a) * 1.02 + 60 * Math.sin(a * .31), 1080 + r * Math.sin(a) * 1.3 + 90 * Math.cos(a * .4)]); }
const R7 = route(LP, 84), roadX = y => 1010 + 70 * Math.sin((y - 300) / 420);
const field7 = plate(2300, 3100, -650, -600, 1, x => { const r = rng(17); x.fillStyle = '#5b6894'; x.fillRect(-650, -600, 2300, 3100); for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(${r() < .5 ? '40,52,100' : '136,150,196'},${.05 + .09 * r()})`; x.beginPath(); x.ellipse(-650 + r() * 2300, -600 + r() * 3100, 40 + r() * 150, 20 + r() * 60, r() * 3, 0, 6.3); x.fill(); } for (let i = 0; i < 230; i++) { const X = -650 + r() * 2300, y = -600 + r() * 3100; if (Math.abs(X - roadX(y)) < 190) continue; x.strokeStyle = `rgba(36,58,86,${.4 + .3 * r()})`; x.lineWidth = 5; for (let j = 0; j < 6; j++) { const a = j + r(); x.beginPath(); x.moveTo(X, y); x.lineTo(X + 22 * Math.cos(a), y + 22 * Math.sin(a)); x.stroke(); } }
  x.lineJoin = 'round'; x.strokeStyle = 'rgba(26,34,74,.55)'; x.lineWidth = 262; x.beginPath(); for (let y = -600; y <= 2500; y += 20) x.lineTo(roadX(y), y); x.stroke(); for (let y = -600; y < 2500; y += 74) { const n = 3; for (let j = 0; j < n; j++) { x.fillStyle = `rgb(${mixc([150, 160, 196], [204, 210, 232], r())})`; x.save(); x.translate(roadX(y) - 78 + j * 78 + 8 * (r() - .5), y + (j % 2) * 30); x.rotate(.12 * (r() - .5)); x.beginPath(); x.roundRect(-35, -32, 70, 64, 17); x.fill(); x.fillStyle = 'rgba(240,245,255,.28)'; x.fillRect(-26, -30, 52, 4); x.restore(); } }
  for (let y = -500; y < 2500; y += 330) [-1, 1].forEach(d => { const X = roadX(y) + d * 146; x.fillStyle = 'rgba(4,8,30,.5)'; x.beginPath(); x.ellipse(X - 18, y + 24, 30, 26, 0, 0, 6.3); x.fill(); x.fillStyle = '#d9dcea'; x.beginPath(); x.arc(X, y, 23, 0, 6.3); x.fill(); x.fillStyle = '#9aa3c6'; x.beginPath(); x.arc(X - 5, y + 6, 15, 0, 6.3); x.fill(); }); });
const u7 = t => (R7.length - 1) * (.3 + .7 * tr(t, [[22.4, 0], [25.9, 1]].map(k => k)) * 0 + .7 * lerp(seg(t, 22.4, 25.9), Math.sin(seg(t, 22.4, 25.9) * 1.5708), .7));
const S7 = [field7, { fn: (x, t) => { x.fillStyle = 'rgba(6,10,38,.3)'; x.fillRect(-650, -600, 2300, 3100); const u = u7(t); R7.forEach((p, i) => print(x, p[0], p[1], p[2], 1.0, i % 2 ? 1 : -1, .8 * clamp((u - .8 - i) * 1.5), 1, '26,24,48')); const m = at(R7, u); topMan(x, m[0], m[1], m[2] + .22 * Math.sin(t * 3.1), 1.85, 1, t * 5, .0); } }, { p: 1.2, fn: (x, t) => wind(x, t, 18, 900, -600, -500, 2300, 2900, -1200, '200,214,250', .26) }];
const cam7 = t => { const m = at(R7, u7(t)), k = E(t, 22.9, 24.9); return cam(lerp(m[0], 625, k), lerp(m[1], 1000, k), lerp(1.7, .92, k) + .03 * seg(t, 24.9, 26.8)); };

const SHOTS = [[0, 3.72, S1, cam1], [3.48, 7.3, S2, cam2], [7.08, 9.5, S3, cam3], [9.28, 13.75, S4, cam4], [13.45, 20.58, S5, cam5], [20.36, 22.7, S6, cam6], [22.46, DUR + 1, S7, cam7]];
EMFIX(SHOTS);
const GRADES = GR;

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
