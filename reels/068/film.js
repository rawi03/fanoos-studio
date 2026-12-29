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
const DUR = 28.2, NOFADE = true;
const HOOK = '', HOOK_END = 0, BIG = ['', -9, -9];
const CAP_Y = 250, CREDIT = '', SRC = '';
const CUES = [[0, 2.46, "وَلَقَدْ خَلَقْنَا الْإِنسَٰنَ", 1, [["وَلَقَدْ", 0.0, 0.24], ["خَلَقْنَا", 0.24, 1.0], ["الْإِنسَٰنَ", 1.0, 2.54]]], [2.48, 6.49, "وَنَعْلَمُ مَا تُوَسْوِسُ بِهِ نَفْسُهُ", 1, [["وَنَعْلَمُ", 2.54, 3.42], ["مَا", 3.42, 3.72], ["تُوَسْوِسُ", 3.72, 4.68], ["بِهِ", 4.68, 5.02], ["نَفْسُهُ", 5.02, 6.04]]], [6.68, 9.04, "وَنَحْنُ أَقْرَبُ إِلَيْهِ", 1, [["وَنَحْنُ", 6.74, 7.72], ["أَقْرَبُ", 7.72, 8.4], ["إِلَيْهِ", 8.4, 9.12]]], [9.06, 11.67, "مِنْ حَبْلِ الْوَرِيدِ", 1, [["مِنْ", 9.12, 9.32], ["حَبْلِ", 9.32, 9.94], ["الْوَرِيدِ", 9.94, 11.22]]], [12.78, 15.96, "إِذْ يَتَلَقَّى الْمُتَلَقِّيَانِ", 1, [["إِذْ", 12.84, 13.56], ["يَتَلَقَّى", 13.56, 14.46], ["الْمُتَلَقِّيَانِ", 14.46, 16.04]]], [15.98, 20.44, "عَنِ الْيَمِينِ وَعَنِ الشِّمَالِ قَعِيدٌ", 1, [["عَنِ", 16.04, 16.32], ["الْيَمِينِ", 16.32, 17.26], ["وَعَنِ", 17.26, 17.76], ["الشِّمَالِ", 17.76, 18.84], ["قَعِيدٌ", 18.84, 20.12]]], [20.46, 23.16, "مَّا يَلْفِظُ مِن قَوْلٍ", 1, [["مَّا", 20.52, 20.96], ["يَلْفِظُ", 20.96, 21.92], ["مِن", 21.92, 22.16], ["قَوْلٍ", 22.16, 23.24]]], [23.18, 27.43, "إِلَّا لَدَيْهِ رَقِيبٌ عَتِيدٌ", 1, [["إِلَّا", 23.24, 23.9], ["لَدَيْهِ", 23.9, 24.7], ["رَقِيبٌ", 24.7, 25.64], ["عَتِيدٌ", 25.64, 26.98]]]];
const ENG = [[0, 2.46, "We created man,"], [2.48, 6.49, "and We know what his own soul whispers to him."], [6.68, 9.04, "And We are nearer to him"], [9.06, 11.67, "than his own jugular vein."], [12.78, 15.96, "When the two receivers receive,"], [15.98, 20.44, "seated on the right and on the left:"], [20.46, 23.16, "not a word does he utter"], [23.18, 27.43, "but beside him is a watcher, ready."]];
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
const gsn = v => Math.exp(-v * v);
const hsh = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const shakeC = (c, s, t) => { c.x += s * Math.sin(t * 71); c.y += s * Math.cos(t * 83); return c; };
function glideP(K, t, s) { let a = [0, 0, 0], w = 0; const L = u => { if (u <= K[0][0]) return K[0].slice(1); for (let i = 1; i < K.length; i++) if (u < K[i][0]) { const k = (u - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return [1, 2, 3].map(j => lerp(K[i - 1][j], K[i][j], k)); } return K[K.length - 1].slice(1); }; for (let i = -12; i <= 12; i++) { const u = i / 4, q = Math.exp(-u * u / 2), v = L(t + u * s); v.forEach((n, j) => a[j] += n * q); w += q; } return a.map(v => v / w); }
const camK = (K, s = .35) => t => { const S = glideP(K, t, s); return cam(S[0], S[1], S[2]); };
const arN = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
// ---------- the misted window: X 90..990, Y 380..1480 ----------
const GX = 90, GY = 380, GW = 900, GH = 1100;
const nightB = plate(1500, 1700, -210, 100, 1, x => { x.fillStyle = vgrad(x, 100, 1700, [[0, '#050b22'], [.5, '#0d2150'], [.78, '#27426f'], [1, '#0a1230']]); x.fillRect(-210, 100, 1500, 1700); starsOn(x, 160, 12, -210, 100, 1500, 700);
  const r = rng(41); for (let i = 0; i < 26; i++) { const bx = -210 + i * 60, h = 90 + r() * 260; x.fillStyle = i % 2 ? '#0a1636' : '#0d1c42'; x.fillRect(bx, 1330 - h, 64 + r() * 30, 700); if (i % 6 === 2) { x.beginPath(); x.arc(bx + 32, 1330 - h, 44, Math.PI, 0); x.fill(); } for (let k = 0; k < 7; k++) if (r() < .5) { const wx = bx + 8 + r() * 40, wy = 1350 - h + r() * 420, c = r() < .75 ? '255,196,110' : '190,215,255'; glowAt(x, wx + 6, wy + 8, 34, c, .35); x.fillStyle = `rgba(${c},.9)`; x.fillRect(wx, wy, 12, 17); } } });
const mistT = (() => { const c = mk(GW, GH), x = c.getContext('2d'), r = rng(5); x.fillStyle = vgrad(x, 0, GH, [[0, 'rgba(116,140,186,.80)'], [.55, 'rgba(142,166,208,.86)'], [1, 'rgba(120,142,186,.88)']]); x.fillRect(0, 0, GW, GH); for (let i = 0; i < 90; i++) { x.fillStyle = r() < .55 ? `rgba(200,216,245,${.03 + r() * .04})` : `rgba(40,60,110,${.03 + r() * .05})`; x.beginPath(); x.ellipse(r() * GW, r() * GH, 60 + r() * 170, 40 + r() * 110, r() * 3, 0, 6.3); x.fill(); }
  for (let i = 0; i < 2600; i++) { x.fillStyle = r() < .6 ? `rgba(226,238,255,${.1 + r() * .22})` : `rgba(14,26,60,${.12 + r() * .2})`; x.beginPath(); x.arc(r() * GW, r() * GH, .8 + r() * 2.2, 0, 6.3); x.fill(); } return c; })();
// one word = one little stroke of handwriting (no readable letters), drawn right to left
const wordP = i => { const n = 46, w = 84 + 62 * hsh(i * 3), P = []; for (let k = 0; k <= n; k++) { const u = k / n; P.push([w / 2 - w * u, -15 * Math.abs(Math.sin(u * (6 + 5 * hsh(i * 5)) + hsh(i) * 3)) + 9 * Math.sin(u * 5 + hsh(i * 7) * 6) - (hsh(i * 11) > .5 ? 38 * gsn((u - .12) / .05) : 38 * gsn((u - .8) / .05))]); } return P; };
const MARKS = []; for (let sd = 0; sd < 2; sd++) for (let r = 0; r < 10; r++) for (let c = 0; c < 3; c++) { if (sd && r > 7 && c < 2) continue; const i = sd * 30 + r * 3 + c; MARKS.push({ i, sd, r, c, x: (sd ? 578 : 128) + 65 + (2 - c) * 134 + 14 * (hsh(i * 13) - .5), y: 505 + r * 99 + 16 * (hsh(i * 17) - .5), P: wordP(i + 1), T: 0 }); }
const LATE = [[4, 2], [5, 2], [4, 1], [5, 1], [6, 2]], FIRST = [[2, 0], [2, 1], [2, 2], [3, 0], [3, 1]];
{ let a = 0, b = 0; MARKS.forEach(m => { const l = LATE.findIndex(q => m.sd && q[0] === m.r && q[1] === m.c), f = FIRST.findIndex(q => m.sd && q[0] === m.r && q[1] === m.c); if (l >= 0) m.T = [20.95, 21.45, 22.0, 22.5, 22.95][l] + .3; else if (f >= 0) m.T = 12.8 + f * .42; else if (m.sd) m.T = 15.5 + 1.75 * (a++) / 16; else m.T = 17.5 + 1.75 * (b++) / 30; }); }
const nWords = t => 214 + MARKS.reduce((s, m) => s + seg(t, m.T + .25, m.T + .3), 0);
const strokeP = (x, P, k, w) => { const n = k * (P.length - 1); if (n <= 0) return; x.lineCap = x.lineJoin = 'round'; x.lineWidth = w; x.beginPath(); x.moveTo(...P[0]); for (let i = 1; i <= Math.floor(n); i++) x.lineTo(...P[i]); const f = Math.floor(n); if (f < P.length - 1) x.lineTo(lerp(P[f][0], P[f + 1][0], n - f), lerp(P[f][1], P[f + 1][1], n - f)); x.stroke(); };
const GC = mk(GW, GH), GQ = GC.getContext('2d');
const WIPE = (() => { const K = [[960, 560], [560, 520], [170, 600], [230, 800], [620, 770], [900, 830], [820, 1040], [430, 1000], [170, 1090], [260, 1290], [640, 1250], [980, 1330]], P = []; for (let i = 0; i < K.length - 1; i++) { const p = [K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(K.length - 1, i + 2)]]; for (let j = 0; j < 14; j++) { const u = j / 14; P.push([0, 1].map(d => .5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * u + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * u * u + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * u * u * u))); } } P.push(K[K.length - 1]); return P; })();
const wipeK = t => ss(seg(t, 23.28, 24.75));
const wipeAt = t => { const n = wipeK(t) * (WIPE.length - 1), i = Math.min(WIPE.length - 2, Math.floor(n)), f = n - i; return [lerp(WIPE[i][0], WIPE[i + 1][0], f), lerp(WIPE[i][1], WIPE[i + 1][1], f)]; };
function printRings(x, cx, cy, t, grow) { x.save(); x.translate(cx, cy); x.rotate(.16); x.lineCap = 'round'; for (let k = 0; k < 15; k++) { const on = seg(grow, k / 18, k / 18 + .2); if (on <= 0) continue; const a = 9 + k * 8.4; x.lineWidth = 4.4; for (let g = 0; g < 3; g++) { const s0 = hsh(k * 7 + g) * 6.28, ln = (1.3 + .75 * hsh(k * 3 + g)) * on; x.beginPath(); for (let j = 0; j <= 24; j++) { const th = s0 + ln * j / 24, r = 1 + .05 * Math.sin(3 * th + k * .5) , px = a * .82 * r * Math.cos(th) + 5 * Math.sin(k * .7), py = a * 1.12 * r * Math.sin(th) + (Math.sin(th) > 0 ? k * 1.4 : 0); j ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); } } x.restore(); }
function glass(x, t, o = {}) { const q = GQ; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, GW, GH); q.drawImage(mistT, 0, 0); q.translate(-GX, -GY); q.globalCompositeOperation = 'destination-out'; q.strokeStyle = '#000'; q.fillStyle = '#000';
  if (o.print) o.print(q); else { q.globalAlpha = .8; printRings(q, 800, 1340, t, 1.4); q.globalAlpha = 1; }
  if (o.marks !== false) MARKS.forEach(m => { const k = seg(t, m.T, m.T + .42); if (k <= 0) return; q.save(); q.translate(m.x, m.y); q.globalAlpha = .92; strokeP(q, m.P, k, 9); if (k > .7) { q.globalAlpha = .92 * seg(k, .7, 1); const n = hsh(m.i * 19) > .5 ? 2 : 1; for (let d = 0; d < n; d++) { q.beginPath(); q.arc((hsh(m.i * 23) - .5) * 60 + d * 18, hsh(m.i * 29) > .5 ? 27 : -34, 5.4, 0, 6.3); q.fill(); } }
    if (hsh(m.i * 31) > .6) { const L = 62 * (1 - Math.exp(-Math.max(0, t - m.T - .4) * .5)), e = m.P[m.P.length - 1]; if (L > 1) { q.globalAlpha = .62; q.lineWidth = 4; q.beginPath(); q.moveTo(e[0], e[1]); q.lineTo(e[0], e[1] + L); q.stroke(); q.beginPath(); q.arc(e[0], e[1] + L, 4.5, 0, 6.3); q.fill(); } } q.restore(); });
  if (o.wipe) { const w = wipeK(t), back_ = E(t, 24.95, 26.35); if (w > 0 && back_ < 1) { q.save(); q.lineCap = q.lineJoin = 'round'; q.lineWidth = 232; q.globalAlpha = .96 * (1 - back_); const n = w * (WIPE.length - 1), f = Math.floor(n); q.beginPath(); q.moveTo(...WIPE[0]); for (let i = 1; i <= f; i++) q.lineTo(...WIPE[i]); q.lineTo(...wipeAt(t)); q.stroke(); q.restore(); } }
  if (o.after) { q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; o.after(q); }
  x.drawImage(GC, GX, GY); }
