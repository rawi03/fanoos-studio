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
const DUR = 109.8, NOFADE = true;
const HOOK = '', HOOK_END = 0, BIG = ['', -9, -9];
const CAP_Y = 250, CREDIT = '', SRC = '';
const CUES = [[0, 6.35, "قَالُواْ رَبَّنَا غَلَبَتْ عَلَيْنَا شِقْوَتُنَا", 1, [["قَالُواْ", 0.05, 0.95], ["رَبَّنَا", 0.95, 2.0], ["غَلَبَتْ", 2.0, 3.1], ["عَلَيْنَا", 3.1, 3.9], ["شِقْوَتُنَا", 3.9, 5.9]]], [6.64, 16.42, "وَكُنَّا قَوْمًا ضَالِّينَ", 1, [["وَكُنَّا", 6.7, 8.6], ["قَوْمًا", 8.6, 10.1], ["ضَالِّينَ", 10.1, 16.2]]], [16.44, 19.92, "رَبَّنَا أَخْرِجْنَا مِنْهَا", 1, [["رَبَّنَا", 16.5, 18.1], ["أَخْرِجْنَا", 18.1, 19.2], ["مِنْهَا", 19.2, 19.95]]], [19.94, 24.72, "فَإِنْ عُدْنَا فَإِنَّا ظَٰلِمُونَ", 1, [["فَإِنْ", 20.0, 20.8], ["عُدْنَا", 20.8, 21.4], ["فَإِنَّا", 21.4, 22.8], ["ظَٰلِمُونَ", 22.8, 24.5]]], [24.74, 30.82, "قَالَ اخْسَـُٔواْ فِيهَا وَلَا تُكَلِّمُونِ", 1, [["قَالَ", 24.8, 25.9], ["اخْسَـُٔواْ", 25.9, 26.8], ["فِيهَا", 26.8, 27.65], ["وَلَا", 27.65, 28.3], ["تُكَلِّمُونِ", 28.3, 30.7]]], [30.84, 35.92, "إِنَّهُ كَانَ فَرِيقٌ مِّنْ عِبَادِي", 1, [["إِنَّهُ", 30.9, 32.4], ["كَانَ", 32.4, 32.9], ["فَرِيقٌ", 32.9, 33.9], ["مِّنْ", 33.9, 34.6], ["عِبَادِي", 34.6, 35.9]]], [35.94, 39.67, "يَقُولُونَ رَبَّنَا ءَامَنَّا", 1, [["يَقُولُونَ", 36.0, 37.1], ["رَبَّنَا", 37.1, 37.95], ["ءَامَنَّا", 37.95, 39.5]]], [39.69, 44.82, "يَقُولُونَ رَبَّنَا ءَامَنَّا فَاغْفِرْ", 1, [["يَقُولُونَ", 39.75, 41.8], ["رَبَّنَا", 41.8, 42.7], ["ءَامَنَّا", 42.7, 43.65], ["فَاغْفِرْ", 43.65, 44.85]]], [44.84, 46.82, "لَنَا وَارْحَمْنَا", 1, [["لَنَا", 44.9, 45.5], ["وَارْحَمْنَا", 45.5, 46.7]]], [46.84, 51.75, "وَأَنتَ خَيْرُ الرَّٰحِمِينَ", 1, [["وَأَنتَ", 46.9, 48.6], ["خَيْرُ", 48.6, 49.45], ["الرَّٰحِمِينَ", 49.45, 51.3]]], [52.14, 55.22, "فَاتَّخَذْتُمُوهُمْ سِخْرِيًّا", 1, [["فَاتَّخَذْتُمُوهُمْ", 52.2, 54.0], ["سِخْرِيًّا", 54.0, 55.2]]], [55.24, 58.62, "حَتَّىٰ أَنسَوْكُمْ ذِكْرِي", 1, [["حَتَّىٰ", 55.3, 56.0], ["أَنسَوْكُمْ", 56.0, 57.4], ["ذِكْرِي", 57.4, 58.4]]], [58.64, 63.85, "وَكُنتُم مِّنْهُمْ تَضْحَكُونَ", 1, [["وَكُنتُم", 58.7, 60.75], ["مِّنْهُمْ", 60.75, 62.0], ["تَضْحَكُونَ", 62.0, 63.4]]], [64.64, 69.72, "إِنِّي جَزَيْتُهُمُ الْيَوْمَ بِمَا صَبَرُواْ", 1, [["إِنِّي", 64.7, 66.3], ["جَزَيْتُهُمُ", 66.3, 67.45], ["الْيَوْمَ", 67.45, 68.4], ["بِمَا", 68.4, 68.9], ["صَبَرُواْ", 68.9, 69.75]]], [69.74, 71.72, "أَنَّهُمْ", 1, [["أَنَّهُمْ", 69.8, 71.6]]], [71.74, 79.45, "أَنَّهُمْ هُمُ الْفَائِزُونَ", 1, [["أَنَّهُمْ", 71.8, 74.4], ["هُمُ", 74.4, 75.0], ["الْفَائِزُونَ", 75.0, 79.0]]], [79.54, 85.02, "قَٰلَ كَمْ لَبِثْتُمْ فِي الْأَرْضِ عَدَدَ سِنِينَ", 1, [["قَٰلَ", 79.6, 80.3], ["كَمْ", 80.3, 80.9], ["لَبِثْتُمْ", 80.9, 81.6], ["فِي", 81.6, 81.85], ["الْأَرْضِ", 81.85, 82.55], ["عَدَدَ", 82.55, 83.15], ["سِنِينَ", 83.15, 85.0]]], [85.04, 91.52, "قَالُواْ لَبِثْنَا يَوْمًا أَوْ بَعْضَ يَوْمٍ", 1, [["قَالُواْ", 85.1, 86.65], ["لَبِثْنَا", 86.65, 87.5], ["يَوْمًا", 87.5, 88.35], ["أَوْ", 88.35, 88.72], ["بَعْضَ", 88.72, 89.4], ["يَوْمٍ", 89.4, 91.4]]], [91.54, 99.82, "فَسْـَٔلِ الْعَادِّينَ", 1, [["فَسْـَٔلِ", 91.6, 92.5], ["الْعَادِّينَ", 92.5, 99.4]]], [99.84, 103.77, "قَٰلَ إِن لَّبِثْتُمْ إِلَّا قَلِيلًا", 1, [["قَٰلَ", 99.9, 100.5], ["إِن", 100.5, 101.05], ["لَّبِثْتُمْ", 101.05, 102.15], ["إِلَّا", 102.15, 102.75], ["قَلِيلًا", 102.75, 103.8]]], [103.79, 109.65, "لَّوْ أَنَّكُمْ كُنتُمْ تَعْلَمُونَ", 1, [["لَّوْ", 103.85, 104.25], ["أَنَّكُمْ", 104.25, 105.85], ["كُنتُمْ", 105.85, 107.35], ["تَعْلَمُونَ", 107.35, 109.2]]]];
const ENG = [[0, 6.35, "They said: Our Lord, our misery overcame us,"], [6.64, 16.42, "and we were a people astray."], [16.44, 19.92, "Our Lord, take us out of it;"], [19.94, 24.72, "if we go back, then we have done wrong."], [24.74, 30.82, "He says: Stay in it, humbled, and do not speak to Me."], [30.84, 35.92, "There was a group of My servants"], [35.94, 39.67, "who used to say: Our Lord, we believe,"], [39.69, 44.82, "who used to say: Our Lord, we believe, so forgive us"], [44.84, 46.82, "and have mercy on us,"], [46.84, 51.75, "for You are the best of the merciful."], [52.14, 55.22, "But you took them as a joke,"], [55.24, 58.62, "until they made you forget My remembrance,"], [58.64, 63.85, "and you used to laugh at them."], [64.64, 69.72, "Today I have rewarded them for their patience:"], [69.74, 71.72, "that they,"], [71.74, 79.45, "that they are the ones who won."], [79.54, 85.02, "He says: How many years did you stay on earth?"], [85.04, 91.52, "They say: We stayed a day, or part of a day;"], [91.54, 99.82, "ask those who keep count."], [99.84, 103.77, "He says: You stayed only a little,"], [103.79, 109.65, "if only you had known."]];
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
const gsn = v => Math.exp(-v * v);
const shakeC = (c, s, t) => { c.x += s * Math.sin(t * 71); c.y += s * Math.cos(t * 83); return c; };
function glideP(K, t, s) { let a = [0, 0, 0], w = 0; const L = u => { if (u <= K[0][0]) return K[0].slice(1); for (let i = 1; i < K.length; i++) if (u < K[i][0]) { const k = (u - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return [1, 2, 3].map(j => lerp(K[i - 1][j], K[i][j], k)); } return K[K.length - 1].slice(1); }; for (let i = -12; i <= 12; i++) { const u = i / 4, q = Math.exp(-u * u / 2), v = L(t + u * s); v.forEach((n, j) => a[j] += n * q); w += q; } return a.map(v => v / w); }
const camK = (K, s = .35) => t => { const S = glideP(K, t, s); return cam(S[0], S[1], S[2]); };
const arN = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const polyS = (P, n = 22) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const p = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let j = 0; j < n; j++) { const u = j / n; o.push([0, 1].map(d => .5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * u + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * u * u + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * u * u * u))); } } o.push(P[P.length - 1]); return o; };
const line = (x, P, c, w, close) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); if (close) x.closePath(); x.stroke(); };
const poly = (x, P, c) => { x.fillStyle = c; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); };
const ell = (x, a, b, r, s, c, rot = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, Math.max(.01, r), Math.max(.01, s), rot, 0, 6.3); x.fill(); };
const rr = (x, a, b, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
const at = (x, X, Y, s, r, f) => { x.save(); x.translate(X, Y); if (r) x.rotate(r); Array.isArray(s) ? x.scale(s[0], s[1]) : x.scale(s, s); f(); x.restore(); };
const blot = (x, X, Y, w, h, n, seed, cols) => { const r = rng(seed); for (let i = 0; i < n; i++) { x.fillStyle = cols[Math.floor(r() * cols.length)]; x.beginPath(); x.ellipse(X + r() * w, Y + r() * h, 50 + r() * 190, 30 + r() * 110, r() * 3, 0, 6.3); x.fill(); } };
// ridge of hills : Y function + fill
const hillF = (y0, a, s) => X => y0 + a * (.6 * Math.sin(X / 310 + s) + .3 * Math.sin(X / 140 + s * 2.3) + .1 * Math.sin(X / 47 + s * 5));
const hill = (x, F, bot, stops, edge, x0 = -420, x1 = 1500) => { x.fillStyle = Array.isArray(stops) ? vgrad(x, F(540) - 60, bot, stops) : stops; x.beginPath(); x.moveTo(x0, bot); for (let X = x0; X <= x1; X += 10) x.lineTo(X, F(X)); x.lineTo(x1, bot); x.fill(); if (edge) { x.strokeStyle = edge; x.lineWidth = 3; x.beginPath(); for (let X = x0; X <= x1; X += 10) X === x0 ? x.moveTo(X, F(X)) : x.lineTo(X, F(X)); x.stroke(); } };
function cloud(x, X, Y, s, c1, c2, seed) { const n = 9; for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { const u = i / (n - 1), r = s * (.2 + .24 * Math.sin(Math.PI * u) * (.7 + .6 * hsh(seed + i))); x.fillStyle = pass ? c1 : c2; x.beginPath(); x.ellipse(X + (u - .5) * s * 1.7 - (pass ? s * .03 : 0), Y - r * .45 - (pass ? s * .045 : 0), r, r * .82, 0, 0, 6.3); x.fill(); } }
function rain(x, t, k, sl = .12, col = '190,210,250', n = 150) { if (k <= 0) return; x.strokeStyle = `rgba(${col},${.42 * k})`; x.lineWidth = 2.4; x.beginPath(); for (let i = 0; i < n; i++) { const v = 1500 + 800 * hsh(i), Y = ((hsh(i * 3) * 2500 + t * v) % 2500) - 280, X = hsh(i * 7) * 1700 - 310 - Y * sl; x.moveTo(X, Y); x.lineTo(X - 70 * sl, Y + 70); } x.stroke(); }
function snow(x, t, k, n = 170) { if (k <= 0) return; for (let i = 0; i < n; i++) { const Y = ((hsh(i * 3) * 2300 + t * (90 + 120 * hsh(i))) % 2300) - 200, X = hsh(i * 7) * 1600 - 260 + 34 * Math.sin(t * (.6 + hsh(i * 2)) + i); ell(x, X, Y, 2 + 4.5 * hsh(i * 5), 2 + 4.5 * hsh(i * 5), `rgba(240,246,255,${.85 * k})`); } }
function leafP(x, X, Y, s, r, c) { x.save(); x.translate(X, Y); x.rotate(r); x.fillStyle = c; x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * .62, s, 0); x.quadraticCurveTo(0, s * .62, -s, 0); x.fill(); x.restore(); }
function blown(x, t, k, cols, n = 40, vx = 230, vy = 120) { if (k <= 0) return; x.save(); x.globalAlpha *= k; for (let i = 0; i < n; i++) { const X = ((hsh(i * 7) * 1800 + t * vx * (.7 + .6 * hsh(i))) % 1800) - 360, Y = ((hsh(i * 3) * 2000 + t * vy * (.6 + .8 * hsh(i * 5))) % 2000) - 60 + 30 * Math.sin(t * 2 + i); leafP(x, X, Y, 11 + 9 * hsh(i * 9), t * (1 + 2 * hsh(i)) + i, cols[i % cols.length]); } x.restore(); }
// branching tree. g growth 0..1, leaf 0..1, blossom 0..1, cols
function tree(x, X, Y, Hh, o = {}) { const { g = 1, leaf = 1, cols = ['#3f7a4a', '#5a9a55', '#2f6242'], bark = '#5a3e2b', seed = 3, t = 0, bloom = 0, bc = '#f3c9d3', sw = 1, dep = 6 } = o; const LV = []; const rec = (a, b, ang, len, w, d, id) => { const gg = clamp(g * (dep + 1.5) - (dep - d)); if (gg <= 0) return; const s = ang + sw * .012 * (dep - d + 1) * Math.sin(t * 1.1 + id), L = len * gg, ex = a + Math.sin(s) * L, ey = b - Math.cos(s) * L; x.strokeStyle = bark; x.lineCap = 'round'; x.lineWidth = Math.max(1.5, w * Math.min(1, .3 + g)); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.sin(ang * .5) * L * .5, b - Math.cos(ang * .5) * L * .5, ex, ey); x.stroke(); if (d <= 3) LV.push([ex, ey, id, gg]); if (d === 0) return; const n = d > 3 ? 2 : 2 + (hsh(id * 3.3 + seed) > .55 ? 1 : 0); for (let i = 0; i < n; i++) rec(ex, ey, s + (i - (n - 1) / 2) * (.46 + .26 * hsh(id * 7 + i + seed)) + .22 * (hsh(id * 5 + i * 3 + seed) - .5), len * (.72 + .14 * hsh(id * 11 + i + seed)), w * .66, d - 1, id * 3 + i + 1); }; rec(X, Y, 0, Hh * .27, Hh * .052, dep, 1);
  if (leaf > 0) LV.forEach(([a, b, id, gg]) => { const h1 = hsh(id * 1.3 + seed); if (hsh(id * 4.7) > leaf * 1.2) return; const r = Hh * .045 * (.7 + .7 * h1) * Math.min(1, leaf * 1.3) * gg; for (let q = 0; q < 6; q++) { const qa = q * 1.05 + h1 * 6, qr = q ? r * (.75 + .5 * hsh(id + q)) : 0; leafP(x, a + Math.cos(qa) * qr, b + Math.sin(qa) * qr * .8, r * .72, qa + .15 * Math.sin(t * 1.6 + id), cols[Math.floor(hsh(id * 9.1 + q * 1.7) * cols.length)]); } }); if (bloom > 0) LV.forEach(([a, b, id, gg]) => { for (let i = 0; i < 2; i++) if (hsh(id * 8.3 + i) < bloom) ell(x, a + (hsh(id + i) - .5) * Hh * .07, b + (hsh(id * 2 + i) - .5) * Hh * .06, Hh * .013 * gg, Hh * .013 * gg, bc); }); }