const wallW = plate(1700, 2300, -310, -100, 1, x => { const hole = () => x.rect(GX, GY, GW, GH); x.beginPath(); x.rect(-310, -100, 1700, 2300); hole(); x.fillStyle = vgrad(x, -100, 2200, [[0, '#0b1424'], [.4, '#1b2f40'], [.8, '#152231'], [1, '#080d16']]); x.fill('evenodd');
  x.save(); x.beginPath(); x.rect(-310, -100, 1700, 2300); hole(); x.clip('evenodd'); glowAt(x, 60, 1380, 520, '240,160,80', .3); x.restore();
  x.strokeStyle = '#3f2a1c'; x.lineWidth = 44; x.strokeRect(GX - 20, GY - 20, GW + 40, GH + 40); x.strokeStyle = 'rgba(214,160,100,.5)'; x.lineWidth = 4; x.strokeRect(GX - 41, GY - 41, GW + 82, GH + 82); x.strokeStyle = 'rgba(150,180,240,.5)'; x.strokeRect(GX, GY, GW, GH);
  x.fillStyle = '#4a3222'; x.fillRect(526, GY, 28, GH); x.fillStyle = 'rgba(160,190,245,.4)'; x.fillRect(526, GY, 3, GH); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(546, GY, 8, GH); x.fillStyle = '#b98a3e'; x.beginPath(); x.roundRect(531, 1060, 18, 74, 8); x.fill();
  x.fillStyle = '#553a27'; x.fillRect(10, 1500, 1060, 56); x.fillStyle = 'rgba(180,200,240,.35)'; x.fillRect(10, 1500, 1060, 4); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(10, 1548, 1060, 26);
  // curtains
  [[-310, 74, 1], [1012, 1390, -1]].forEach(([a, b, s]) => { const gr = x.createLinearGradient(a, 0, b, 0); for (let i = 0; i <= 12; i++) gr.addColorStop(i / 12, i % 2 ? '#16324a' : '#2b5670'); x.fillStyle = gr; x.beginPath(); x.moveTo(a, 250); x.lineTo(b, 250); if (s > 0) x.bezierCurveTo(b + 40, 800, b - 40, 1200, b - 10, 2200); else x.lineTo(b, 2200); x.lineTo(a, 2200); if (s < 0) x.bezierCurveTo(a + 40, 1200, a - 40, 800, a, 250); x.fill(); }); x.fillStyle = '#b98a3e'; x.fillRect(-310, 236, 1700, 16); });