// ---------- hands ----------
const SK = ['#6a4433', '#b27e5b', '#d6a47c'];
function finger(x, P, w, nail) { x.lineCap = x.lineJoin = 'round'; const ln = (dx, dy, wd, c) => { x.strokeStyle = c; x.lineWidth = wd; x.beginPath(); x.moveTo(P[0][0] + dx, P[0][1] + dy); if (P.length > 2) x.quadraticCurveTo(P[1][0] + dx, P[1][1] + dy, P[2][0] + dx, P[2][1] + dy); else x.lineTo(P[1][0] + dx, P[1][1] + dy); x.stroke(); }; ln(0, 0, w + 7, SK[0]); ln(0, 0, w, SK[1]); ln(-w * .13, -w * .04, w * .56, 'rgba(214,164,124,.75)');
  if (nail) { const e = P[P.length - 1], b = P[P.length - 2], a = Math.atan2(e[1] - b[1], e[0] - b[0]); x.save(); x.translate(e[0], e[1]); x.rotate(a); x.fillStyle = '#e9c3a4'; x.strokeStyle = 'rgba(110,64,44,.6)'; x.lineWidth = 3; x.beginPath(); x.roundRect(-w * .28, -w * .29, w * .62, w * .58, w * .24); x.fill(); x.stroke(); x.restore(); } }