function lampS(x, cx, by, s, t) { x.save(); x.translate(cx, by); x.scale(s, s); x.fillStyle = '#7a5426'; x.beginPath(); x.moveTo(-46, 0); x.quadraticCurveTo(-60, -44, 0, -50); x.quadraticCurveTo(60, -44, 46, 0); x.fill(); x.fillStyle = '#c0913f'; x.fillRect(-22, -62, 44, 14); x.fillStyle = 'rgba(255,214,150,.24)'; x.beginPath(); x.moveTo(-22, -62); x.bezierCurveTo(-56, -110, -24, -150, -18, -190); x.lineTo(18, -190); x.bezierCurveTo(24, -150, 56, -110, 22, -62); x.fill(); x.strokeStyle = 'rgba(255,230,180,.5)'; x.lineWidth = 3; x.stroke(); const f = 1 + .06 * Math.sin(t * 9) + .04 * Math.sin(t * 15); x.fillStyle = '#ffd98a'; x.beginPath(); x.moveTo(-11, -70); x.quadraticCurveTo(-14, -92, 2 * Math.sin(t * 7), -122 * f); x.quadraticCurveTo(14, -92, 11, -70); x.fill(); x.restore(); }
const lampEm = (cx, cy, r) => ({ em: (x, t) => glow(x, cx, cy, r * (1 + .03 * Math.sin(t * 8)), '255,170,84', .4) });
// ---------- hands ----------
const SK = ['#6a4433', '#b27e5b', '#d6a47c'];
function finger(x, P, w, nail) { x.lineCap = x.lineJoin = 'round'; const ln = (dx, dy, wd, c) => { x.strokeStyle = c; x.lineWidth = wd; x.beginPath(); x.moveTo(P[0][0] + dx, P[0][1] + dy); if (P.length > 2) x.quadraticCurveTo(P[1][0] + dx, P[1][1] + dy, P[2][0] + dx, P[2][1] + dy); else x.lineTo(P[1][0] + dx, P[1][1] + dy); x.stroke(); }; ln(0, 0, w + 7, SK[0]); ln(0, 0, w, SK[1]); ln(-w * .13, -w * .04, w * .56, 'rgba(214,164,124,.75)');
  if (nail) { const e = P[P.length - 1], b = P[P.length - 2], a = Math.atan2(e[1] - b[1], e[0] - b[0]); x.save(); x.translate(e[0], e[1]); x.rotate(a); x.fillStyle = '#e9c3a4'; x.strokeStyle = 'rgba(110,64,44,.6)'; x.lineWidth = 3; x.beginPath(); x.roundRect(-w * .28, -w * .29, w * .62, w * .58, w * .24); x.fill(); x.stroke(); x.restore(); } }
// A: the finger that leaves the print
const PX_ = 800, PY_ = 1340;
const TIP = [skyB0(), { fn: (x, t) => glass(x, t, { marks: false, print: q => { q.save(); q.globalAlpha = .95; q.beginPath(); printRings(q, PX_, PY_, t, lerp(.35, 1.4, E(t, .1, 1.7))); q.restore(); if (t > 1.0) { [[0, 0]].forEach(() => { const L = 150 * (1 - Math.exp(-(t - 1) * .8)); q.globalAlpha = .7; q.lineWidth = 7; q.beginPath(); q.moveTo(PX_ - 30, PY_ + 150); q.lineTo(PX_ - 30, PY_ + 150 + L); q.stroke(); q.beginPath(); q.arc(PX_ - 30, PY_ + 150 + L, 8, 0, 6.3); q.fill(); }); } } }) }, wallW,
 { fn: (x, t) => { const k = E(t, .02, .95), dx = 30 + 520 * k, dy = 40 + 560 * k, s = 1 + .35 * k; x.save(); x.translate(PX_ + dx, PY_ + dy); x.scale(s, s); x.rotate(-.55 + .12 * k); x.shadowColor = 'rgba(0,0,10,.55)'; x.shadowBlur = 40; x.shadowOffsetX = 16; x.shadowOffsetY = 26; x.fillStyle = SK[1]; const bod = () => { x.beginPath(); x.moveTo(-104, 1200); x.lineTo(-112, 330); x.bezierCurveTo(-122, 200, -112, 60, -92, -20); x.bezierCurveTo(-66, -118, 66, -118, 92, -20); x.bezierCurveTo(112, 60, 124, 200, 114, 330); x.lineTo(110, 1200); x.closePath(); }; bod(); x.fill(); x.shadowColor = 'transparent'; const gr = x.createLinearGradient(-120, 0, 120, 0); gr.addColorStop(0, 'rgba(190,210,255,.42)'); gr.addColorStop(.25, 'rgba(230,180,140,.35)'); gr.addColorStop(.6, 'rgba(120,72,48,.1)'); gr.addColorStop(1, 'rgba(60,30,26,.72)'); x.fillStyle = gr; x.fill();
    x.fillStyle = '#e6bd9d'; x.strokeStyle = 'rgba(100,56,40,.7)'; x.lineWidth = 5; x.beginPath(); x.roundRect(-64, -68, 128, 176, [62, 62, 50, 50]); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,244,230,.45)'; x.beginPath(); x.ellipse(-24, 0, 12, 44, .1, 0, 6.3); x.fill(); x.fillStyle = 'rgba(255,240,224,.5)'; x.beginPath(); x.ellipse(0, 90, 36, 11, 0, 0, 6.3); x.fill();
    x.strokeStyle = 'rgba(96,54,38,.4)'; x.lineWidth = 5; x.lineCap = 'round'; [[300, 70], [324, 86], [350, 74], [376, 56]].forEach(([y, w]) => { x.beginPath(); x.moveTo(-w, y); x.quadraticCurveTo(0, y - 22, w, y); x.stroke(); }); x.restore(); } }, { em: (x, t) => motes(x, t, 24, 3, 90, 400, 900, 1000, '200,214,255', .3) }];
function skyB0() { return nightB; }
const camA = t => shakeC(camK([[-1, 770, 1290, 3.1], [.3, 775, 1300, 2.9], [1.1, 795, 1300, 2.5], [2.8, 790, 1235, 2.05]], .25)(t), 5 * sh2(t, .06, .16, .22, .6), t);
// B: a man alone in his room, the whisper is a tangle of thread inside his chest
const roomP = plate(1700, 2300, -310, -100, 1, x => { x.fillStyle = vgrad(x, -100, 1500, [[0, '#0c1220'], [.6, '#22303c'], [1, '#2c3036']]); x.fillRect(-310, -100, 1700, 1700); const r = rng(8); for (let i = 0; i < 60; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,10,.05)' : 'rgba(170,190,200,.02)'; x.beginPath(); x.ellipse(-310 + r() * 1700, r() * 1500, 80 + r() * 200, 50 + r() * 130, r() * 3, 0, 6.3); x.fill(); }
  glowAt(x, 190, 1080, 760, '236,150,72', .34); // shelf, coat, framed star pattern
  x.fillStyle = '#4b3222'; x.fillRect(640, 560, 560, 20); [[660, 40, 130, '#34546a'], [704, 34, 150, '#7a5230'], [742, 44, 118, '#4a3a5a'], [792, 30, 142, '#2f5f56'], [828, 38, 126, '#8a6a3a']].forEach(q => { x.fillStyle = q[3]; x.fillRect(q[0], 560 - q[2], q[1], q[2]); x.fillStyle = 'rgba(255,220,150,.35)'; x.fillRect(q[0], 575 - q[2], q[1], 5); }); x.fillStyle = '#8a5a38'; x.beginPath(); x.ellipse(960, 508, 46, 52, 0, 0, 6.3); x.fill(); x.fillRect(940, 430, 40, 40);
  x.fillStyle = 'rgba(8,12,20,.45)'; x.fillRect(-310, 1230, 1700, 270); x.fillStyle = 'rgba(220,170,100,.3)'; x.fillRect(-310, 1228, 1700, 4); x.fillStyle = vgrad(x, 1500, 2200, [[0, '#3a2a24'], [1, '#0c090c']]); x.fillRect(-310, 1500, 1700, 700); x.fillStyle = '#1f4f58'; x.beginPath(); x.moveTo(60, 1540); x.lineTo(1060, 1540); x.lineTo(1190, 1730); x.lineTo(-70, 1730); x.fill(); x.strokeStyle = 'rgba(220,176,100,.65)'; x.lineWidth = 6; x.beginPath(); x.moveTo(96, 1556); x.lineTo(1026, 1556); x.lineTo(1130, 1708); x.lineTo(-10, 1708); x.closePath(); x.stroke(); for (let i = 0; i < 11; i++) { x.fillStyle = 'rgba(220,176,100,.45)'; const a = 120 + i * 85; x.beginPath(); x.moveTo(a, 1590); x.lineTo(a + 26, 1630); x.lineTo(a, 1670); x.lineTo(a - 26, 1630); x.fill(); }
  x.fillStyle = '#5a3c26'; x.fillRect(70, 1290, 240, 26); x.fillRect(90, 1316, 22, 270); x.fillRect(268, 1316, 22, 270); });