// back of a flat right hand, fingers up; wrist about (0,230). sl = sleeve colour
function handBack(x, sl = '#e6dfd1', curl = 0) { const sd = 'rgba(30,34,70,.3)'; poly(x, [[-112, 210], [-170, 1500], [230, 1500], [118, 200]], sl); poly(x, [[40, 206], [60, 1500], [230, 1500], [118, 200]], sd); finger(x, [[-90, 80], [-170, 20], [-196 + 60 * curl, -70 + 40 * curl]], 68, 1); [[-74, -60, -92, -240, 62], [-22, -70, -28, -282, 66], [32, -66, 40, -262, 64], [82, -48, 106, -196, 56]].forEach(f => finger(x, [[f[0], f[1] + 50], [lerp(f[2], f[0], curl * .5), lerp(f[3], f[1], curl * .62)]], f[4], 1)); x.fillStyle = SK[1]; x.beginPath(); x.moveTo(-104, 230); x.bezierCurveTo(-120, 100, -122, 0, -100, -70); x.bezierCurveTo(-50, -110, 60, -110, 108, -50); x.bezierCurveTo(124, 40, 112, 120, 104, 230); x.closePath(); x.fill(); const gr = x.createLinearGradient(-120, 0, 120, 0); gr.addColorStop(0, 'rgba(236,190,150,.5)'); gr.addColorStop(1, 'rgba(70,40,44,.5)'); x.fillStyle = gr; x.fill(); x.strokeStyle = 'rgba(110,64,46,.4)'; x.lineWidth = 4; [-52, 2, 54].forEach(q => { x.beginPath(); x.moveTo(q, -40); x.lineTo(q * .8, 60); x.stroke(); }); x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.moveTo(-122, 176); x.quadraticCurveTo(0, 206, 126, 168); x.lineTo(130, 236); x.quadraticCurveTo(0, 270, -126, 244); x.closePath(); x.fill(); }
// a closed hand seen from the side, holding something at (0,0); arm leaves along angle a
function gripHand(x, a, sl = '#e6dfd1', s = 1) { x.save(); x.scale(s, s); x.rotate(a); poly(x, [[120, -78], [1500, -170], [1500, 190], [120, 86]], sl); poly(x, [[120, 20], [1500, 40], [1500, 190], [120, 86]], 'rgba(30,34,70,.3)'); x.fillStyle = SK[0]; x.beginPath(); x.roundRect(-64, -88, 220, 180, 70); x.fill(); x.fillStyle = SK[1]; x.beginPath(); x.roundRect(-59, -83, 210, 170, 66); x.fill(); [-58, -18, 22, 60].forEach((y, i) => finger(x, [[60, y], [-20, y - 4], [-46 + 8 * (i === 3), y + 6]], 42)); finger(x, [[90, -66], [20, -108], [-40, -92]], 46, 1); poly(x, [[112, -88], [150, -92], [150, 98], [112, 92]], 'rgba(255,255,255,.55)'); x.restore(); }
function lampS(x, cx, by, s, t) { x.save(); x.translate(cx, by); x.scale(s, s); x.fillStyle = '#7a5426'; x.beginPath(); x.moveTo(-46, 0); x.quadraticCurveTo(-60, -44, 0, -50); x.quadraticCurveTo(60, -44, 46, 0); x.fill(); x.fillStyle = '#c0913f'; x.fillRect(-22, -62, 44, 14); x.fillStyle = 'rgba(255,214,150,.24)'; x.beginPath(); x.moveTo(-22, -62); x.bezierCurveTo(-56, -110, -24, -150, -18, -190); x.lineTo(18, -190); x.bezierCurveTo(24, -150, 56, -110, 22, -62); x.fill(); x.strokeStyle = 'rgba(255,230,180,.5)'; x.lineWidth = 3; x.stroke(); const f = 1 + .06 * Math.sin(t * 9) + .04 * Math.sin(t * 15); x.fillStyle = '#ffd98a'; x.beginPath(); x.moveTo(-11, -70); x.quadraticCurveTo(-14, -92, 2 * Math.sin(t * 7), -122 * f); x.quadraticCurveTo(14, -92, 11, -70); x.fill(); x.restore(); }
const lampEm = (cx, cy, r, a = .4) => ({ em: (x, t) => glow(x, cx, cy, r * (1 + .03 * Math.sin(t * 8)), '255,170,84', a) });
function lantern(x, X, Y, s, sw, t, on = 1) { x.save(); x.translate(X, Y); x.rotate(sw); x.scale(s, s); x.strokeStyle = '#33261a'; x.lineWidth = 4; x.beginPath(); x.arc(0, 14, 16, Math.PI, 0); x.stroke(); rr(x, -22, 14, 44, 12, 4, '#6b4a1e'); rr(x, -20, 26, 40, 50, 5, on ? `rgba(255,${200 + 14 * Math.sin(t * 9)},118,${.35 + .65 * on})` : '#2a2a34'); x.fillStyle = '#5a3d18'; [-20, -2, 16].forEach(q => x.fillRect(q, 26, 4, 50)); rr(x, -25, 74, 50, 11, 4, '#6b4a1e'); x.restore(); if (on > 0) glow(x, X - 50 * s * Math.sin(sw), Y + 50 * s, 170 * s, '255,176,90', .5 * on); }
// ---------- people ----------
const pal = (robe, far, head = '#f8f4ea') => ({ robe, far, head });
const BROWN = pal('#8d6b4c', '#6b4f38'), GREENP = pal('#2f5d50', '#234539'), BLUEP = pal('#4d6a94', '#3a5072'), GREYP = pal('#8f9099', '#6d6e78'), SANDP = pal('#c9ab7c', '#a3875f'), PLUM = pal('#6d5674', '#523f58');
const DAY = (s = 1) => ({ amb: [255, 214, 160, .1], key: { side: s, col: '255,240,206', a: .45 }, rims: [{ side: s, col: '255,246,220', a: .75, w: .009 }, { side: -s, col: '110,130,170', a: .35, w: .009 }] });
const DUSK = (s = 1) => ({ amb: [50, 40, 78, .36], key: { side: s, col: '255,196,140', a: .42 }, rims: [{ side: s, col: '255,214,160', a: .75, w: .009 }, { side: -s, col: '120,130,200', a: .4, w: .009 }] });
const NIGHT = (s = 1) => ({ amb: [18, 26, 54, .5], key: { side: s, col: '160,186,246', a: .36 }, rims: [{ side: s, col: '180,204,255', a: .65, w: .009 }, { side: -s, col: '90,110,180', a: .35, w: .009 }] });
const LAMPL = (s = 1) => ({ amb: [30, 26, 44, .46], key: { side: s, col: '255,190,116', a: .46 }, rims: [{ side: s, col: '255,206,140', a: .7, w: .008 }, { side: -s, col: '110,140,200', a: .35, w: .008 }] });
const GREY = (s = 1) => ({ amb: [58, 70, 92, .34], key: { side: s, col: '206,220,236', a: .3 }, rims: [{ side: s, col: '222,232,246', a: .55, w: .008 }] });
const walkP = (d, h, st = .13) => ({ stride: st, phase: d / (2 * st * h) * Math.PI });
const DSH = { a: .3, sk: -.8, sy: .16, blur: 5 };
const gradeTop = (a = .8) => (g, t) => { const gr = g.createLinearGradient(0, 0, 0, 580); gr.addColorStop(0, `rgba(4,6,16,${a})`); gr.addColorStop(.62, `rgba(4,6,16,${a * .74})`); gr.addColorStop(1, 'rgba(4,6,16,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 580); };
const gradeGrain = (g, t) => { g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .45; const f = Math.floor(t * 30); g.translate(-((f * 73) % 256), -((f * 151) % 256)); g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W + 256, H + 256); g.restore(); };
const gradeEng = (g, t) => { if (NOSUB) return; for (const [a, b, s] of ENG) { const k = E(t, a, a + .2) * (1 - E(t, b - .15, b)); if (k <= 0) continue; g.save(); g.globalAlpha = k; g.direction = 'ltr'; g.font = 'italic 500 42px Lora'; g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 14; g.fillStyle = '#f3ead6'; const tw = g.measureText(s).width; if (tw > 930) g.font = `italic 500 ${Math.floor(42 * 930 / tw)}px Lora`; g.fillText(s, W / 2, 342); g.restore(); } };
const damp = L => L.forEach(S => { if (S.dmp) return; S.dmp = 1; S.forEach(l => { if (l.em) { const f = l.em; l.em = (x, t) => { let a = 1; for (const q of SHOTS) if (q[2] === S && t >= q[0] && t < q[1]) a = (q[0] > 0 ? E(t, q[0], q[0] + .4) : 1) * (q[1] < DUR ? 1 - E(t, q[1] - .4, q[1]) : 1); if (a <= 0) return; x.save(); x.globalAlpha = (x === bl ? .3 : 1) * a; f(x, t); x.restore(); }; } }); });
const flat = (draw, w = 1700, h = 2300, x0 = -310, y0 = -100) => plate(w, h, x0, y0, 1, draw);
const skyP = (st, y1 = 1500, extra) => flat(x => { x.fillStyle = vgrad(x, -100, y1, st); x.fillRect(-310, -100, 1700, 2300); if (extra) extra(x); });
const F = f => ({ fn: f });
// open palm facing us, fingers up, wrist at (0,0); thumb on the left (mirror with scale -1)
function palmHand(x, sl = '#d9d3c6', c = 0) { finger(x, [[-100, -90], [-262, -190], [-286 + 30 * c, -340]], 88); [[-118, -330, -160, -480, -140, -585, 76], [-42, -345, -58, -530, -44, -655, 82], [36, -340, 48, -520, 44, -628, 78], [106, -315, 146, -440, 146, -520, 66]].forEach(f => { finger(x, [[f[0], f[1] + 60], [f[2], f[3] + 40 * c], [f[4], f[5] + 130 * c]], f[6]); x.strokeStyle = 'rgba(104,58,44,.5)'; x.lineWidth = 3.5; [.36, .68].forEach(u => { const px = lerp(f[0], f[4], u) + (f[2] - lerp(f[0], f[4], .5)) * 2 * u * (1 - u), py = lerp(f[1], f[5] + 130 * c, u); x.beginPath(); x.moveTo(px - f[6] * .34, py); x.quadraticCurveTo(px, py + 9, px + f[6] * .34, py); x.stroke(); }); });
  const body = () => { x.beginPath(); x.moveTo(-150, 700); x.bezierCurveTo(-150, 500, -122, 200, -114, 30); x.bezierCurveTo(-120, -60, -160, -130, -164, -250); x.bezierCurveTo(-166, -330, -150, -372, -110, -376); x.bezierCurveTo(-40, -392, 70, -390, 120, -362); x.bezierCurveTo(152, -340, 158, -260, 156, -180); x.bezierCurveTo(154, -90, 120, -40, 112, 30); x.bezierCurveTo(118, 200, 150, 500, 158, 700); x.closePath(); };
  body(); x.strokeStyle = SK[0]; x.lineWidth = 8; x.stroke(); x.fillStyle = SK[1]; x.fill(); x.save(); body(); x.clip(); const gr = x.createLinearGradient(-160, 0, 170, 0); gr.addColorStop(0, 'rgba(236,190,148,.7)'); gr.addColorStop(.45, 'rgba(214,164,124,.4)'); gr.addColorStop(1, 'rgba(70,40,40,.5)'); x.fillStyle = gr; x.fillRect(-300, -500, 700, 1300); glowAt(x, -96, -190, 130, '236,190,150', .5); ell(x, 10, -190, 66, 110, 'rgba(110,62,48,.16)', .1); x.strokeStyle = 'rgba(112,62,46,.6)'; x.lineWidth = 4.5; [[-150, -260, -20, -250, 130, -300], [-156, -290, -40, -190, 100, -180], [-64, -372, -120, -190, -34, -30], [-104, -4, 0, 16, 104, -6]].forEach(q => { x.beginPath(); x.moveTo(q[0], q[1]); x.quadraticCurveTo(q[2], q[3], q[4], q[5]); x.stroke(); }); x.restore();
  poly(x, [[-150, 190], [150, 186], [260, 1700], [-260, 1700]], sl); poly(x, [[50, 188], [150, 186], [260, 1700], [110, 1700]], 'rgba(30,34,70,.28)'); line(x, [[-148, 206], [0, 222], [149, 202]], 'rgba(120,96,60,.6)', 6); }
{ const fl = document.fonts.load.bind(document.fonts); document.fonts.load = f => Promise.all([fl(f, 'ق'), fl('700 64px Amiri', 'ق'), fl('italic 500 42px Lora', 'a')]); }

const mixL = (A, B, k) => { const c = (a, b) => { const p = q => q.split(',').map(Number); return mixc(p(a), p(b), k); }, m = (a, b) => lerp(a, b, k); return { amb: A.amb.map((v, i) => i < 3 ? Math.round(m(v, B.amb[i])) : m(v, B.amb[i])), key: { side: B.key.side, col: c(A.key.col, B.key.col), a: m(A.key.a, B.key.a) }, rims: B.rims.map((r, i) => { const q = A.rims[i] || { ...r, a: 0 }; return { side: r.side, col: c(q.col, r.col), a: m(q.a, r.a), w: r.w }; }) }; };
const mixHx = (a, b, k) => { const h = q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)); return `rgb(${mixc(h(a), h(b), k)})`; };
// ===== المؤمنون ١٠٦-١١٤ : one square, one café, one quiet man, four seasons =====
const SEA = { sp: { sky: [[0, '#5aa4d8'], [.6, '#bfe3ee'], [1, '#f7f0cf']], h: ['#a9c98a', '#7fa866'], g: ['#d8c49a', '#a88a62'], w: ['#efd9ae', '#d2b07c'], aw: ['#c8553d', '#f3e6cf'] }, su: { sky: [[0, '#3c8fd0'], [.6, '#a6daf0'], [1, '#fff3c4']], h: ['#c9b26a', '#a58d4c'], g: ['#ecd59d', '#c49d62'], w: ['#fbe7b8', '#e0bd82'], aw: ['#c8553d', '#fbeed4'] }, au: { sky: [[0, '#6d7fa0'], [.6, '#d8b79a'], [1, '#f2d3a0']], h: ['#a9713f', '#7d5230'], g: ['#c49a6a', '#8a6442'], w: ['#e2bd8a', '#b98a58'], aw: ['#9c4a35', '#e8d3b0'] }, wi: { sky: [[0, '#6f8098'], [.6, '#b9c6d2'], [1, '#e2e6e6']], h: ['#dfe7ee', '#b9c6d4'], g: ['#eef2f6', '#a9b8c8'], w: ['#cfc9c0', '#9c9da2'], aw: ['#8d5147', '#e6e4e0'] }, ni: { sky: [[0, '#060c22'], [.6, '#16305c'], [1, '#3a5a84']], h: ['#1a2c50', '#101d38'], g: ['#2c3850', '#0c1222'], w: ['#3a4766', '#25304c'], aw: ['#54323e', '#5d6684'] } };
const GY_ = 1420;
const square = (s, closed) => { const c = SEA[s]; return skyP(c.sky, 1350, x => { if (s === 'ni') { starsOn(x, 420, 6, -310, -100, 1700, 1200); ell(x, 230, 470, 40, 40, '#eef3ff'); } else { cloud(x, 820, 560, 360, 'rgba(255,255,255,.8)', 'rgba(200,214,230,.8)', 4); cloud(x, 300, 420, 260, 'rgba(255,255,255,.7)', 'rgba(200,214,230,.7)', 7); } hill(x, hillF(1130, 70, 3), 2200, c.h.map((q, i) => [i, q]), 'rgba(255,255,255,.25)');
  // houses far right
  [[700, 150, 250], [840, 170, 330], [1000, 200, 220], [1190, 220, 300]].forEach(([X, w, h], i) => { x.fillStyle = mixH(c.w[1], c.w[0], i % 2 * .5); x.fillRect(X, 1300 - h, w, h + 120); x.fillStyle = 'rgba(40,30,40,.35)'; for (let k = 0; k < 4; k++) rr(x, X + 24 + (k % 2) * 70, 1330 - h + (k >> 1) * 90, 32, 50, [16, 16, 0, 0], 'rgba(50,40,50,.45)'); if (s === 'wi') { x.fillStyle = '#f7fafc'; x.fillRect(X - 6, 1292 - h, w + 12, 16); } });
  x.fillStyle = vgrad(x, GY_ - 60, 2200, [[0, c.g[0]], [1, c.g[1]]]); x.fillRect(-310, GY_ - 60, 1700, 900); const r = rng(5); for (let i = 0; i < 60; i++) ell(x, -300 + r() * 1700, GY_ + r() * 700, 30 + r() * 70, 6 + r() * 12, s === 'wi' ? 'rgba(255,255,255,.35)' : 'rgba(60,36,20,.09)');
  // cafe
  x.fillStyle = vgrad(x, 560, GY_, [[0, c.w[0]], [1, c.w[1]]]); x.fillRect(-310, 620, 930, GY_ - 620); x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(560, 620, 60, GY_ - 620); x.fillStyle = c.w[1]; x.fillRect(-310, 590, 950, 36); if (s === 'wi') { x.fillStyle = '#f7fafc'; x.fillRect(-310, 572, 955, 22); } [60, 260, 460].forEach(X => rr(x, X, 690, 90, 140, [44, 44, 0, 0], 'rgba(60,44,50,.55)')); rr(x, 40, 1010, 220, 350, 6, closed ? '#6b5240' : '#4a3226'); rr(x, 330, 1010, 230, 200, 6, closed ? '#6b5240' : '#4a3226'); if (closed) { x.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 1022; y < 1355; y += 22) { x.fillRect(40, y, 220, 6); if (y < 1200) x.fillRect(330, y, 230, 6); } } else { x.fillStyle = 'rgba(255,196,110,.5)'; x.fillRect(52, 1022, 196, 338); x.fillRect(342, 1022, 206, 176); }
  for (let i = 0; i < 12; i++) poly(x, [[20 + i * 48, 900], [68 + i * 48, 900], [62 + i * 52, 1000], [10 + i * 52, 1000]], c.aw[i % 2]); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(12, 996, 620, 12);
  // garden plot
  if (s !== 'wi') { x.fillStyle = s === 'ni' ? '#1b2c33' : s === 'su' ? '#94a35a' : s === 'au' ? '#a58a4c' : '#86b063'; x.beginPath(); x.ellipse(880, GY_ + 90, 270, 66, 0, 0, 6.3); x.fill(); } }); };