const TB1 = tanglePts(100, 0, 9, 420);
const THR = Array.from({ length: 7 }, (_, i) => ({ a: [-3.0, 2.75, -.62, -.3, .02, .34, 3.05][i], L: 330 + 200 * hsh(i * 9), p: hsh(i * 4) * 6 }));
const SOUL = [roomP, { fn: (x, t) => { lampS(x, 190, 1290, 1.25, t); } }, lampEm(190, 1170, 420),
 { fn: (x, t) => { const na = [lerp(.5, .72, E(t, 4.4, 5.3)), lerp(.7, 1.75, E(t, 4.4, 5.3))], H_ = 1240, br = .012 * Math.sin(t * 2.2); hero(x, { x: 690, y: 1660, h: H_, face: -1, pose: { kneel: 1, bend: .05 + br, nod: .16 + .1 * E(t, 3.4, 5) + .01 * Math.sin(t * 3), na, fa: [.42, .7] }, lit: { amb: [22, 26, 48, .5], key: { side: -1, col: '255,190,116', a: .5 }, rims: [{ side: -1, col: '255,204,140', a: .65, w: .006 }, { side: 1, col: '120,150,200', a: .4, w: .006 }] }, shadow: { a: .35, sk: -.7, sy: .12, blur: 8 } });
   const g0 = E(t, 2.5, 3.3), g1 = E(t, 3.5, 5.6), cx = 735, cy = 1130, P = tanglePts(lerp(70, 150, g1), t * 1.5, 9, 1500); x.save(); x.lineJoin = 'round'; x.globalAlpha = g0; x.strokeStyle = 'rgba(16,18,40,.85)'; x.lineWidth = 7; strokePts(x, P, cx, cy, 1500); x.strokeStyle = 'rgba(118,128,190,.95)'; x.lineWidth = 2.6; strokePts(x, P, cx, cy, 1500);
   // threads that whisper their way up and around him
   THR.forEach((q, i) => { const k = E(t, 3.5 + i * .16, 4.9 + i * .18); if (k <= 0) return; const pts = []; for (let j = 0; j <= 60; j++) { const u = j / 60 * k, r = q.L * u, a = q.a + .4 * Math.sin(u * 4 + q.p + t * .9) * u; pts.push([cx + Math.cos(a) * r + 24 * Math.sin(u * 16 + t * 3 + i) * u, cy + Math.sin(a) * r * 1.2 + 24 * Math.cos(u * 13 + t * 2.4 + i) * u]); } [['rgba(14,16,36,.7)', 7], ['rgba(128,138,200,.9)', 2.6]].forEach(([c, w]) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); pts.forEach((p, j) => j ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); }); }); x.restore(); } }, { em: (x, t) => motes(x, t, 34, 6, 0, 500, 1080, 1000, '255,214,160', .35) }];
const camB = camK([[2.3, 600, 880, .92], [3.4, 640, 930, 1.05], [5.2, 670, 1010, 1.42], [6.8, 690, 1050, 1.6]], .4);
// C: two fingers on a wrist, the beat travels under the skin
const beat = t => { const u = ((t - 6.62) * 1.12) % 1; return gsn(((u + 1) % 1 - .18) / .1) + .4 * gsn(((u + 1) % 1 - .46) / .09); };
const VE = [[[-34, 900], [-60, 520], [-20, 260], [-46, 40], [-30, -120], [-70, -230]], [[-20, 260], [30, 130], [56, -10], [40, -140]], [[-54, 480], [30, 380], [70, 200], [88, 60]], [[62, 220], [100, 380], [80, 620], [96, 900]]];
const polyS = (x, P, n = 22) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const p = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let j = 0; j < n; j++) { const u = j / n; o.push([0, 1].map(d => .5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * u + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * u * u + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * u * u * u))); } } o.push(P[P.length - 1]); return o; };
const VES = VE.map(p => polyS(0, p));
function wristHand(x, t) { x.save(); x.translate(470, 1210); x.rotate(.2 + .008 * Math.sin(t * 1.2)); x.scale(1.12, 1.12);
  x.fillStyle = 'rgba(0,0,8,.4)'; x.beginPath(); x.ellipse(40, 300, 210, 760, 0, 0, 6.3); x.filter = 'blur(26px)'; x.fill(); x.filter = 'none';
  const c = .02 * Math.sin(t * .9); [[-118, -330, -160, -480, -140, -585, 76], [-42, -345, -58, -530, -44, -655, 82], [36, -340, 48, -520, 44, -628, 78], [106, -315, 146, -440, 146, -520, 66]].forEach((f, i) => { finger(x, [[f[0], f[1] + 60], [f[2], f[3]], [f[4] + 300 * c, f[5]]], f[6]); x.strokeStyle = 'rgba(104,58,44,.5)'; x.lineWidth = 3.5; [.36, .68].forEach(u => { const px = lerp(f[0], f[4], u) + (f[2] - lerp(f[0], f[4], .5)) * 2 * u * (1 - u), py = lerp(f[1], f[5], u); x.beginPath(); x.moveTo(px - f[6] * .34, py); x.quadraticCurveTo(px, py + 9, px + f[6] * .34, py); x.stroke(); }); });
  const body = () => { x.beginPath(); x.moveTo(-150, 1000); x.bezierCurveTo(-150, 500, -122, 200, -114, 30); x.bezierCurveTo(-120, -60, -160, -130, -164, -250); x.bezierCurveTo(-166, -330, -150, -372, -110, -376); x.bezierCurveTo(-40, -392, 70, -390, 120, -362); x.bezierCurveTo(152, -340, 158, -260, 156, -180); x.bezierCurveTo(154, -90, 120, -40, 112, 30); x.bezierCurveTo(118, 200, 160, 500, 168, 1000); x.closePath(); };
  finger(x, [[-100, -90], [-262, -190], [-286, -340]], 88);
  body(); x.strokeStyle = SK[0]; x.lineWidth = 8; x.stroke(); x.fillStyle = SK[1]; x.fill(); x.save(); body(); x.clip(); const gr = x.createLinearGradient(-160, 0, 170, 0); gr.addColorStop(0, 'rgba(236,190,148,.75)'); gr.addColorStop(.45, 'rgba(214,164,124,.4)'); gr.addColorStop(1, 'rgba(70,40,40,.62)'); x.fillStyle = gr; x.fillRect(-300, -500, 700, 1700); glowAt(x, -96, -190, 130, '236,190,150', .5); glowAt(x, 96, -250, 120, '232,180,140', .3); x.fillStyle = 'rgba(110,62,48,.16)'; x.beginPath(); x.ellipse(10, -190, 66, 110, .1, 0, 6.3); x.fill();
  x.strokeStyle = 'rgba(112,62,46,.6)'; x.lineWidth = 4.5; x.lineCap = 'round'; [[-150, -260, -20, -250, 130, -300], [-156, -290, -40, -190, 100, -180], [-64, -372, -120, -190, -34, -30], [-104, -4, 0, 16, 104, -6], [-110, 20, 0, 40, 108, 20]].forEach(q => { x.beginPath(); x.moveTo(q[0], q[1]); x.quadraticCurveTo(q[2], q[3], q[4], q[5]); x.stroke(); });
  VES.forEach((P, vi) => { const V = vein(x, P, vi ? 13 : 20, t, .1 * vi); V.pth(3, 4); x.fillStyle = 'rgba(70,34,36,.3)'; x.fill(); V.pth(); x.fillStyle = 'rgba(76,88,138,.72)'; x.fill(); x.strokeStyle = 'rgba(236,206,196,.4)'; x.lineWidth = 2.5; x.beginPath(); V.R.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); }); x.restore();
  
  x.fillStyle = '#d9d3c6'; x.beginPath(); x.moveTo(-190, 1000); x.lineTo(-182, 560); x.quadraticCurveTo(0, 610, 196, 556); x.lineTo(220, 1000); x.fill(); x.fillStyle = 'rgba(40,40,70,.4)'; x.beginPath(); x.moveTo(60, 1000); x.lineTo(80, 586); x.lineTo(196, 556); x.lineTo(220, 1000); x.fill(); x.strokeStyle = '#a7894e'; x.lineWidth = 7; x.beginPath(); x.moveTo(-182, 574); x.quadraticCurveTo(0, 624, 196, 570); x.stroke(); x.restore(); }