const mixH = (a, b, k) => { const h = q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)); return `rgb(${mixc(h(a), h(b), k)})`; };
const table = (x, X, Y, s = 1) => at(x, X, Y, s, 0, () => { ell(x, 0, 4, 120, 14, 'rgba(0,0,0,.22)'); rr(x, -8, -110, 16, 110, 4, '#5a3a26'); rr(x, -56, -8, 112, 12, 5, '#5a3a26'); ell(x, 0, -112, 112, 17, '#8d5f3c'); ell(x, 0, -116, 104, 13, '#a87448'); [[-52, 0], [40, 1]].forEach(q => { rr(x, q[0], -152, 24, 36, 5, 'rgba(180,84,40,.9)'); }); });
const stool = (x, X, Y) => { rr(x, X - 40, Y - 74, 80, 14, 4, '#6b4630'); rr(x, X - 34, Y - 64, 10, 64, 2, '#54361f'); rr(x, X + 24, Y - 64, 10, 64, 2, '#54361f'); };
const CREW = [[110, 1, BROWN], [330, -1, BLUEP], [480, -1, PLUM], [-60, 1, GREYP]];
const laugh = (t, i) => Math.max(0, Math.sin(t * 5.2 + i * 1.3)) * (.6 + .4 * Math.sin(t * .9 + i));
function crew(x, t, Lt, o = {}) { CREW.forEach(([X, f, p], i) => { if (o.n !== undefined && i >= o.n) return; const l = o.calm ? 0 : laugh(t, i), h = 520; stool(x, X, 1500 + (i % 2) * 14); hero(x, { x: X, y: 1470 + (i % 2) * 14 - 5 * l, h, face: o.look && i !== 2 ? 1 : f, pose: { kneel: 1, bend: -.06 - .13 * l, nod: -.06 - .22 * l, na: o.look && i !== 2 ? [1.35 + .08 * Math.sin(t * 4 + i), .1] : [.6 + .3 * l, .9 + .5 * l], fa: [.5, .8 + .6 * l], pal: p }, lit: Lt, shadow: null }); }); table(x, 220, 1530, 1.1); }
const WX = 900, WYt = 1500;
function bucket(x, X, Y, s, sw) { at(x, X, Y, s, sw, () => { x.strokeStyle = '#4a4e5c'; x.lineWidth = 5; x.beginPath(); x.moveTo(-34, 44); x.quadraticCurveTo(0, -30, 34, 44); x.stroke(); poly(x, [[-40, 40], [40, 40], [30, 112], [-30, 112]], '#7d8798'); ell(x, 0, 40, 40, 10, '#9fd0e8'); }); }
// 1 dice on the board
const boardP = flat(x => { x.fillStyle = vgrad(x, -100, 2200, [[0, '#6e4428'], [1, '#3a2114']]); x.fillRect(-310, -100, 1700, 2300); rr(x, -160, 420, 1400, 1300, 30, '#4a2a18'); rr(x, -120, 460, 1320, 1220, 16, '#c99a5e'); for (let i = 0; i < 12; i++) { const X = -120 + i * 110; poly(x, [[X, 460], [X + 110, 460], [X + 55, 960]], i % 2 ? '#7d3a2a' : '#f0dcb2'); poly(x, [[X, 1680], [X + 110, 1680], [X + 55, 1180]], i % 2 ? '#f0dcb2' : '#7d3a2a'); } [[80, 540, 0], [80, 640, 0], [80, 740, 0], [740, 1600, 1], [740, 1500, 1], [960, 1600, 0], [410, 1600, 1], [410, 1500, 1], [410, 1400, 1], [960, 540, 1], [960, 640, 1]].forEach(([X, Y, c]) => { ell(x, X + 5, Y + 9, 48, 48, 'rgba(0,0,0,.35)'); ell(x, X, Y, 48, 48, c ? '#2b2430' : '#f2ead8'); ell(x, X, Y, 30, 30, c ? '#3d3444' : '#ddd0b4'); }); x.fillStyle = vgrad(x, -100, 700, [[0, 'rgba(255,240,200,.2)'], [1, 'rgba(255,240,200,0)']]); x.fillRect(-310, -100, 1700, 900); });
function die(x, X, Y, s, r, n, z) { ell(x, X + 14 + z * .5, Y + 20 + z, 70 * s, 62 * s, `rgba(0,0,0,${.4 / (1 + z / 90)})`); at(x, X, Y - z, s * (1 + z / 900), r, () => { rr(x, -62, -62, 124, 124, 24, '#d7c6a4'); rr(x, -58, -60, 112, 112, 22, '#fdf6e4'); ({ 1: [[0, 0]], 3: [[-30, -30], [0, 0], [30, 30]], 5: [[-30, -30], [30, -30], [0, 0], [-30, 30], [30, 30]], 6: [[-30, -32], [30, -32], [-30, 0], [30, 0], [-30, 32], [30, 32]] })[n].forEach(p => ell(x, p[0] - 2, p[1] - 4, 11, 11, '#3a2430')); }); }
const bnc = u => u < .4 ? 340 * (1 - (u / .4) ** 2) : u < .75 ? 150 * (1 - ((u - .575) / .175) ** 2) : u < 1 ? 46 * (1 - ((u - .875) / .125) ** 2) : 0;
const DICE = [boardP, F((x, t) => { [[0, 560, 1180, 720, 860, 5.2, 6], [.18, 300, 1420, 420, 1010, -6.4, 5]].forEach(([d, X0, Y0, X1, Y1, sp, n]) => { const u = clamp((t + .34 - d) / 1.7), e = 1 - (1 - u) ** 2; die(x, lerp(X0, X1, e), lerp(Y0, Y1, e), 1.5, sp * (1 - e) + .3, u < .4 ? 3 : u < .7 ? 1 : n, bnc(u)); }); const k = E(t, 1.7, 2.5); if (k > 0) { x.save(); x.translate(lerp(1500, 846, k), lerp(1000, 900, k)); gripHand(x, .35, '#6d5674', .95); x.restore(); } })];
const camDI = t => shakeC(camK([[-.5, 560, 1050, 1.5], [.7, 580, 960, 1.15], [2.2, 600, 920, 1.25], [4, 640, 880, 1.6]], .3)(t), 9 * (sh2(t, .3, .36, .4, .6) + .5 * sh2(t, .86, .92, .96, 1.2)), t);
// 2 spring
const plant = (x, t, o) => tree(x, WX, 1500, o.H, { t, ...o });
const SPR = [square('sp'), F((x, t) => { crew(x, t, DAY(1), {}); const dg = Math.sin(t * 2.6); hero(x, { x: 760, y: 1530, h: 560, face: 1, pose: { bend: .32 + .1 * dg, nod: .1, na: [.75 + .12 * dg, .5], fa: [.95 + .12 * dg, .3], pal: PAL_M }, lit: DAY(1), shadow: DSH }); line(x, [[848, 1240 + 16 * dg], [905, 1500 + 22 * dg]], '#7a5232', 12); poly(x, [[888, 1490 + 22 * dg], [926, 1482 + 22 * dg], [934, 1536 + 22 * dg], [904, 1544 + 22 * dg]], '#7d8798'); ell(x, 930, 1545, 80, 20, '#5a3d28'); ell(x, 1010, 1540, 46, 26, '#6b4a30'); for (let i = 0; i < 6; i++) { const q = (t * .83 + i / 6) % 1; ell(x, 940 + 70 * q, 1510 - 100 * Math.sin(q * 3.14), 8, 6, `rgba(90,58,36,${1 - q})`); } blown(x, t, .7, ['#f7d3dc', '#fbe8ec'], 16, 120, 70); })];
const camSP = camK([[3.6, 220, 1280, 1.8], [5.8, 270, 1250, 1.5], [7.4, 520, 1210, 1.2], [10.4, 830, 1290, 1.6]], .5);
// 3 sapling in the earth
const earthP = skyP(SEA.sp.sky, 1100, x => { cloud(x, 260, 640, 330, 'rgba(255,255,255,.85)', 'rgba(206,222,236,.85)', 3); hill(x, hillF(1010, 40, 1), 2200, ['#a9c98a', '#7fa866'].map((c, i) => [i, c])); x.fillStyle = vgrad(x, 1180, 2200, [[0, '#7a5638'], [1, '#3a2418']]); x.fillRect(-310, 1200, 1700, 1100); const r = rng(8); for (let i = 0; i < 170; i++) ell(x, -300 + r() * 1700, 1220 + r() * 800, 5 + r() * 20, 4 + r() * 10, r() < .5 ? 'rgba(30,18,10,.3)' : 'rgba(190,150,110,.22)'); ell(x, 540, 1390, 250, 56, '#2f1c12'); });
SEA.sp.h = SEA.sp.h; const SAP = [earthP, F((x, t) => { const d = E(t, 9.9, 11.6), Y = lerp(1080, 1390, d); tree(x, 540, Y + 30, 520, { g: .62, leaf: 1, dep: 4, seed: 9, t, cols: ['#6fae52', '#8cc968', '#589a48'], sw: 2 }); ell(x, 540, 1440, lerp(20, 210, E(t, 11.8, 13.2)), lerp(6, 70, E(t, 11.8, 13.2)), '#6b4a30'); const o = E(t, 11.8, 12.8); [-1, 1].forEach(s => { const py = 5 * Math.sin(t * 6 + s) * o; x.save(); x.translate(540 + s * lerp(120, 190, o) + s * 700 * E(t, 13.4, 14.4), lerp(Y - 40, 1420, o) + py); x.scale(-s * .86, .86); x.rotate(-.25 + .3 * o); finger(x, [[-160, 0], [-40, 10], [70, -10]], 62, 1); finger(x, [[-160, 50], [-30, 66], [90, 40]], 62, 1); finger(x, [[-160, 100], [-40, 122], [66, 96]], 60, 1); finger(x, [[-160, -30], [-80, -90], [10, -110]], 60, 1); rr(x, -290, -70, 190, 220, 70, SK[1]); poly(x, [[-250, -90], [-1200, -260], [-1200, 260], [-250, 170]], '#efe9dc'); poly(x, [[-250, 90], [-1200, 120], [-1200, 260], [-250, 170]], 'rgba(60,60,90,.25)'); x.restore(); }); const w = sh2(t, 13.6, 14.2, 15.8, 16.4); if (w > 0) { x.save(); x.globalAlpha = E(w, 0, .6); at(x, 850 + 240 * (1 - w), 900 - 60 * (1 - w), 1.6, -.5 * w, () => { rr(x, -20, -70, 150, 130, 20, '#7d8798'); poly(x, [[-20, 20], [-130, -50], [-140, -30], [-20, 50]], '#69738a'); x.strokeStyle = '#69738a'; x.lineWidth = 14; x.beginPath(); x.arc(130, -5, 44, -1.4, 1.4); x.stroke(); }); x.restore(); for (let i = 0; i < 40; i++) { const q = (t * 1.7 + i / 40) % 1; ell(x, 640 - 40 * q - 70 * hsh(i) * (.4 + q), 930 + 480 * q * q + 20 * q, 4, 11, `rgba(190,228,250,${.9 * w})`); } } })];
const camSA = camK([[9.8, 540, 1170, 1.2], [12.4, 540, 1290, 1.45], [14.4, 570, 1170, 1.2], [16.6, 550, 1150, 1.4]], .5);
// 4 summer
const SUM = [square('su'), F((x, t) => { plant(x, t, { H: 460, g: .85, dep: 5, cols: ['#5f9a48', '#7db45a', '#4b8540'] }); crew(x, t, DAY(-1), { look: 1 }); const d = (t - 16) * 88, X = 150 + d, h = 640, P = walkP(d, h); hero(x, { x: X, y: 1660, h, face: 1, pose: { ...P, bend: .06, nod: .12, na: [-.06, .1], fa: [.08, .1] }, lit: DAY(-1), shadow: DSH }); bucket(x, X - 30, 1660 - h * .43, 1.05, .08 * Math.sin(d / 40)); bucket(x, X + 74, 1652 - h * .43, .95, .08 * Math.sin(d / 40 + 1)); for (let i = 0; i < 5; i++) { const q = (t * 1.3 + i / 5) % 1; ell(x, X + (i % 2 ? 74 : -30) + 30 * hsh(i), 1500 + 150 * q, 5, 8, `rgba(150,210,240,${1 - q})`); } })];
const camSU = camK([[16, 230, 1310, 1.6], [19, 430, 1300, 1.4], [22, 680, 1290, 1.4], [25, 850, 1270, 1.5]], .5);
// 5 storm, shutter
const stormP = flat(x => { x.fillStyle = vgrad(x, -100, 1500, [[0, '#2e3948'], [1, '#55616e']]); x.fillRect(-310, -100, 1700, 1700); const r = rng(9); for (let i = 0; i < 100; i++) { x.strokeStyle = `rgba(20,26,36,${.1 + r() * .14})`; x.lineWidth = 3; x.strokeRect(-310 + Math.floor(r() * 14) * 122, -100 + Math.floor(r() * 26) * 62, 122, 62); } rr(x, 180, 480, 720, 1020, 10, '#2a211e'); x.fillStyle = vgrad(x, 1500, 2200, [[0, '#4a5563'], [1, '#161c26']]); x.fillRect(-310, 1500, 1700, 700); for (let i = 0; i < 14; i++) ell(x, -200 + r() * 1500, 1560 + r() * 400, 60 + r() * 120, 8 + r() * 14, 'rgba(170,190,214,.16)'); });
const STORM = [stormP, F((x, t) => { const dn = E(t, 24.95, 25.95), y = lerp(560, 1500, dn); x.fillStyle = vgrad(x, 480, 1500, [[0, '#8f6236'], [1, '#d99f58']]); x.fillRect(200, 500, 680, 1000); SIL(x, 380, 1490, 640, 1, { nod: -.1, na: [1, .8] }); SIL(x, 690, 1490, 620, -1, { na: [.6, 1.4] }); rr(x, 190, 490, 700, y - 490, 4, '#5f6b78'); x.fillStyle = 'rgba(14,20,30,.4)'; for (let q = y - 14; q > 494; q -= 40) x.fillRect(190, q - 8, 700, 9); x.fillStyle = 'rgba(200,216,232,.25)'; for (let q = y - 14; q > 494; q -= 40) x.fillRect(190, q + 1, 700, 4); rr(x, 180, y - 18, 720, 26, 5, '#394450'); for (let i = 0; i < 12; i++) poly(x, [[130 + i * 68, 380], [198 + i * 68, 380], [198 + i * 70, 500], [124 + i * 70, 500]], i % 2 ? '#79848f' : '#5a3a3c'); const k = E(t, 26.2, 27.4); if (k > 0) { const b = Math.max(0, Math.sin(t * 6)) * E(t, 26.9, 27.4) * (1 - E(t, 28.4, 29.3)), dr = E(t, 28.5, 29.8); hero(x, { x: lerp(1300, 700, k), y: 1640, h: 820, face: -1, pose: { ...walkP(lerp(600, 0, k), 820), bend: .04 + .06 * dr, nod: .05 + .36 * dr, na: [lerp(1.5 + .1 * b, .1, dr), lerp(.35 + .5 * b, .1, dr)], fa: [.1, .1], pal: PLUM }, lit: GREY(1), shadow: null }); } rain(x, t, 1, .2, '200,216,236', 170); })];
const SIL = (x, X, Y, h, face, pose, view, a = .75) => hero(x, { x: X, y: Y, h, face, view, pose, only: 'silh', col: '#3a1f14', a });
const camSM = t => shakeC(camK([[24.4, 540, 1050, 1.0], [26, 540, 1100, 1.1], [28.4, 600, 1150, 1.3], [31.2, 640, 1080, 1.45]], .45)(t), 10 * sh2(t, 25.75, 25.85, 25.95, 26.4), t);
// 6 night, alone with his Lord
const ND_ = [square('ni', 1), F((x, t) => { x.save(); plant(x, t, { H: 560, g: .92, dep: 5, cols: ['#1c3c40', '#24504c', '#142c34'], bark: '#1c1a22' }); x.restore(); lantern(x, 560, 1440, .9, 0, t); hero(x, { x: 740, y: 1600, h: 1000, view: 'back', pose: { sit: 1, up: .1 + .03 * Math.sin(t), la: [.55, 1.85], ra: [.55, 1.85] }, lit: { amb: [18, 26, 54, .46], key: { side: -1, col: '255,190,116', a: .3 }, rims: [{ side: -1, col: '255,200,130', a: .6, w: .008 }, { side: 1, col: '170,196,250', a: .5, w: .008 }] } }); }), { em: (x, t) => { for (let i = 0; i < 16; i++) { const a = .5 + .5 * Math.sin(t * (1 + hsh(i)) + i * 2); glow(x, 200 + 800 * hsh(i * 3) + 40 * Math.sin(t * .5 + i), 1150 + 380 * hsh(i * 7) + 30 * Math.sin(t * .7 + i), 22, '220,240,140', .8 * a); } } }];
const camND = camK([[30.6, 700, 1330, 1.45], [34, 660, 1220, 1.15], [39.8, 620, 1080, .98]], .6);
// 7 two palms in soft rain
const palmP = skyP([[0, '#0a1430'], [.6, '#22426c'], [1, '#4c6c8c']], 1500, x => { starsOn(x, 160, 4, -310, -100, 1700, 900); for (let i = 0; i < 16; i++) glowAt(x, hsh(i) * 1300 - 100, 1150 + 500 * hsh(i * 3), 60 + 70 * hsh(i * 5), i % 2 ? '255,190,110' : '150,190,240', .22); });
const PALMS = [palmP, F((x, t) => { const u = 8 * Math.sin(t * 1.1), k = E(t, 39.4, 40.6); x.save(); x.translate(0, 260 * (1 - k)); [-1, 1].forEach(d => at(x, 540 + d * 215, 1480 + u, [-d * .92, .92], .1, () => palmHand(x, '#d9d3c6', .25 + .05 * Math.sin(t * .8)))); x.restore(); for (let i = 0; i < 46; i++) { const q = (t * (.5 + .3 * hsh(i)) + hsh(i * 3)) % 1, X = 60 + 960 * hsh(i * 7), top = X > 170 && X < 910 ? 1180 + 120 * hsh(i * 11) : 1900, Y = 300 + 1300 * q; if (Y < top) ell(x, X, Y, 4, 13, 'rgba(200,224,250,.75)'); else if (Y < top + 90) { const s = (Y - top) / 90; x.strokeStyle = `rgba(214,234,255,${.8 * (1 - s)})`; x.lineWidth = 3; x.beginPath(); x.ellipse(X, top + 26, 8 + 30 * s, 3 + 9 * s, 0, 0, 6.3); x.stroke(); } } })];
const camPA = camK([[39.2, 540, 1120, 1.0], [43, 540, 1160, 1.12], [47.2, 540, 1200, 1.4]], .6);
// 8 a small mercy
function cat(x, X, Y, s, t) { at(x, X, Y, s, 0, () => { ell(x, 10, 4, 120, 12, 'rgba(0,0,0,.35)'); const c = '#c98a4e', d = '#9a6334'; line(x, polyS([[90, -30], [160, -60], [170, -130 + 12 * Math.sin(t * 2)], [140, -170 + 16 * Math.sin(t * 2 + 1)]], 10), c, 22); ell(x, 40, -58, 78, 56, c); ell(x, 76, -30, 40, 32, d); rr(x, -40, -60, 22, 62, 10, c); rr(x, -8, -56, 22, 58, 10, d); const n = 4 * Math.sin(t * 9); ell(x, -60, -48 + n, 40, 34, c); poly(x, [[-92, -66 + n], [-86, -106 + n], [-62, -78 + n]], d); poly(x, [[-54, -80 + n], [-36, -108 + n], [-26, -68 + n]], c); [20, 44, 68].forEach(q => line(x, [[q, -110 + Math.abs(q - 44) * .2], [q + 6, -84]], d, 7)); }); }
const CATS = [square('ni', 1), F((x, t) => { lantern(x, 330, 1430, 1, 0, t); hero(x, { x: 330, y: 1640, h: 980, face: 1, pose: { kneel: 1, bend: .2, nod: .22, na: [.95, .3 + .1 * E(t, 47, 48)], fa: [.7, .6] }, lit: LAMPL(-1) }); ell(x, 690, 1628, 84, 20, '#7a5a40'); ell(x, 690, 1622, 70, 13, '#a8d8ee'); cat(x, lerp(1240, 880, E(t, 46.8, 48.7)), 1640, 1.25, t); const w = sh2(t, 47, 47.6, 49.6, 50.2); if (w > 0) line(x, [[652, 1430], [678, 1500], [686, 1620]], `rgba(190,226,246,${.85 * w})`, 12); at(x, 640, 1400, 1.2, lerp(0, .7, w), () => { x.fillStyle = '#a8683c'; x.beginPath(); x.moveTo(-34, -70); x.bezierCurveTo(-76, -20, -60, 50, -20, 60); x.lineTo(24, 60); x.bezierCurveTo(62, 50, 78, -20, 36, -70); x.closePath(); x.fill(); ell(x, 0, -70, 36, 10, '#6d4024'); }); })];
const camCA = camK([[46.6, 620, 1400, 1.4], [51.8, 660, 1360, 1.15]], .6);
// 9 autumn: they point
const LFC = ['#d98a34', '#c4602c', '#e8b44c', '#9a4a26'];
const AUT = [square('au'), F((x, t) => { plant(x, t, { H: 700, g: 1, dep: 6, leaf: .85 - .35 * E(t, 52, 58), cols: LFC }); for (let i = 0; i < 90; i++) leafP(x, 640 + 420 * hsh(i), 1490 + 90 * hsh(i * 3), 13, hsh(i * 5) * 6, LFC[i % 4]); const sw = Math.sin(t * 2.4); hero(x, { x: 800, y: 1580, h: 600, face: 1, pose: { bend: .16 + .04 * sw, nod: .16, na: [.7 + .16 * sw, .5], fa: [.9 + .16 * sw, .4], pal: PAL_M }, lit: DUSK(-1), shadow: DSH }); line(x, [[850, 1260], [950 + 46 * sw, 1566]], '#6b4630', 11); poly(x, [[920 + 46 * sw, 1550], [980 + 46 * sw, 1550], [1000 + 50 * sw, 1590], [900 + 50 * sw, 1590]], '#b98a4e'); crew(x, t, DUSK(1), { look: 1 }); blown(x, t, .95, LFC, 46, 260, 130); })];
const camAU = camK([[51.2, 850, 1290, 1.5], [53.4, 580, 1240, 1.18], [55.6, 300, 1260, 1.5], [59, 260, 1260, 1.8]], .5);
// 10 the laughing table
const inP = flat(x => { x.fillStyle = vgrad(x, -100, 1500, [[0, '#4a3438'], [1, '#a4714a']]); x.fillRect(-310, -100, 1700, 2300); glowAt(x, 540, 520, 700, '255,196,120', .3); for (let i = 0; i < 4; i++) { rr(x, -60 + i * 330, 520, 200, 260, [100, 100, 0, 0], '#e8b27a'); rr(x, -44 + i * 330, 536, 168, 244, [84, 84, 0, 0], '#c98a5c'); } x.fillStyle = '#5a3a2a'; x.fillRect(-310, 900, 1700, 14); });
const TBL = [inP, F((x, t) => { [[540, 1, GREYP, 1560, 820], [200, 1, BROWN, 1720, 1000], [880, -1, BLUEP, 1720, 1000]].forEach(([X, f, p, Y, h], i) => { const l = laugh(t * 1.1, i * 1.4); hero(x, { x: X - f * 26 * l, y: Y - 8 * l, h, face: f, pose: { kneel: 1, bend: .04 - .22 * l, nod: -.05 - .22 * l, na: [.8 + .5 * l, .9 - .3 * l], fa: [.6, 1.2 + .5 * l], pal: p }, lit: LAMPL(f) }); }); x.fillStyle = vgrad(x, 1500, 2200, [[0, '#8a5836'], [1, '#3c2216']]); x.beginPath(); x.moveTo(-310, 1560); x.lineTo(1390, 1560); x.lineTo(1390, 2300); x.lineTo(-310, 2300); x.fill(); x.fillStyle = 'rgba(255,220,160,.4)'; x.fillRect(-310, 1560, 1700, 5); [[300, 0], [760, 1], [540, 2]].forEach(([X, i]) => { const j = 4 * laugh(t, i); rr(x, X - 30, 1550 - j, 60, 84, 10, 'rgba(178,84,40,.95)'); rr(x, X - 30, 1536 - j, 60, 98, 10, 'rgba(230,240,255,.25)'); }); for (let i = 0; i < 44; i++) { const T = 58.6 + hsh(i) * 4.4, u = seg(t, T, T + 1.3); if (u <= 0) continue; leafP(x, 60 + 960 * hsh(i * 3) + 70 * Math.sin(u * 7 + i) * (1 - u), lerp(300, 1600 + 180 * hsh(i * 7), u), 24, u * 6 + i, LFC[i % 4]); } })];
const camTB = camK([[58.2, 540, 1210, 1.25], [61, 540, 1230, 1.15], [64.2, 540, 1400, 1.5]], .5);
// 11 winter into spring, one tree, one patient man
const WP = square('wi', 1), SP2 = square('sp', 1);
const PATI = [WP, F((x, t) => { const m = E(t, 69.4, 73); if (m > 0) { x.globalAlpha = m; x.drawImage(SP2.c, SP2.x, SP2.y); x.globalAlpha = 1; } tree(x, WX - 120, 1510, 1020, { t, leaf: E(t, 71.5, 75.5), bloom: E(t, 73.6, 77) * .8, g: 1, seed: 12, cols: ['#7fb95c', '#98cd70', '#66a34c'], bark: '#5d4334' }); if (m < 1) { x.globalAlpha = 1 - m; for (let i = 0; i < 22; i++) ell(x, 660 + 250 * hsh(i * 3), 1500 + 26 * hsh(i), 70, 14, '#f6fafd'); x.globalAlpha = 1; } const wr = E(t, 66, 67.5); hero(x, { x: 500, y: 1640, h: 1000, face: 1, pose: { kneel: 1, bend: .04 + .02 * Math.sin(t * 1.6), nod: lerp(.2, -.12, E(t, 73, 75.5)), na: [lerp(.9, .5, wr), .6], fa: [.6, .7], pal: PAL_M }, lit: mixL(GREY(1), DAY(1), m), shadow: null }); const L = m * E(t, 74.6, 76.5); if (L > 0) [[-120, .95, 118], [-330, 1.05, 130]].forEach(([X0, s, v], i) => { const d = (t - 74.4) * v; hero(x, { x: X0 + d, y: 1690 + i * 24, h: 470 * s, face: 1, a: 1, pose: { ...walkP(d, 470 * s, .17), pal: PAL_KID, na: [.9 * Math.sin(d / 50), .5], fa: [-.9 * Math.sin(d / 50), .5] }, lit: DAY(1), shadow: DSH }); }); snow(x, t, 1 - E(t, 68.6, 71.4)); blown(x, t, E(t, 74.5, 76.5), ['#fbe3ea', '#f6cdd8'], 40, 90, 110); })];
const camPT = camK([[63.8, 520, 1350, 1.4], [67.5, 640, 1240, 1.1], [71.8, 700, 1120, 1.12], [75.6, 640, 1040, 1.0], [80, 620, 1080, .96]], .6);
// 12 the calendar
const wallC = flat(x => { x.fillStyle = vgrad(x, -100, 2200, [[0, '#24465a'], [.5, '#3f6f7a'], [1, '#16303c']]); x.fillRect(-310, -100, 1700, 2300); blot(x, -310, 0, 1700, 2000, 40, 6, ['rgba(255,240,200,.03)', 'rgba(0,10,20,.05)']); poly(x, [[-310, 300], [500, -100], [1100, -100], [-310, 900]], 'rgba(255,236,190,.07)'); ell(x, 540, 470, 16, 16, '#d2a653'); });
function sheetC(x, X, Y, r, num, lab, a = 1, s = 1) { x.save(); x.globalAlpha *= a; x.translate(X, Y); x.rotate(r); x.scale(s, s); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 22; x.shadowOffsetY = 12; rr(x, -260, 0, 520, 640, 10, '#fbf3df'); x.shadowColor = 'transparent'; rr(x, -260, 0, 520, 120, [10, 10, 0, 0], '#b5523c'); if (num) { x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2c190a'; x.font = '700 300px Amiri'; x.fillText(num, 0, 360); x.fillStyle = '#fbf3df'; x.font = '700 66px Amiri'; x.fillText(lab, 0, 52); } x.restore(); }
const yearN = t => Math.max(1, Math.round(63 * E(t, 80.2, 85.4)));
const YR = [1, 3, 7, 12, 18, 25, 32, 39, 46, 52, 57, 61, 63];
const CAL = [wallC, F((x, t) => { const un = 1 - E(t, 86.8, 88.6), th = Math.floor(16 * un) + 1; line(x, [[540, 470], [380, 640]], '#d2a653', 5); line(x, [[540, 470], [700, 640]], '#d2a653', 5); for (let i = th; i > 0; i--) { x.fillStyle = i % 2 ? '#d9cba8' : '#efe4c8'; x.beginPath(); x.roundRect(280 + i * 3, 640 + i * 4, 520, 640, 10); x.fill(); } const u = clamp((t - 80.5) / .4, 0, YR.length - 1), k = Math.min(YR.length - 2, Math.floor(u)), f = u >= YR.length - 1 ? 1 : ss(clamp((u - k) * 1.25)), lab = 'سنة', oneK = E(t, 87.5, 88.3); sheetC(x, 540, 640, 0, arN(YR[k + 1]), lab); if (oneK > 0) sheetC(x, 540, 640, 0, '١', 'يوم', oneK); if (f < 1) { x.save(); x.translate(540, 640); x.scale(1, Math.max(.002, Math.cos(f * 1.5708))); sheetC(x, 0, 0, 0, arN(YR[k]), lab); x.fillStyle = `rgba(60,40,20,${.3 * f})`; x.fillRect(-260, 0, 520, 640); x.restore(); } for (let i = 0; i < 30; i++) { const T = 86.6 + i * .055, u = t - T; if (u < 0 || u > 4) continue; const s = 1 / (1 + u * .5); sheetC(x, 540 + (hsh(i) - .5) * 900 * u * .9, 640 + 120 * u + 420 * (hsh(i * 3) - .6) * u + 190 * u * u, (hsh(i * 5) - .5) * 3 * u, '', '', E(u, 0, .22) * (1 - E(u, 2.6, 4)), .95 * s); } })];
const camCL = camK([[79.2, 540, 960, 1.45], [81.5, 540, 960, 1.1], [86.2, 540, 960, 1.0], [88.4, 540, 960, .95], [91.8, 540, 960, 1.35]], .5);
// 13 ask those who count
const deskP = flat(x => { x.fillStyle = vgrad(x, -100, 2200, [[0, '#2c1f1c'], [.5, '#6a4630'], [1, '#2a1a12']]); x.fillRect(-310, -100, 1700, 2300); const r = rng(3); for (let i = 0; i < 46; i++) line(x, [[-310, -80 + i * 50 + r() * 20], [400, -80 + i * 50 + r() * 30], [1390, -80 + i * 50 + r() * 20]], 'rgba(20,10,6,.18)', 3); glowAt(x, 880, 560, 800, '255,206,140', .25); rr(x, 60, 470, 960, 1010, 26, '#3c2416'); rr(x, 100, 510, 880, 930, 12, '#a5764a'); rr(x, 100, 510, 880, 930, 12, 'rgba(40,20,10,.35)'); });
const BC = ['#c8553d', '#eec061', '#4a8a86', '#efe4c8', '#6d5674', '#5a8a52', '#c98a4e'];
const ABA = [deskP, F((x, t) => { for (let r = 0; r < 7; r++) { const Y = 580 + r * 130; line(x, [[84, Y], [996, Y]], '#d8c9a8', 8); const all = E(t, 96.6 + r * .1, 98 + r * .1); for (let i = 0; i < 9; i++) { const T = 91.7 + r * .62 + i * .07, k = E(t, T, T + .5), X = lerp(150 + i * 46, 600 + i * 46, k) - 0 + all * 0, Xb = lerp(X, 150 + i * 46, all); ell(x, Xb + 4, Y + 10, 25, 44, 'rgba(0,0,0,.35)'); ell(x, Xb, Y, 24, 44, BC[r]); ell(x, Xb - 6, Y - 14, 7, 14, 'rgba(255,255,255,.4)'); } } const q = clamp((t - 91.6) / 4.8), rw = Math.min(6.4, q * 7), Y = 600 + rw * 130, X = 420 + 210 * Math.sin((rw % 1) * 3.14), out = E(t, 96, 97.3); x.save(); x.translate(X + 70 + 700 * out, Y + 40 + 700 * out); x.rotate(-.35); x.scale(.95, .95); finger(x, [[60, 120], [10, 60], [-30, -30]], 66, 1); finger(x, [[130, 100], [90, 20], [70, -70]], 64, 1); finger(x, [[0, 190], [-70, 150], [-90, 80]], 62, 1); rr(x, -20, 70, 230, 240, 80, SK[1]); poly(x, [[-10, 260], [220, 250], [420, 1500], [30, 1500]], '#4d6a94'); poly(x, [[120, 256], [220, 250], [420, 1500], [240, 1500]], 'rgba(10,16,40,.3)'); x.restore(); })];
const camAB = camK([[91.3, 500, 760, 1.5], [94, 540, 960, 1.1], [97, 540, 1080, 1.0], [100, 540, 960, 1.2]], .5);
// 14 evening, the same square
const LAST = [square('ni', 1), F((x, t) => { tree(x, 760, 1510, 1080, { t, leaf: 1, bloom: .0, g: 1, seed: 12, cols: ['#2c5a4c', '#3a7058', '#1f4640'], bark: '#33261f' }); [[110, 0], [250, 1], [420, 0]].forEach(([X, i]) => { table(x, X, 1500 + i * 20, .9); at(x, X, 1500 + i * 20 - 104, [1, -1], 0, () => stool(x, 0, 74)); }); lantern(x, 640, 1040, 1, .06 * Math.sin(t * 1.3), t); hero(x, { x: 720, y: 1660, h: 820, face: -1, pose: { kneel: 1, bend: .05, nod: .06, na: [.6, .7], fa: [.5, .8], pal: PAL_OLD }, lit: LAMPL(-1) }); const u = seg(t, 99.6, 106.4), e = ss(u); sheetC(x, lerp(-260, 470, e), lerp(1240, 1600, e) - 160 * Math.sin(e * 9) * (1 - e), 5 * (1 - e) + .2, '١', 'يوم', 1, .22); }), { em: (x, t) => glow(x, 640, 1090, 420, '255,180,96', .3) }];
const camLA = camK([[99.4, 330, 1360, 1.6], [102.5, 430, 1350, 1.4], [106, 570, 1270, 1.16], [110, 580, 1240, 1.12]], .6);
damp([DICE, SPR, SAP, SUM, STORM, ND_, PALMS, CATS, AUT, TBL, PATI, CAL, ABA, LAST]);
const SHOTS = [[0, 3.95, DICE, camDI], [3.7, 10.1, SPR, camSP], [9.85, 16.5, SAP, camSA], [16.25, 24.7, SUM, camSU], [24.45, 31.0, STORM, camSM], [30.7, 39.6, ND_, camND], [39.35, 46.8, PALMS, camPA], [46.55, 51.7, CATS, camCA], [51.45, 58.65, AUT, camAU], [58.4, 64.1, TBL, camTB], [63.8, 79.6, PATI, camPT], [79.35, 91.6, CAL, camCL], [91.35, 99.8, ABA, camAB], [99.55, DUR + 1, LAST, camLA]];
const GRADES = [gradeTop(.8), gradeGrain, gradeEng];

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