function feelHand(x, t) { const k = E(t, 6.55, 7.5), b = beat(t - .1) * k * 7; x.save(); x.translate(lerp(520, 0, k), lerp(230, 0, k) - b); x.shadowColor = 'rgba(0,0,10,.5)'; x.shadowBlur = 26; x.shadowOffsetY = 22;
  x.fillStyle = '#e4ddcf'; x.beginPath(); x.moveTo(1010, 1250); x.lineTo(1700, 1420); x.lineTo(1700, 2000); x.lineTo(900, 1610); x.closePath(); x.fill(); x.shadowColor = 'transparent';
  finger(x, [[800, 1490], [690, 1560], [640, 1610]], 78); finger(x, [[800, 1440], [660, 1500], [580, 1540]], 82, 1);
  x.fillStyle = SK[0]; x.beginPath(); x.moveTo(1060, 1236); x.bezierCurveTo(930, 1190, 800, 1210, 738, 1270); x.bezierCurveTo(690, 1340, 700, 1470, 760, 1540); x.bezierCurveTo(830, 1610, 900, 1620, 960, 1650); x.closePath(); x.fill(); x.fillStyle = SK[1]; x.beginPath(); x.moveTo(1060, 1244); x.bezierCurveTo(930, 1200, 806, 1218, 746, 1274); x.bezierCurveTo(700, 1342, 708, 1462, 764, 1532); x.bezierCurveTo(830, 1600, 900, 1610, 960, 1642); x.closePath(); x.fill(); glowAt(x, 830, 1300, 160, '236,190,150', .5);
  finger(x, [[800, 1360], [640, 1360], [505, 1392]], 84, 1); finger(x, [[810, 1282], [660, 1262], [522, 1286]], 84, 1); x.fillStyle = SK[1]; x.beginPath(); x.ellipse(818, 1330, 74, 96, 0, 0, 6.3); x.fill(); glowAt(x, 812, 1320, 110, '230,184,144', .55);
  x.fillStyle = '#efe9dc'; x.beginPath(); x.moveTo(1010, 1212); x.lineTo(1060, 1226); x.lineTo(960, 1650); x.lineTo(906, 1622); x.closePath(); x.fill(); x.restore(); }
const tableP = plate(1700, 2300, -310, -100, 1, x => { x.fillStyle = vgrad(x, -100, 2200, [[0, '#0b1626'], [.5, '#17303f'], [1, '#0a1420']]); x.fillRect(-310, -100, 1700, 2300); const r = rng(14); for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(150,190,210,${.02 + r() * .04})`; x.lineWidth = 2 + r() * 5; const y = -100 + r() * 2300; x.beginPath(); x.moveTo(-310, y); x.bezierCurveTo(200, y + 60 * (r() - .5), 700, y + 60 * (r() - .5), 1390, y + 30 * (r() - .5)); x.stroke(); } glowAt(x, 80, 560, 900, '230,160,90', .2); });
const WRIST = [tableP, { fn: (x, t) => { wristHand(x, t); feelHand(x, t); } }];
const camC = camK([[6.4, 520, 980, .92], [7.4, 500, 1080, 1.06], [8.6, 500, 1230, 1.5], [9.6, 500, 1290, 2.2]], .35);
// C2: under the skin
const skinP = plate(1900, 2500, -410, -290, 1, x => { x.fillStyle = vgrad(x, -290, 2200, [[0, '#4a3038'], [.45, '#8a5c48'], [1, '#3c2831']]); x.fillRect(-410, -290, 1900, 2500); const r = rng(22); for (let i = 0; i < 120; i++) { x.fillStyle = r() < .5 ? `rgba(232,180,140,${.03 + r() * .05})` : `rgba(50,26,40,${.04 + r() * .06})`; x.beginPath(); x.ellipse(-410 + r() * 1900, -290 + r() * 2500, 60 + r() * 220, 40 + r() * 130, r() * 3, 0, 6.3); x.fill(); }
  x.lineWidth = 2.5; for (let s = 0; s < 2; s++) for (let i = -40; i < 70; i++) { x.strokeStyle = `rgba(48,24,32,${.12 + .12 * hsh(i + s * 99)})`; x.beginPath(); for (let j = 0; j <= 50; j++) { const y = -290 + j * 50, X = -410 + i * 46 + (s ? j * 24 : -j * 20) + 900 * s * 0 + 9 * Math.sin(j * 1.7 + i) + 6 * Math.sin(j * 3.1 + i * 2); j ? x.lineTo(X, y) : x.moveTo(X, y); } x.stroke(); } });
const TR_ = polyS(0, [[120, 2300], [250, 1900], [560, 1600], [470, 1240], [620, 960], [520, 640], [760, 330], [800, -200]], 26);
const BR = [[[508, 1430], [250, 1300], [60, 1340], [-300, 1210]], [[560, 1060], [800, 1130], [960, 1330], [1390, 1380]], [[588, 830], [360, 720], [260, 520], [-200, 420]], [[600, 520], [420, 400], [380, 200], [200, -200]], [[250, 1300], [160, 1130], [-20, 1040], [-300, 1010]], [[800, 1130], [960, 1040], [1080, 860], [1390, 800]], [[350, 1800], [620, 1830], [820, 1700], [1390, 1760]]].map(p => polyS(0, p));
const CORP = Array.from({ length: 74 }, (_, i) => ({ s: hsh(i * 3), o: (hsh(i * 7) - .5) * 1.25, r: 13 + 7 * hsh(i * 11), p: hsh(i * 5) * 6 }));
const vein = (x, P, w0, t, off) => { const n = P.length, L = [], R = []; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = w0 * (1 + .34 * beat(t - off - i / n * .42 + 9)) * (w0 < 60 ? 1 - .5 * i / n : 1) / 2, nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; L.push([P[i][0] + nx, P[i][1] + ny]); R.push([P[i][0] - nx, P[i][1] - ny]); } const pth = (d = 0, e = 0) => { x.beginPath(); L.forEach((p, i) => i ? x.lineTo(p[0] + d, p[1] + e) : x.moveTo(p[0] + d, p[1] + e)); for (let i = n - 1; i >= 0; i--) x.lineTo(R[i][0] + d, R[i][1] + e); x.closePath(); }; return { L, R, pth }; };
const FLOW = t => { const u = (t - 6.62) * 1.12; return .16 * u + .05 * Math.sin(u * 6.283 - 1.2) / 1.6; };
const UNDER = [skinP, { fn: (x, t) => { [...BR.map((P, i) => [P, 40 - i * 2.5, .12 + i * .03]), [TR_, 168, 0]].forEach(([P, w, off]) => { const V = vein(x, P, w, t, off); V.pth(w * .1, w * .16); x.fillStyle = 'rgba(28,12,26,.45)'; x.fill(); V.pth(); x.fillStyle = w > 60 ? '#46507f' : '#4d5684'; x.fill(); x.save(); x.clip(); x.lineCap = x.lineJoin = 'round';
     if (w > 60) CORP.forEach(c => { const s = (((c.s + FLOW(t)) % 1) + 1) % 1, q = s * (P.length - 1), i = Math.min(P.length - 2, Math.floor(q)), f = q - i, a = V.L[i], b = V.R[i], a2 = V.L[i + 1], b2 = V.R[i + 1], m = .5 + c.o * .5, px = lerp(lerp(a[0], b[0], m), lerp(a2[0], b2[0], m), f), py = lerp(lerp(a[1], b[1], m), lerp(a2[1], b2[1], m), f); x.save(); x.translate(px, py); x.rotate(c.p + t * 1.4); x.fillStyle = '#7c3c52'; x.beginPath(); x.ellipse(0, 0, c.r, c.r * .72, 0, 0, 6.3); x.fill(); x.fillStyle = 'rgba(200,130,140,.45)'; x.beginPath(); x.ellipse(-2, -2, c.r * .5, c.r * .32, 0, 0, 6.3); x.fill(); x.restore(); });
     const side = (A, c, lw) => { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); A.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); }; side(V.L, 'rgba(26,20,52,.5)', w * .42); side(V.R, 'rgba(170,184,230,.38)', w * .3); side(V.R, 'rgba(226,232,255,.6)', w * .06); x.restore(); }); } },
 { em: (x, t) => motes(x, t, 30, 11, 0, 400, 1080, 1200, '255,214,190', .22) }];
const camU = camK([[9.0, 500, 1440, 1.7], [10.2, 520, 1220, 1.35], [11.6, 570, 960, 1.12], [12.9, 600, 820, .98]], .4);
// D: he speaks at the window, the marks gather on both panes
const litD = { amb: [18, 26, 54, .46], key: { side: -1, col: '255,190,120', a: .34 }, rims: [{ side: -1, col: '255,200,136', a: .55, w: .01 }, { side: 1, col: '160,190,250', a: .6, w: .011 }] };
const talk = t => .5 + .5 * Math.sin(t * 7.3) * Math.sin(t * 2.9);
const PANES = [nightB, { fn: (x, t) => glass(x, t) }, wallW, { fn: (x, t) => lampS(x, 190, 1502, .95, t) }, lampEm(190, 1408, 330),
 { fn: (x, t) => hero(x, { x: 540 + 4 * Math.sin(t * .8), y: 2010, h: 960, view: 'back', pose: { up: .1 + .08 * talk(t) * (1 - E(t, 19, 19.6)), la: [.12 + .03 * Math.sin(t), .12], ra: [.14 + .16 * sh2(t, 13, 13.8, 18.6, 19.6), .12 + .5 * sh2(t, 13, 13.8, 18.6, 19.6)] }, lit: litD }) }];
const camD = camK([[12.3, 770, 680, 2.1], [13.6, 750, 710, 1.9], [15.2, 560, 1010, 1.0], [15.9, 600, 960, 1.08], [17.1, 700, 850, 1.3], [18.0, 385, 850, 1.3], [18.9, 400, 880, 1.24], [20.0, 540, 1010, 1.02], [20.7, 540, 1000, 1.05]], .38);
// E: each word leaves his mouth and lands on the glass
const SAY = MARKS.filter(m => m.T > 20.5 && m.T < 23.5);
const PROF = [nightB, { fn: (x, t) => glass(x, t) }, wallW, { fn: (x, t) => { const op = SAY.reduce((s, m) => s + sh2(t, m.T - .62, m.T - .5, m.T - .3, m.T - .1), 0); hero(x, { x: 215 + 6 * Math.sin(t), y: 2340, h: 1660, face: 1, pose: { bend: .05 + .02 * op, nod: -.03 - .05 * op + .1 * E(t, 23, 23.5), na: [.12, .3], fa: [.2, .3] }, lit: { amb: [18, 26, 54, .5], key: { side: 1, col: '170,196,250', a: .42 }, rims: [{ side: 1, col: '200,216,255', a: .7, w: .005 }, { side: -1, col: '255,196,130', a: .5, w: .005 }] } });
   SAY.forEach((m, i) => { const k = seg(t, m.T - .62, m.T + .1), a = sh2(t, m.T - .62, m.T - .45, m.T + .05, m.T + .3); if (a <= 0) return; const e = ss(k), X = lerp(352, m.x, e), Y = lerp(912, m.y, e) - 60 * Math.sin(e * 3.14), s = lerp(.3, 1, e); for (let j = 0; j < 9; j++) { const q = hsh(i * 31 + j), z = hsh(i * 17 + j * 3); glowAt(x, X + (q - .5) * 150 * s, Y + (z - .5) * 90 * s, (50 + 50 * q) * s, '206,220,250', .16 * a); } x.save(); x.translate(X, Y); x.scale(s, s); x.rotate(.1 * Math.sin(t * 5 + i) * (1 - e)); x.globalAlpha = a; x.strokeStyle = '#f4f7ff'; strokeP(x, m.P, 1, 10); x.restore(); }); } }];
const camE = camK([[20.1, 480, 900, 1.25], [21.2, 500, 885, 1.17], [22.6, 555, 875, 1.12], [23.4, 590, 875, 1.16]], .4);
// F: he wipes them away, and with the next breath every one of them comes back
function wipeHand(x, t) { const P = wipeAt(t), i = E(t, 22.95, 23.35), o = E(t, 24.6, 25.2), X = P[0] + 500 * (1 - i) + 260 * o, Y = P[1] + 260 * (1 - i) + 900 * o, k = wipeK(t), v = Math.cos(k * 14) * .12; x.save(); x.translate(X, Y); x.rotate(-.5 + v); x.scale(.86, .86); x.shadowColor = 'rgba(0,0,12,.5)'; x.shadowBlur = 34; x.shadowOffsetX = 14; x.shadowOffsetY = 26; x.fillStyle = '#e6dfd1'; x.beginPath(); x.moveTo(-112, 210); x.lineTo(-170, 1500); x.lineTo(230, 1500); x.lineTo(118, 200); x.closePath(); x.fill(); x.shadowColor = 'transparent'; x.fillStyle = 'rgba(30,34,70,.35)'; x.beginPath(); x.moveTo(40, 206); x.lineTo(60, 1500); x.lineTo(230, 1500); x.lineTo(118, 200); x.fill();
  finger(x, [[-90, 80], [-170, 20], [-196, -70]], 68, 1); [[-74, -60, -92, -240, 62], [-22, -70, -28, -282, 66], [32, -66, 40, -262, 64], [82, -48, 106, -196, 56]].forEach(f => finger(x, [[f[0], f[1] + 50], [f[2], f[3]]], f[4], 1)); x.fillStyle = SK[1]; x.beginPath(); x.moveTo(-104, 230); x.bezierCurveTo(-120, 100, -122, 0, -100, -70); x.bezierCurveTo(-50, -110, 60, -110, 108, -50); x.bezierCurveTo(124, 40, 112, 120, 104, 230); x.closePath(); x.fill(); const gr = x.createLinearGradient(-120, 0, 120, 0); gr.addColorStop(0, 'rgba(236,190,150,.5)'); gr.addColorStop(1, 'rgba(70,40,44,.5)'); x.fillStyle = gr; x.fill(); x.strokeStyle = 'rgba(110,64,46,.4)'; x.lineWidth = 4; [-52, 2, 54].forEach(q => { x.beginPath(); x.moveTo(q, -40); x.lineTo(q * .8, 60); x.stroke(); });
  x.fillStyle = '#f2ecdf'; x.beginPath(); x.moveTo(-122, 176); x.quadraticCurveTo(0, 206, 126, 168); x.lineTo(130, 236); x.quadraticCurveTo(0, 270, -126, 244); x.closePath(); x.fill(); x.restore(); }
const CLEAR = [nightB, { fn: (x, t) => { glass(x, t, { wipe: true }); const a = sh2(t, 24.8, 25.3, 25.9, 26.9); if (a > 0) for (let i = 0; i < 16; i++) { const u = E(t, 24.8 + i * .02, 26.6); glowAt(x, 540 + (hsh(i) - .5) * 900 * u, 1500 - 760 * u * (.4 + hsh(i * 3)), 160 + 200 * u, '210,224,252', .1 * a); } } }, wallW, { fn: (x, t) => lampS(x, 190, 1502, .95, t) }, lampEm(190, 1408, 330), { fn: (x, t) => { if (t < 25.3) wipeHand(x, t); const k = E(t, 25.5, 27); if (k > 0) hero(x, { x: 540, y: lerp(3420, 2010, k), h: lerp(1760, 960, k), view: 'back', pose: { up: .02, la: [.1, .1], ra: [.1, .1] }, lit: litD }); } }];
const camF = camK([[22.8, 560, 850, 1.3], [24.6, 540, 900, 1.2], [25.7, 540, 900, 1.22], [27.2, 540, 1010, 1.0], [28.3, 540, 1000, 1.04]], .4);
[TIP, SOUL, WRIST, UNDER, PANES, PROF, CLEAR].forEach(L => L.forEach(l => { if (l.em) { const f = l.em; l.em = (x, t) => { if (x === bl) { x.save(); x.globalAlpha = .3; f(x, t); x.restore(); } else f(x, t); }; } }));
const SHOTS = [[0, 2.62, TIP, camA], [2.4, 6.66, SOUL, camB], [6.42, 9.4, WRIST, camC], [9.1, 12.78, UNDER, camU], [12.5, 20.36, PANES, camD], [20.3, 23.14, PROF, camE], [22.9, DUR + 1, CLEAR, camF]];
const GRADES = [(g, t) => { const gr = g.createLinearGradient(0, 0, 0, 560); gr.addColorStop(0, 'rgba(4,4,12,.86)'); gr.addColorStop(.62, 'rgba(4,4,12,.62)'); gr.addColorStop(1, 'rgba(4,4,12,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 560); },
 (g, t) => { g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .5; const f = Math.floor(t * 30); g.translate(-((f * 73) % 256), -((f * 151) % 256)); g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W + 256, H + 256); g.restore(); },
 (g, t) => { if (NOSUB) return; for (const [a, b, s] of ENG) { const k = E(t, a, a + .2) * (1 - E(t, b - .15, b)); if (k <= 0) continue; g.save(); g.globalAlpha = k; g.direction = 'ltr'; g.font = 'italic 500 42px Lora'; g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 14; g.fillStyle = '#f3ead6'; g.fillText(s, W / 2, 342); g.restore(); } },
 // how many words so far
 (g, t) => { if (NOSUB) return; const k = E(t, 12.9, 13.5); if (k <= 0) return; const n = Math.floor(nWords(t)), hot = sh2(t, 24.6, 25.1, 26.4, 27.2), s = 1 + .16 * hot + .04 * E(nWords(t) % 1, .1, .9); g.save(); g.globalAlpha = k; g.translate(960, 560); g.scale(s, s); g.fillStyle = 'rgba(8,12,28,.8)'; g.strokeStyle = 'rgba(240,194,100,.75)'; g.lineWidth = 3; g.beginPath(); g.roundRect(-92, -84, 184, 168, 24); g.fill(); g.stroke(); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd67a'; g.font = '700 84px Amiri'; g.fillText(arN(n), 0, -16); g.fillStyle = '#f3ead6'; g.font = '700 34px Amiri'; g.fillText('كلمات اليوم', 0, 50); g.restore(); }];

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
