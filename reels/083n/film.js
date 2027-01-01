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
const DUR = 10.1, NOFADE = true;
const HOOK = '', HOOK_END = 0, BIG = ['', -9, -9];
const CAP_Y = 250, CREDIT = '', SRC = '';
const CUES = [[0, 2.01, "أنا لو مكانك...", 0, [["أنا", 0.0, 0.74], ["لو", 0.74, 0.92], ["مكانك...", 0.92, 1.56]]], [2.86, 4.14, "أنت لو مكاني", 0, [["أنت", 2.92, 3.64], ["لو", 3.64, 3.78], ["مكاني", 3.78, 4.22]]], [4.16, 4.9, "ما كنتش عرفت", 0, [["ما", 4.22, 4.4], ["كنتش", 4.4, 4.68], ["عرفت", 4.68, 4.98]]], [4.92, 6.69, "تقف على رجليك تاني", 0, [["تقف", 4.98, 5.34], ["على", 5.34, 5.46], ["رجليك", 5.46, 5.92], ["تاني", 5.92, 6.24]]], [8.2, 9.99, "اسمعها تاني بقى", 0, [["اسمعها", 8.26, 8.98], ["تاني", 8.98, 9.34], ["بقى", 9.34, 9.54]]]];
const ENG = [[0, 2.01, "\"If I were you...\""], [2.86, 4.14, "If you were me,"], [4.16, 4.9, "you would not have managed"], [4.92, 6.69, "to stand on your feet again."], [8.2, 9.99, "Now hear it again."]];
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
// ===== 083 new: a tiny man, an absurd tower, and the one with the advice. plum + ice blue =====
const TH = { rim: '196,216,248', rim2: '120,98,162', amb: [24, 14, 40, .36], win: ['#8fb2e6', '#cfe2ff'], off: '#140d22', trim: '#4a3a66', key: '176,208,255' };
// ---- lib P27: people in modern clothes, cars, streets. needs const TH = { rim, rim2, amb, win:[a,b], off, trim, key }
const mLit = (side = 1, k = 0) => ({ amb: TH.amb, key: { side, col: k ? TH.key : TH.rim, a: k ? .42 * k : .2 }, rims: [{ side, col: k ? TH.key : TH.rim, a: .75, w: .012 }, { side: -side, col: TH.rim2, a: .5, w: .011 }] });
// pal: { mod: 1, jk jacket, jk2 its shade, low trousers or robe colour, thobe: 1 robe to the feet, hood: 1, hair }
const mLeg = (F, hip, kn, ft, c, up = 0) => { F.strokeStyle = c; F.lineCap = F.lineJoin = 'round'; F.lineWidth = .098; F.beginPath(); F.moveTo(...hip); F.lineTo(...kn); F.stroke(); F.lineWidth = .078; F.beginPath(); F.moveTo(...kn); F.lineTo(ft[0], ft[1] - .045); F.stroke(); F.fillStyle = '#0e1114'; F.beginPath(); F.ellipse(ft[0] + .035, ft[1] - .018, .062, .022, -up * .5, 0, 6.3); F.fill(); F.fillStyle = 'rgba(210,215,220,.5)'; F.fillRect(ft[0] - .02, ft[1] - .006, .11, .006); };
function mSide(F, p, S_) { const C = p.pal, J0 = sideJ(p), sit = p.sit || 0, dy = sit * .19, b = p.bend || 0; F.save(); F.translate(0, dy); const { P, at, S, N } = J0, st = p.stride || 0, ph = p.phase || 0, f = p.ft ? p.ft.map(q => q[0]) : [st * Math.sin(ph), -st * Math.sin(ph)], up = p.ft ? p.ft.map(q => q[1]) : [Math.max(0, Math.cos(ph)) * st * .35, Math.max(0, -Math.cos(ph)) * st * .35];
  limb(F, S_, at(S, -.03, .012), p.fa || [.1, .15], C.jk2, false);
  const leg = (i, c) => { if (sit) { const k = [.25 + i * .03, P[1] + .015]; mLeg(F, [0, P[1] + .01], k, [k[0] + .03 - i * .07, -dy], c); } else { const fx = f[i], kx = fx * .5 + .03 + up[i] * .9; mLeg(F, [0, P[1]], [kx, P[1] * .5 - up[i] * .4], [fx, -up[i]], c, p.ft ? 0 : up[i] * 4); } };
  if (C.thobe && !sit) { const hf = Math.max(...f) * .75, hb = Math.min(...f) * .75; [0, 1].forEach(i => { F.fillStyle = '#0e1114'; F.beginPath(); F.ellipse(f[i] + .035, -.014 - up[i], .058, .02, 0, 0, 6.3); F.fill(); }); smooth(F, [[-.09, -.5], [-.1, -.3], [-.118 + hb, -.014], [.118 + hf, -.014], [.1, -.3], [.09, -.5]], { 2: 1, 3: 1 }); F.fillStyle = C.low; F.fill(); F.strokeStyle = 'rgba(20,24,30,.25)'; F.lineWidth = .007; [-.03, .04].forEach(o => { F.beginPath(); F.moveTo(o * .6, -.42); F.quadraticCurveTo(o, -.2, o + (hf + hb) * .5, -.03); F.stroke(); }); } else { leg(1, C.low2 || C.low); leg(0, C.low); }
  // jacket
  const pts = [at(S, .04, -.035), at(S, .005, -.085), at(P, .17, -.102), at(P, .02, -.1), at(P, -.04, -.098), at(P, -.045, .1), at(P, .02, .104), at(P, .2, .112), at(S, .005, .078), at(S, .04, .034)]; smooth(F, pts, { 4: 1, 5: 1 }); F.fillStyle = C.jk; F.fill(); F.save(); F.clip(); F.strokeStyle = 'rgba(0,0,0,.28)'; F.lineWidth = .016; F.beginPath(); F.moveTo(...at(P, -.022, -.12)); F.lineTo(...at(P, -.022, .12)); F.stroke(); F.strokeStyle = 'rgba(235,240,245,.16)'; F.lineWidth = .006; F.beginPath(); F.moveTo(...at(S, .02, .05)); F.quadraticCurveTo(...at(P, .2, .104), ...at(P, 0, .088)); F.stroke(); F.strokeStyle = 'rgba(0,0,0,.2)'; F.beginPath(); F.moveTo(...at(P, .15, -.04)); F.quadraticCurveTo(...at(P, .09, .02), ...at(P, .1, .08)); F.stroke(); F.restore();
  // head
  F.save(); F.translate(...N); F.rotate(b + (p.nod || 0)); if (C.hood) { F.fillStyle = C.jk2; smooth(F, [[-.03, -.035], [-.1, -.045], [-.125, .015], [-.07, .055], [.03, .04], [.045, .005]]); F.fill(); }
  F.fillStyle = SKIN_C; F.fillRect(-.03, -.05, .06, .075); F.beginPath(); F.ellipse(.004, -.083, .054, .066, 0, 0, 6.3); F.fill(); F.beginPath(); F.ellipse(.058, -.075, .012, .014, .3, 0, 6.3); F.fill();
  F.fillStyle = C.hair || '#17161a'; F.beginPath(); F.moveTo(.014, -.07); F.quadraticCurveTo(.03, -.05, .057, -.053); F.quadraticCurveTo(.064, -.02, .036, -.008); F.quadraticCurveTo(.008, -.01, -.002, -.045); F.closePath(); F.fill(); smooth(F, [[.052, -.128], [.03, -.158], [-.02, -.162], [-.06, -.13], [-.066, -.075], [-.045, -.03], [-.022, -.04], [-.016, -.085], [.005, -.112], [.04, -.116]]); F.fill(); F.fillStyle = SKIN_C; F.beginPath(); F.ellipse(-.012, -.078, .011, .017, 0, 0, 6.3); F.fill(); if (C.cap) { F.fillStyle = C.cap; smooth(F, [[.055, -.12], [.03, -.17], [-.03, -.172], [-.068, -.125], [-.06, -.105], [.05, -.108]]); F.fill(); RR(F, C.cap, .03, -.125, .085, .016, .008); } F.restore();
  limb(F, S_, at(S, -.03, -.008), p.na || [.08, .12], C.jk, true); F.restore(); }
function mBack(F, p, S_) { const C = p.pal, s = p.sit || 0, L = (a, c) => a + (c - a) * s, shY = L(-.8, -.47), hm = L(-.4, -.06), st = p.stride || 0, ph = p.phase || 0;
  if (s < .9) { if (C.thobe) { [-.06, .06].forEach((a, i) => { F.fillStyle = '#0e1114'; F.beginPath(); F.ellipse(a, -.012 - .02 * st * 5 * Math.max(0, Math.sin(ph + i * Math.PI)), .04, .018, 0, 0, 6.3); F.fill(); }); const w = .012 * Math.sin(ph) * (st ? 1 : 0); smooth(F, [[-.115, hm - .06], [-.13, -.2], [-.145 + w, -.014], [.145 + w, -.014], [.13, -.2], [.115, hm - .06]], { 2: 1, 3: 1 }); F.fillStyle = C.low; F.fill(); F.strokeStyle = 'rgba(20,24,30,.28)'; F.lineWidth = .007; [-.06, 0, .06].forEach(o => { F.beginPath(); F.moveTo(o * .6, hm); F.quadraticCurveTo(o, -.2, o * 1.4 + w, -.03); F.stroke(); }); }
    else [-1, 1].forEach((d, i) => { const u = .05 * st * 6 * Math.max(0, Math.sin(ph + i * Math.PI)); F.strokeStyle = C.low; F.lineCap = 'round'; F.lineWidth = .1; F.beginPath(); F.moveTo(d * .055, hm - .04); F.lineTo(d * .06, -.22); F.stroke(); F.lineWidth = .08; F.beginPath(); F.moveTo(d * .06, -.22); F.lineTo(d * .062, -.05 - u); F.stroke(); F.fillStyle = '#0e1114'; F.beginPath(); F.ellipse(d * .066, -.02 - u, .042, .024, 0, 0, 6.3); F.fill(); }); }
  const hf = [[.07, shY - .045], [.146, shY - .02], [.142, shY + .11], [L(.126, .15), shY + .24], [L(.134, .2), hm]]; smooth(F, [[0, shY - .05], ...hf.map(a => [-a[0], a[1]]), ...hf.slice().reverse()], { 5: 1, 6: 1 }); F.fillStyle = C.jk; F.fill(); F.save(); F.clip(); F.strokeStyle = 'rgba(0,0,0,.28)'; F.lineWidth = .016; F.beginPath(); F.moveTo(-.3, hm - .025); F.lineTo(.3, hm - .025); F.stroke(); F.lineWidth = .007; F.beginPath(); F.moveTo(0, shY + .02); F.lineTo(.004, hm); F.moveTo(-.12, shY + .07); F.quadraticCurveTo(0, shY + .1, .12, shY + .07); F.stroke(); F.restore();
  limbB(F, S_, [-.122, shY + .025], p.la || [.1, .08], -1, C.jk); limbB(F, S_, [.122, shY + .025], p.ra || [.1, .08], 1, C.jk); const hy = shY - .112; F.fillStyle = SKIN_C; F.fillRect(-.032, hy + .02, .064, .07); [-1, 1].forEach(d => { F.beginPath(); F.ellipse(d * .058, hy + .004, .011, .018, 0, 0, 6.3); F.fill(); }); F.beginPath(); F.ellipse(0, hy, .056, .068, 0, 0, 6.3); F.fill(); F.fillStyle = C.cap || C.hair || '#17161a'; smooth(F, [[0, hy - .078], [-.05, hy - .062], [-.062, hy - .01], [-.05, hy + .03], [-.02, hy + .046], [.02, hy + .046], [.05, hy + .03], [.062, hy - .01], [.05, hy - .062]]); F.fill(); if (C.hood) { F.fillStyle = C.jk2; smooth(F, [[-.085, shY - .055], [-.05, shY - .03], [0, shY - .022], [.05, shY - .03], [.085, shY - .055], [.1, shY + .02], [.05, shY + .085], [0, shY + .1], [-.05, shY + .085], [-.1, shY + .02]]); F.fill(); } else { F.fillStyle = C.jk2; smooth(F, [[-.07, shY - .055], [0, shY - .042], [.07, shY - .055], [.078, shY - .015], [0, shY + .004], [-.078, shY - .015]]); F.fill(); } }
{ const a = sidePaint, b = backPaint; sidePaint = (F, p, S) => p.pal && p.pal.mod ? mSide(F, p, S) : a(F, p, S); backPaint = (F, p, S) => p.pal && p.pal.mod ? mBack(F, p, S) : b(F, p, S); }
const mm = (x, X, Y, h, face, pal, pose, lit, o = {}) => { if (o.sh !== 0) OV(x, 'rgba(0,2,4,.5)', X, Y, h * .17, h * .022); hero(x, { x: X, y: Y, h, face, view: o.back ? 'back' : 'side', pose: { ...pose, pal }, lit: lit || mLit(1), shadow: null, a: o.a ?? 1 }); };
// where the near hand is (side view), px
const mHand = (X, Y, h, face, pose) => { const J = sideJ(pose), a = pose.na, s = J.at(J.S, -.03, -.008), q = [s[0] + .17 * Math.sin(a[0]) + .19 * Math.sin(a[0] + a[1]), s[1] + .17 * Math.cos(a[0]) + .19 * Math.cos(a[0] + a[1]) + (pose.sit || 0) * .19]; return [X + face * h * q[0], Y + h * q[1]]; };
function umb(x, X, Y, r, c, rot = 0) { AT(x, X, Y, r / 200, rot, y => { LN(y, '#0b0f13', 7, [[0, -90], [0, 190]]); CV(y, '#0b0f13', 7, [0, 190], [4, 214], [22, 196]); y.fillStyle = vgradX(y, -200, 200, c); y.beginPath(); y.moveTo(-200, 0); y.bezierCurveTo(-180, -150, -70, -180, 0, -182); y.bezierCurveTo(70, -180, 180, -150, 200, 0); for (let i = 0; i < 5; i++) y.quadraticCurveTo(160 - i * 80, -34, 120 - i * 80, 0); y.closePath(); y.fill(); [-120, -40, 40, 120].forEach(a => CV(y, 'rgba(0,0,0,.28)', 3, [0, -180], [a * .9, -130], [a, -6])); CV(y, `rgba(${TH.rim},.65)`, 4, [-188, -40], [-130, -178], [0, -182]); LN(y, '#0b0f13', 6, [[0, -182], [0, -200]]); }); }
function flatsM(x, X, Y, w, h, seed, lit, c) { const r = rng(seed); x.fillStyle = vgrad(x, Y - h, Y, [[0, c[0]], [1, c[1]]]); x.fillRect(X, Y - h, w, h); RR(x, TH.trim, X - 5, Y - h - 12, w + 10, 15, 2); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(X + w * .84, Y - h, w * .16, h); if (r() < .6) { RR(x, c[0], X + w * .2, Y - h - 60, 60, 52, 4); LN(x, TH.trim, 4, [[X + w * .7, Y - h - 10], [X + w * .7, Y - h - 100]]); } const nx = Math.max(1, Math.floor(w / 92)), ny = Math.max(1, Math.floor((h - 50) / 108)); for (let j = 0; j < ny; j++) { RR(x, 'rgba(255,255,255,.035)', X, Y - h + 108 * j + 22, w, 4); for (let i = 0; i < nx; i++) { const a = X + (i + .5) * w / nx - 24, b = Y - h + 42 + j * 108, on = r() < lit; if (on) RR(x, `rgba(${TH.key},.13)`, a - 14, b - 14, 76, 92, 14); RR(x, 'rgba(0,0,0,.35)', a - 5, b - 5, 58, 74, 3); RR(x, on ? TH.win[r() < .6 ? 0 : 1] : TH.off, a, b, 48, 64, 2); if (on) { RR(x, 'rgba(60,35,10,.4)', a, b, 9 + 10 * r(), 64); RR(x, 'rgba(60,35,10,.4)', a + 38, b, 10, 64); } else PG(x, `rgba(${TH.rim},.09)`, [[a + 6, b], [a + 24, b], [a + 8, b + 64], [a, b + 64], [a, b + 20]]); RR(x, 'rgba(6,9,12,.7)', a + 22, b, 4, 64); if (r() < .25) { RR(x, TH.trim, a - 2, b + 72, 40, 20, 3); OV(x, 'rgba(0,0,0,.45)', a + 12, b + 82, 7); } } } }
function wet(x, Y, h, c, seed, X0 = -500, w = 2100, amb = 16) { x.fillStyle = vgrad(x, Y, Y + h, [[0, c[0]], [.3, c[1]], [1, c[2]]]); x.fillRect(X0, Y, w, h); const r = rng(seed); for (let i = 0; i < 80; i++) { const d = r(); OV(x, r() < .5 ? `rgba(${TH.rim},${.03 + .05 * r()})` : 'rgba(0,0,0,.2)', X0 + r() * w, Y + 20 + d * h, 50 + 160 * r(), (3 + 10 * r()) * (.5 + d)); } x.filter = 'blur(10px)'; for (let i = 0; i < amb; i++) { const X = X0 + r() * w, H = 90 + r() * 260, a = 20 + 26 * r(); x.fillStyle = vgrad(x, Y + 10, Y + 10 + H, [[0, `rgba(${TH.key},.3)`], [1, `rgba(${TH.key},0)`]]); x.fillRect(X, Y + 10, a, H); } x.filter = 'none'; for (let i = 0; i < 6; i++) { const X = X0 + r() * w, y = Y + h * (.2 + .6 * r()), a = 110 + 170 * r(); OV(x, 'rgba(4,8,12,.55)', X, y, a, a * .13); x.strokeStyle = `rgba(${TH.rim},.32)`; x.lineWidth = 3; x.beginPath(); x.ellipse(X, y, a, a * .13, 0, .2, 2.9); x.stroke(); } }
function splash(x, t, n, X0, Y0, w, h, sq = .26) { for (let i = 0; i < n; i++) { const v = t * (1.4 + hsh(i)) + hsh(i * 3), c = Math.floor(v), u = v - c, q = hsh(i * 9 + c * 1.7), X = X0 + w * hsh(i * 7 + c * 3.3), Y = Y0 + h * q; ringW(x, X, Y, (6 + 34 * u) * (.7 + q * .6), .5 * (1 - u), sq, TH.rim, 3); if (u < .5 && sq < .6) [-1, 0, 1].forEach(j => OV(x, `rgba(${TH.rim},${.8 - u * 1.6})`, X + j * 26 * u, Y - 46 * u + 80 * u * u, 2.6, 4)); } }
const fog = (x, t, Y, a, n = 6) => { for (let i = 0; i < n; i++) AT(x, ((i * 420 + t * (30 + 12 * i)) % 2200) - 560, Y + 40 * Math.sin(i * 2), [1, .24], 0, y => glowAt(y, 0, 0, 430, TH.rim2, a)); };
function lampM(x, X, Y, h, d = 1) { RR(x, '#0a0e12', X - 9, Y - h, 18, h, 6); RR(x, `rgba(${TH.rim},.35)`, X + 5, Y - h, 3, h); CV(x, '#0a0e12', 14, [X, Y - h + 10], [X, Y - h - 46], [X + d * 100, Y - h - 46]); PG(x, '#0a0e12', [[X + d * 80, Y - h - 60], [X + d * 180, Y - h - 52], [X + d * 176, Y - h - 34], [X + d * 76, Y - h - 34]]); RR(x, '#ffe2ae', X + (d > 0 ? 88 : -168), Y - h - 35, 80, 7, 3); }
// car side: the blue painting recoloured. c = tint colour
const B_vx = (x, a, b, ...c) => vgradX(x, a, b, c);
const B_body = [[24, -96], [6, -250], [34, -336], [92, -494], [176, -528], [470, -540], [752, -526], [985, -356], [1270, -316], [1366, -262], [1392, -170], [1384, -84], [1300, -70], [90, -70]];
const B_carP = (() => { const c = mk(1500, 640), x = c.getContext('2d'); x.translate(50, 600); const shp = () => smooth(x, B_body, { 0: 1, 7: 1, 12: 1, 13: 1 });
  shp(); x.fillStyle = vgrad(x, -540, -70, [[0, '#33599f'], [.36, '#234585'], [.46, '#3a66b4'], [.62, '#17306a'], [1, '#081230']]); x.fill(); x.save(); shp(); x.clip(); x.fillStyle = B_vx(x, 800, 1400, 'rgba(150,186,255,0)', 'rgba(150,186,255,.3)'); x.fillRect(800, -540, 600, 260); x.fillStyle = 'rgba(4,8,26,.75)'; x.fillRect(0, -104, 1400, 60); CV(x, 'rgba(198,218,255,.75)', 5, [20, -322], [620, -352], [985, -346]); CV(x, 'rgba(198,218,255,.6)', 4, [985, -350], [1200, -330], [1340, -270]); CV(x, 'rgba(8,16,44,.55)', 6, [140, -188], [680, -170], [1000, -196]); CV(x, 'rgba(160,190,250,.35)', 3, [140, -182], [680, -164], [1000, -190]); x.restore();
  // windows
  const gl = [[126, -348], [158, -458], [200, -494], [470, -506], [734, -494], [926, -352]]; x.fillStyle = vgrad(x, -506, -348, [[0, '#0a1230'], [1, '#22366c']]); poly(x, gl); x.fill(); x.save(); poly(x, gl); x.clip(); [[560, 70], [690, 26], [250, 60]].forEach(([a, w]) => PG(x, 'rgba(176,202,255,.15)', [[a, -348], [a + w, -348], [a + w + 90, -510], [a + 90, -510]])); [[330, 56], [600, 62]].forEach(([a, w]) => { RR(x, '#060b20', a, -440, w, 120, 18); RR(x, '#060b20', a + 10, -470, w - 20, 40, 12); }); RR(x, '#0e1a40', 452, -512, 26, 170); RR(x, '#0e1a40', 222, -512, 16, 170); x.restore(); LN(x, '#b8c8ee', 4, [...gl], 1);
  // doors, handles, mirror
  x.strokeStyle = 'rgba(4,8,28,.75)'; x.lineWidth = 4; [[[244, -344], [232, -190], [330, -96]], [[464, -346], [462, -200], [470, -96]], [[822, -350], [846, -220], [806, -96]]].forEach(p => { x.beginPath(); x.moveTo(...p[0]); x.quadraticCurveTo(...p[1], ...p[2]); x.stroke(); }); [380, 700].forEach(a => { RR(x, '#0c183c', a, -302, 66, 17, 8); RR(x, '#b9cbf4', a, -304, 66, 6, 3); }); SM(x, '#2a4c90', [[792, -398], [850, -404], [862, -366], [846, -348], [796, -352]]); CV(x, 'rgba(210,226,255,.8)', 4, [798, -394], [830, -404], [854, -390]); LN(x, '#7f96cc', 8, [[196, -536], [740, -536]]); [230, 700].forEach(a => RR(x, '#4a62a0', a, -536, 22, 16, 3));
  // lamps, bumper, arches, wheels
  PG(x, '#e8f0ff', [[1262, -290], [1350, -258], [1364, -230], [1276, -248]]); PG(x, 'rgba(120,150,220,.7)', [[1276, -248], [1364, -230], [1362, -222], [1280, -238]]); RR(x, '#0a1230', 1330, -190, 56, 54, 8); [0, 1, 2].forEach(i => RR(x, '#5a72ae', 1334, -180 + i * 15, 48, 4)); PG(x, '#8a3a48', [[10, -290], [50, -312], [66, -262], [10, -240]]); RR(x, '#05091c', 420, -92, 560, 14, 6);
  [290, 1110].forEach(a => { x.fillStyle = '#04071a'; x.beginPath(); x.arc(a, -112, 138, Math.PI, 0); x.lineTo(a + 138, -66); x.lineTo(a - 138, -66); x.fill(); OV(x, '#0a0e20', a, -114, 114); x.strokeStyle = 'rgba(150,175,235,.35)'; x.lineWidth = 3; x.beginPath(); x.arc(a, -114, 111, -2.6, -.5); x.stroke(); OV(x, '#1c2850', a, -114, 82); for (let i = 0; i < 10; i++) { const q = i * .6283; PG(x, i % 2 ? '#7f94c8' : '#a9bce8', [[a + 16 * Math.cos(q - .5), -114 + 16 * Math.sin(q - .5)], [a + 76 * Math.cos(q - .1), -114 + 76 * Math.sin(q - .1)], [a + 76 * Math.cos(q + .1), -114 + 76 * Math.sin(q + .1)], [a + 16 * Math.cos(q + .5), -114 + 16 * Math.sin(q + .5)]]); } x.strokeStyle = '#a9bce8'; x.lineWidth = 7; x.beginPath(); x.arc(a, -114, 79, 0, 6.3); x.stroke(); OV(x, '#101a3c', a, -114, 15); }); return c; })();
const carS = c => { const k = mk(1500, 640), x = k.getContext('2d'); x.filter = 'saturate(.18) brightness(1.02)'; x.drawImage(B_carP, 0, 0); x.filter = 'none'; x.save(); x.translate(50, 600); x.beginPath(); x.rect(0, -600, 1400, 600); [290, 1110].forEach(a => { x.moveTo(a + 138, -114); x.arc(a, -114, 138, 0, 6.2832); }); x.clip('evenodd'); smooth(x, B_body, { 0: 1, 7: 1, 12: 1, 13: 1 }); x.clip(); x.beginPath(); x.rect(0, -600, 1400, 600); [[126, -348], [158, -458], [200, -494], [470, -506], [734, -494], [926, -352]].reverse().forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.clip('evenodd'); x.globalCompositeOperation = 'color'; x.fillStyle = c; x.fillRect(0, -600, 1400, 600); x.globalCompositeOperation = 'overlay'; x.fillStyle = c; x.globalAlpha = .55; x.fillRect(0, -600, 1400, 600); x.restore(); return k; };
const wheel = (y, a, rot) => { OV(y, '#14191e', a, -114, 82); for (let i = 0; i < 10; i++) { const q = i * .6283 + rot; PG(y, i % 2 ? '#7c868e' : '#a9b4bc', [[a + 16 * Math.cos(q - .5), -114 + 16 * Math.sin(q - .5)], [a + 76 * Math.cos(q - .1), -114 + 76 * Math.sin(q - .1)], [a + 76 * Math.cos(q + .1), -114 + 76 * Math.sin(q + .1)], [a + 16 * Math.cos(q + .5), -114 + 16 * Math.sin(q + .5)]]); } y.strokeStyle = '#a9b4bc'; y.lineWidth = 7; y.beginPath(); y.arc(a, -114, 79, 0, 6.3); y.stroke(); OV(y, '#14191e', a, -114, 15); };
// car from the front, 800 wide, 600 high, ground at 0. c = [light, mid, dark]
const carF = (c, no) => { const k = mk(900, 660), x = k.getContext('2d'); x.translate(450, 620); [-1, 1].forEach(d => RR(x, '#07090b', d * 318 - 44, -130, 88, 130, 16)); SM(x, c[1], [[-284, -322], [-262, -400], [-200, -552], [-120, -572], [120, -572], [200, -552], [262, -400], [284, -322]]); PG(x, '#0c1318', [[-246, -332], [-182, -530], [182, -530], [246, -332]]); x.fillStyle = vgrad(x, -530, -332, [[0, 'rgba(10,16,22,1)'], [1, 'rgba(52,66,78,1)']]); poly(x, [[-240, -336], [-178, -526], [178, -526], [240, -336]]); x.fill(); PG(x, `rgba(${TH.rim},.13)`, [[-60, -336], [30, -526], [110, -526], [20, -336]]); [-100, 100].forEach(a => { RR(x, '#080c10', a - 44, -452, 88, 120, 20); RR(x, '#080c10', a - 24, -484, 48, 40, 12); }); OV(x, '#080c10', 96, -338, 62, 26);
  x.fillStyle = vgrad(x, -350, -60, [[0, c[0]], [.4, c[1]], [1, c[2]]]); smooth(x, [[-376, -66], [-392, -210], [-362, -292], [-262, -344], [0, -354], [262, -344], [362, -292], [392, -210], [376, -66]], { 0: 1, 8: 1 }); x.fill(); CV(x, 'rgba(255,255,255,.35)', 5, [-262, -338], [0, -354], [262, -338]); CV(x, 'rgba(0,0,0,.3)', 5, [-230, -330], [-190, -280], [-176, -232]); CV(x, 'rgba(0,0,0,.3)', 5, [230, -330], [190, -280], [176, -232]); RR(x, '#07090b', -170, -232, 340, 84, 18); for (let i = 0; i < 5; i++) RR(x, '#5d6972', -160, -222 + i * 15, 320, 4, 2); OV(x, '#a9b4bc', 0, -190, 24); OV(x, '#0c1216', 0, -190, 15); [-1, 1].forEach(d => { const P = [[190, -262], [330, -286], [366, -250], [350, -214], [210, -206]].map(p => [p[0] * d, p[1]]); SM(x, '#0b0f12', P.map(p => [p[0] * 1.02, p[1] * 1.01])); SM(x, '#cfd8dc', P.map(p => [d * 278 + (p[0] - d * 278) * .84, -244 + (p[1] + 244) * .76])); OV(x, '#f4f2e6', d * 262, -244, 25); OV(x, '#7f8a90', d * 318, -246, 15); SM(x, c[1], [[d * 280, -392], [d * 352, -398], [d * 366, -356], [d * 292, -348]]); RR(x, '#07090b', d * 290 - 44, -128, 88, 34, 8); }); RR(x, '#07090b', -380, -84, 760, 26, 8); RR(x, '#d6d8d2', -74, -134, 148, 42, 5); TXA(x, no, 0, -111, 32, '#20262b'); x.strokeStyle = `rgba(${TH.rim},.5)`; x.lineWidth = 4; x.beginPath(); x.moveTo(-200, -552); x.quadraticCurveTo(0, -586, 200, -552); x.stroke(); return k; };
const putF = (x, k, X, Y, s, ref = .2) => { AT(x, X, Y, s, 0, y => { y.save(); y.globalAlpha *= ref; y.scale(1, -.5); y.drawImage(k, -450, -620); y.restore(); OV(y, 'rgba(0,2,4,.65)', 0, 2, 410, 26); y.drawImage(k, -450, -620); }); };
// ---- lib k (009n 010n 122n), on top of lib_P27: small helpers, glass, bokeh, counter card, panels
const TX = (c, a) => `rgba(${c},${a})`, R1 = a => TX(TH.rim, a), R2 = a => TX(TH.rim2, a), KEY = a => TX(TH.key, a), DK = a => `rgba(2,2,8,${a})`;
const C2 = (t0, z0, t1, z1, y0 = 960, y1 = y0, x0 = 540, x1 = x0) => camK([[t0, x0, y0, z0], [t1, x1, y1, z1]], .3);
const PLT = (draw, p = 1, b) => plate(1900, 2700, -410, -390, p, draw, b);
const Fn = (fn, p = 1) => ({ p, fn }), Em = (em, p = 1) => ({ p, em });
const RAIN = (n = 110, a = .32, sl = -.12, p = 1.2) => Fn((x, t) => rainB(x, t, n, -400, -300, 1900, 2500, sl, TH.rim, a), p);
const bokeh = (x, n, seed, X, Y, w, h, a = .2) => { const r = rng(seed); for (let i = 0; i < n; i++) { const R = 18 + 52 * r(), px = X + r() * w, py = Y + r() * h; OV(x, r() < .6 ? KEY(a * (.5 + .5 * r())) : R1(a * .5), px, py, R); x.strokeStyle = KEY(a * .5); x.lineWidth = 2; x.beginPath(); x.arc(px, py, R, 0, 6.3); x.stroke(); } };
// running drops on a pane
const glassK = (x, t, X, Y, w, h, n = 40, s = 1) => CL(x, X, Y, w, h, 2, y => { rainB(y, t, n * 1.6, X - 60, Y - 40, w + 120, h + 80, -.16, TH.rim, .22); for (let i = 0; i < n; i++) OV(y, R1(.28), X + hsh(i * 3) * w, Y + hsh(i * 7) * h, s * (2 + 3 * hsh(i)), s * (3 + 4 * hsh(i * 5))); for (let i = 0; i < n * .4; i++) { const u = (t * (.1 + .2 * hsh(i)) + hsh(i * 5)) % 1.15, px = X + w * hsh(i * 11 + 2), py = Y + h * u; CV(y, R1(.16), 4 * s, [px + 3, py - 90 * s], [px - 3, py - 40 * s], [px, py]); OV(y, R1(.55), px, py, 5 * s, 8 * s); } });
const card = (g, lab, val, k, sub, X = 44, Y = 440, w = 190) => { if (k <= 0 || NOSUB) return; g.save(); g.globalAlpha = k; RR(g, 'rgba(5,5,14,.8)', X, Y, w, 158, 20); g.strokeStyle = KEY(.6); g.lineWidth = 3; g.beginPath(); g.roundRect(X, Y, w, 158, 20); g.stroke(); TXA(g, lab, X + w / 2, Y + 36, 34, '#d9d3cc'); TXA(g, val, X + w / 2, Y + 100, 70, TH.win[1]); g.restore(); };
const panK = (x, X, Y, w, h, lab, k, fn, lx = 24) => { if (k <= .002) return; const hk = h * k, y0 = Y + (h - hk) / 2; CL(x, X, y0, w, hk, 14, y => { y.translate(X, Y); fn(y); if (lab && !NOSUB) { y.fillStyle = vgrad(y, h - 120, h, [[0, 'rgba(3,4,10,0)'], [1, 'rgba(3,4,10,.9)']]); y.fillRect(0, h - 120, w, 120); TXA(y, lab, w - lx, h - 40, 44, '#f0e4cc', 'right'); } }); x.strokeStyle = R1(.35); x.lineWidth = 3; x.beginPath(); x.roundRect(X, y0, w, hk, 14); x.stroke(); };
const carK = (x, k, X, Y, s, d, rot) => AT(x, X, Y, [s * d, s], 0, y => { OV(y, DK(.6), 700, 4, 700, 24); y.drawImage(k, -50, -600); wheel(y, 290, rot); wheel(y, 1110, rot); PG(y, KEY(.16), [[1350, -250], [2300, -330], [2300, -20], [1350, -200]]); });
// several people walking away from us: list of [X, Y, h, pal, speed, phase, umbrella colours or 0]
const crowdK = (x, t, L, lit) => L.forEach(([X, Y, h, pal, v, ph, um]) => { const a = t * v + ph, bob = -.006 * h * Math.abs(Math.cos(a)), R = h * .36, tl = -.2 + .04 * Math.sin(t * 1.3 + ph); if (um) { const hx = X + h * .212, hy = Y - h * .8 + bob; umb(x, hx + Math.sin(tl) * .95 * R, hy - Math.cos(tl) * .95 * R, R, um, tl); } mm(x, X, Y + bob, h, 1, pal, { stride: .1, phase: a, la: [.1 + .05 * Math.sin(a), .08], ra: um ? [.3, 2.62] : [.1 - .05 * Math.sin(a), .08] }, lit || mLit(1, .25), { back: 1 }); });
// ---- lib up (082n 083n 085n): on top of lib_P27 (with p.ft = free feet) and lib_k. lazy plates, arm IK, stairs, boxes
const LP_ = (draw, p = 1, w = 1900, h = 2700, X = -410, Y = -390) => { let c; return { get c() { return c || (c = plate(w, h, X, Y, p, draw).c); }, x: X, y: Y, p, bg: true }; };
const ikA = (dx, dy, U = .17, L = .19) => { const d = clamp(Math.hypot(dx, dy), .05, U + L - .002), b = Math.acos(clamp((d * d - U * U - L * L) / (2 * U * L), -1, 1)); return [Math.atan2(dx, dy) - Math.atan2(L * Math.sin(b), U + L * Math.cos(b)), b]; };
const rch = (X, Y, h, face, pose, tx, ty, far) => { const J = sideJ(pose), s = J.at(J.S, -.03, far ? .012 : -.008); return ikA((tx - X) / h * face - s[0], (ty - Y) / h - s[1] - (pose.sit || 0) * .19); };
const edg = (x, P, a = .5, w = 3) => LN(x, R1(a), w, P);
// a rows-of-flats skyline band: seeds from sd, tops between h0 and h1
const sky_ = (x, Y, h0, h1, sd, lit, c, X0 = -410, X1 = 1500) => { const r = rng(sd); let X = X0; while (X < X1) { const w = 170 + 190 * r(), h = h0 + (h1 - h0) * r(); flatsM(x, X, Y, w, h, Math.floor(r() * 9999), lit, c); X += w + 4; } };
const mist = (x, Y, h, a, c = TH.rim2) => { x.fillStyle = vgrad(x, Y - h, Y, [[0, `rgba(${c},0)`], [1, `rgba(${c},${a})`]]); x.fillRect(-900, Y - h, 3200, h); };
// cardboard box, X centre, Y bottom. o: d depth, wet 0..1, sag 0..1, open 0..1 (top flaps), c colours
function boxC(x, X, Y, w, h, lab, o = {}) { const c = o.c || ['#8d7048', '#5f4a30', '#a98a5c', '#3e3020'], d = o.d ?? w * .16, sg = (o.sag || 0) * h * .12, W2 = w / 2; AT(x, X, Y, 1, o.r || 0, y => {
  PG(y, c[1], [[W2, 0], [W2 + d, -d * .6], [W2 + d, -h - d * .6 + sg], [W2, -h + sg]]);
  if (o.open) { PG(y, '#0c0a0a', [[-W2, -h], [W2, -h], [W2 + d, -h - d * .6], [-W2 + d, -h - d * .6]]); const q = o.open; PG(y, c[1], [[-W2 + d, -h - d * .6], [W2 + d, -h - d * .6], [W2 + d + 8, -h - d * .6 - h * .36 * q], [-W2 + d + 8, -h - d * .6 - h * .36 * q]]); }
  else PG(y, c[2], [[-W2, -h + sg], [W2, -h + sg], [W2 + d, -h - d * .6 + sg], [-W2 + d, -h - d * .6 + sg]]);
  y.fillStyle = vgrad(y, -h, 0, [[0, c[0]], [1, c[1]]]); y.beginPath(); y.moveTo(-W2, 0); y.lineTo(W2, 0); y.quadraticCurveTo(W2 + sg * .8, -h * .4, W2, -h + sg); y.quadraticCurveTo(0, -h + sg * 2, -W2, -h + sg); y.quadraticCurveTo(-W2 - sg * .8, -h * .4, -W2, 0); y.fill();
  if (!o.open) { PG(y, 'rgba(214,190,140,.34)', [[-w * .07, -h + sg * 1.4], [w * .07, -h + sg * 1.4], [w * .07, -h * .74], [-w * .07, -h * .74]]); PG(y, 'rgba(214,190,140,.24)', [[-w * .07, -h + sg], [w * .07, -h + sg], [w * .07 + d, -h - d * .6 + sg], [-w * .07 + d, -h - d * .6 + sg]]); }
  else { const q = o.open; PG(y, c[2], [[-W2, -h], [W2, -h], [W2 + w * .03, -h + h * .3 * q], [-W2 - w * .03, -h + h * .3 * q]]); PG(y, c[1], [[W2, -h], [W2 + d, -h - d * .6], [W2 + d + w * .3 * q, -h - d * .6 - h * .06], [W2 + w * .3 * q, -h + h * .03]]); PG(y, c[0], [[-W2, -h], [-W2 + d, -h - d * .6], [-W2 + d - w * .32 * q, -h - d * .6 - h * .04], [-W2 - w * .32 * q, -h + h * .05]]); edg(y, [[-W2 - w * .03, -h + h * .3 * q], [W2 + w * .03, -h + h * .3 * q]], .4); }
  if (o.wet) { y.save(); y.beginPath(); y.rect(-W2 - sg, -h * .96 * o.wet - 30, w + 2 * sg, h * .96 * o.wet + 30); y.clip(); y.fillStyle = 'rgba(8,9,16,.5)'; y.beginPath(); y.moveTo(-W2 - sg, 0); for (let i = 0; i <= 14; i++) y.lineTo(-W2 - sg + (w + 2 * sg) * i / 14, -h * .9 * o.wet - 14 * Math.sin(i * 2.1) - 10 * Math.sin(i * 5.3)); y.lineTo(W2 + sg, 0); y.fill(); y.restore(); }
  edg(y, [[-W2, 0], [-W2, -h + sg]], .55); edg(y, [[-W2, -h + sg], [W2, -h + sg]], .3, 2); edg(y, [[-W2 + d, -h - d * .6 + (o.open ? 0 : sg)], [W2 + d, -h - d * .6 + (o.open ? 0 : sg)]], .45);
  if (lab && !(o.nolab)) TXA(y, lab, 0, -h * (o.open ? .36 : .42), Math.min(h * .44, w * .3), o.ink || '#1d150c'); }); }
// slatted step block, side view. s = .8 - frac(P) + i, steps rise to the right; (X, Y) = point of s 0
function stairSide(x, X, Y, W, Hh, P, i0, i1, o = {}) { const fr = P - Math.floor(P), fl = Math.floor(P); for (let i = i0; i <= i1; i++) { const s = .8 - fr + i, cx = X + s * W, y = Y - s * Hh, a = cx - W / 2, k = i + fl; x.fillStyle = vgrad(x, y, y + 620, [[0, o.c0 || '#2b3850'], [.2, o.c1 || '#1a2436'], [1, '#05070c']]); x.fillRect(a, y, W + 2, 1700); RR(x, o.ct || '#465676', a - 10, y - 6, W + 12, 18, 3); RR(x, `rgba(${TH.key},.72)`, a - 10, y - 7, 34, 9, 2); RR(x, 'rgba(0,0,0,.35)', a - 2, y + 12, W + 4, 12); for (let j = 0; j < 3; j++) OV(x, 'rgba(0,0,0,.14)', a + W * hsh(k * 3 + j), y + 50 + 60 * j, 30 + 30 * hsh(k + j), 9); edg(x, [[a, y + 12], [a, y + Hh]], .22, 3); } }
const climbFt = (c, W, Hh, h) => [0, 1].map(k => { const u = (((c + k) % 2) + 2) % 2, s = u < 1 ? .8 - u : -.2 + ss(u - 1), l = u < 1 ? 0 : Math.sin(Math.PI * (u - 1)) * .75; return [s * W / h - .035, (s * Hh + l * Hh) / h]; });
// staircase seen from its foot, steps coming down toward us by P
const sfY = n => 1000 - 800 * (n * .17 - 1.5) / (.9 + n * .3), sfK = n => 800 / (.9 + n * .3);
function stairFront(x, P, o = {}) { const fr = P - Math.floor(P), hw = o.hw || 1.35; for (let i = 34; i >= -1; i--) { const n = i - fr; if (.9 + n * .3 < .45) continue; const k = sfK(n), y = sfY(n), y1 = sfY(n) + .17 * k, kb = sfK(n + 1), yb = y + 0, ybk = 1000 - 800 * (n * .17 - 1.5) / (1.2 + n * .3), q = clamp(1 - n / 26), A = 540 - hw * k, B = 540 + hw * k; PG(x, rgbm([20, 26, 40], [64, 78, 106], q * .9), [[A, y], [B, y], [540 + hw * kb, ybk], [540 - hw * kb, ybk]]); x.fillStyle = vgrad(x, y, y1, [[0, rgbm([16, 21, 33], [40, 52, 74], q)], [1, rgbm([8, 11, 18], [17, 23, 35], q)]]); x.fillRect(A, y, B - A, y1 - y + 1); x.fillStyle = `rgba(${TH.key},${.22 + .5 * q})`; x.fillRect(A, y - .012 * k, B - A, .028 * k); for (let j = 0; j < 4; j++) { const u = hsh(j * 7 + (i + Math.floor(P)) * 3); x.fillStyle = `rgba(${TH.rim},${.1 * q})`; x.fillRect(A + (B - A) * u, y, 5 + 8 * hsh(j), (y1 - y) * .9); } } }
const FY = 1690, ICEC = '#bcd6ff';
const CR = { mod: 1, jk: '#4a6a96', jk2: '#314a70', low: '#2a2140', low2: '#1e1730' }, SM_ = { mod: 1, jk: '#8d6a92', jk2: '#624866', low: '#3b3152', low2: '#2a2240', cap: '#33264a' };
const BXC = ['#8b6c62', '#5f4850', '#a88a7c', '#3c2c3a'];
// the lobby
const LB0 = LP_(x => { x.fillStyle = vgrad(x, -390, FY - 60, [[0, '#0b0714'], [.45, '#2a1f40'], [1, '#3d2f58']]); x.fillRect(-800, -390, 3000, 2100); for (let j = 0; j < 9; j++) for (let i = 0; i < 13; i++) { const X = -800 + i * 240 + (j % 2) * 120, Y = -120 + j * 200; x.strokeStyle = 'rgba(10,6,20,.4)'; x.lineWidth = 4; x.strokeRect(X, Y, 240, 200); if (hsh(i * 3 + j * 7) < .5) CV(x, R1(.05), 5, [X + 20, Y + 30], [X + 140, Y + 70], [X + 200, Y + 190]); } [-520, 850, 1760].forEach(a => glowAt(x, a, 420, 620, '150,140,220', .16));
  // goods lift frame
  RR(x, '#0a0612', 176, 500, 588, FY - 560, 6); RR(x, vgradX(x, 176, 764, ['#8d84ac', '#5b5078', '#8d84ac']), 184, 508, 572, FY - 568, 4); RR(x, '#0a0612', 210, 540, 520, FY - 600, 2);
  RR(x, '#0d0818', 300, 420, 340, 68, 10); edg(x, [[300, 420], [640, 420]], .5); RR(x, '#0d0818', 800, 1060, 70, 170, 10); [[1105, 0], [1180, 1]].forEach(([y, i]) => { OV(x, '#54487a', 835, y, 22); PG(x, ICEC, i ? [[823, y - 6], [847, y - 6], [835, y + 10]] : [[823, y + 6], [847, y + 6], [835, y - 10]]); });
  // post boxes and the glass entrance
  RR(x, '#1a1230', 930, 700, 380, 420, 6); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { RR(x, '#57496f', 942 + i * 91, 712 + j * 81, 84, 74, 4); RR(x, '#0f0a1c', 958 + i * 91, 730 + j * 81, 52, 7, 3); edg(x, [[944 + i * 91, 713 + j * 81], [1024 + i * 91, 713 + j * 81]], .4, 2); TXA(x, arD(1 + i + j * 4), 984 + i * 91, 762 + j * 81, 24, '#d8cfea'); if (hsh(i + j * 5) < .3) PG(x, '#c9c2dc', [[964 + i * 91, 726 + j * 81], [1004 + i * 91, 722 + j * 81], [1004 + i * 91, 738 + j * 81], [964 + i * 91, 738 + j * 81]]); }
  RR(x, '#0a0612', 1420, 560, 560, FY - 620, 4); RR(x, vgrad(x, 570, FY - 60, [[0, '#120b22'], [1, '#3b3262']]), 1434, 574, 532, FY - 634); flatsM(x, 1440, FY - 62, 220, 560, 7, .3, ['#241a3c', '#140d24']); flatsM(x, 1670, FY - 62, 290, 760, 9, .25, ['#1e1534', '#100a1e']); RR(x, '#57496f', 1690, 574, 16, FY - 634);
  RR(x, '#57496f', -240, 620, 330, 480, 6); CL(x, -226, 634, 302, 452, 0, y => { y.fillStyle = '#1a1230'; y.fillRect(-226, 634, 302, 452); for (let i = 0; i < 5; i++) OV(y, ['#3d5f8f', '#5b4a7a', '#2c456d'][i % 3], -160 + 60 * i, 760 + 130 * hsh(i * 3), 110, 46, i); });
  // floor
  x.fillStyle = vgrad(x, FY - 60, 2310, [[0, '#4a3c68'], [.25, '#231936'], [1, '#08040f']]); x.fillRect(-800, FY - 60, 3000, 900); RR(x, '#6a5b8c', -800, FY - 72, 3000, 14); for (let i = -12; i < 16; i++) LN(x, 'rgba(8,4,16,.35)', 4, [[540 + i * 170, FY - 58], [540 + i * 420, 2310]]); [1700, 1800, 1970].forEach(y => LN(x, 'rgba(8,4,16,.3)', 4, [[-800, y], [2200, y]])); x.filter = 'blur(14px)'; [[250, 470, .2], [1440, 520, .22], [-210, 270, .1]].forEach(([a, w, k]) => { x.fillStyle = vgrad(x, FY - 50, FY + 330, [[0, KEY(k)], [1, KEY(0)]]); x.fillRect(a, FY - 50, w, 400); }); x.filter = 'none'; }, 1, 3000, 2700, -800);
// inside of the lift and its doors. op 1 open
const liftIn = (x, op) => { CL(x, 210, 540, 520, FY - 600, 0, y => { y.fillStyle = vgrad(y, 540, FY - 60, [[0, '#b9cdf0'], [.15, '#7f8fbe'], [1, '#4d4774']]); y.fillRect(210, 540, 520, 1100); for (let i = 1; i < 4; i++) LN(y, 'rgba(20,12,40,.3)', 4, [[210 + i * 130, 540], [210 + i * 130, FY - 110]]); RR(y, '#e8f1ff', 260, 552, 420, 12, 5); RR(y, '#c6d2ec', 216, 1180, 508, 16, 8); PG(y, '#2b2146', [[210, FY - 60], [250, FY - 120], [690, FY - 120], [730, FY - 60]]); }); };
const liftDoors = (x, op) => CL(x, 210, 540, 520, FY - 600, 0, y => { const w = 262 * (1 - op); if (w < 1) return; [[210, 0], [730 - w, 1]].forEach(([X, r]) => { y.fillStyle = vgradX(y, X, X + w, r ? ['#8d84ac', '#6c6190', '#54487a'] : ['#54487a', '#6c6190', '#8d84ac']); y.fillRect(X, 540, w, 1100); LN(y, 'rgba(10,6,20,.6)', 5, [[r ? X : X + w, 540], [r ? X : X + w, FY - 60]]); edg(y, [[r ? X + 6 : X + w - 8, 540], [r ? X + 6 : X + w - 8, FY - 60]], .5); }); });
// the cat on top, looking down by lk
const catT = (y, t, lk = 0) => { const k = '#171020'; CV(y, k, 17, [46, -18], [118, -10], [88 + 18 * Math.sin(t * 3.3), -112 + 8 * Math.sin(t * 4.1)]); SM(y, k, [[-54, 0], [-46, -62], [-10, -84], [40, -70], [62, -24], [58, 0]], { 0: 1, 5: 1 }); [-34, -14].forEach(a => LN(y, k, 17, [[a, -30], [a - 2, -5]])); AT(y, -34, -92, 1, -.1 - .5 * lk, z => { OV(z, k, 0, 0, 37, 32); PG(z, k, [[-32, -14], [-30, -54], [-6, -28]]); PG(z, k, [[32, -14], [30, -54], [6, -28]]); [-13, 13].forEach(a => { OV(z, '#cfe2ff', a - 3 * lk, -2 + 6 * lk, 8, 8 * (.12 + .88 * clamp(Math.abs(Math.sin(t * 1.35 + .6)) * 9))); OV(z, '#171020', a - 3 * lk, -2 + 7 * lk, 3, 7); }); CV(z, R1(.7), 4, [-34, -4], [-28, -26], [-12, -30]); }); CV(y, R1(.6), 4, [-46, -58], [-10, -88], [34, -74]); };
// what he carries, from the bottom: [height, painter] on y = 0 upward
const TWR = [
 [112, y => boxC(y, 0, 0, 330, 112, 'زجاج', { c: BXC, d: 34 })],
 [150, y => { RR(y, '#0c0716', -196, -14, 30, 16); RR(y, '#0c0716', 166, -14, 30, 16); RR(y, vgrad(y, -150, 0, [[0, '#3f6d9c'], [1, '#274a73']]), -180, -150, 360, 110, 28); RR(y, '#54487a', 0, 0, 0, 0); RR(y, '#4d7fb2', -206, -104, 62, 94, 24); RR(y, '#4d7fb2', 144, -104, 62, 94, 24); RR(y, '#5c90c4', -146, -74, 144, 48, 14); RR(y, '#5c90c4', 2, -74, 144, 48, 14); RR(y, '#223f63', -150, -28, 300, 20, 6); edg(y, [[-150, -149], [150, -149]], .6, 4); }],
 [300, y => { RR(y, vgradX(y, -92, 92, ['#9fa9c8', '#dde5f6', '#8c93b6']), -92, -300, 184, 298, 14); LN(y, 'rgba(30,20,50,.5)', 5, [[-92, -196], [92, -196]]); RR(y, '#4a4068', 58, -280, 12, 62, 6); RR(y, '#4a4068', 58, -176, 12, 90, 6); RR(y, '#8f6b9a', -64, -270, 40, 32, 3); RR(y, '#5c90c4', -30, -262, 34, 42, 3); RR(y, '#c9a0b4', -60, -226, 30, 22, 3); edg(y, [[-88, -290], [-88, -12]], .7, 5); }],
 [96, y => { RR(y, '#6d4a78', -128, -96, 256, 94, 16); RR(y, '#523659', -128, -52, 256, 9); [-70, 62].forEach(a => RR(y, '#3b2743', a, -96, 18, 94)); RR(y, '#3b2743', -36, -112, 72, 20, 9); edg(y, [[-112, -95], [112, -95]], .6, 4); }],
 [84, y => { boxC(y, 0, 0, 200, 84, 'كتب', { c: ['#76608a', '#53436a', '#937aa8', '#33264a'], d: 24 }); }],
 [70, y => { RR(y, '#a98a5c', -30, 0, 0, 0); PG(y, '#8a5f58', [[-64, -60], [-10, -60], [-18, 0], [-56, 0]]); RR(y, '#a4736a', -69, -68, 64, 15, 4); for (let i = 0; i < 7; i++) { const a = -2.7 + i * .42; SM(y, i % 2 ? '#3f6a6c' : '#2f5158', [[-37, -62], [-37 + 50 * Math.cos(a) - 8, -66 + 60 * Math.sin(a)], [-37 + 84 * Math.cos(a), -70 + 86 * Math.sin(a)], [-37 + 50 * Math.cos(a) + 12, -58 + 56 * Math.sin(a)]]); } AT(y, 52, 0, 1, 0, z => { RR(z, '#33264a', -36, -56, 72, 56, 8); RR(z, '#43345e', -36, -66, 72, 14, 7); }); }]];
const tower = (x, X, Y, t, sw, lk = 0, s = 1) => AT(x, X, Y, s, 0, y => { let n = 0; const go = () => { if (n >= TWR.length) { AT(y, 50, -64 + 64, .84, 0, z => catT(z, t, lk)); return; } const q = TWR[n++]; y.rotate(sw * (.55 + .22 * n) + .012 * Math.sin(t * 2.3 + n * 1.4)); q[1](y); y.translate(4 * Math.sin(n * 2.2), -q[0]); go(); }; go(); });
// carrier: arms straight up, hands flat under the box
const carry = (x, X, Y, h, t, sw, o = {}) => { const top = Y - h * 1.085 + (o.dy || 0), pz = { bend: .05 + .02 * Math.sin(t * 5), nod: -.18, na: [2.86 + .04 * Math.sin(t * 9), .14], fa: [3.02, .12], ...o.pose }; OV(x, 'rgba(4,2,10,.55)', X, Y + 2, 190 * h / 480, 18); mm(x, X, Y, h, o.f || 1, SM_, pz, mLit(1, .4), { back: o.back, sh: 0 }); tower(x, X + (o.tx ?? 10), top, t, sw, o.lk || 0, o.s || 1); for (let i = 0; i < 4; i++) { const u = (t * 1.3 + i * .27) % 1, a = -2.6 + i * .5; OV(x, `rgba(196,216,248,${.85 * (1 - u)})`, X - 30 * h / 480 + 70 * u * Math.cos(a), Y - h * .93 + 60 * u * Math.sin(a) + 60 * u * u, 4.5, 7, a + 1.57); } };
const cup = (x, X, Y, r = 0, s = 1) => AT(x, X, Y, s, r, y => { PG(y, '#e4e9f6', [[-22, -40], [22, -40], [16, 34], [-16, 34]]); PG(y, '#5c90c4', [[-20, -14], [20, -14], [18, 14], [-18, 14]]); RR(y, '#33264a', -25, -50, 50, 13, 5); });
const swT = t => .006 * Math.sin(t * 1.9) + .005 * Math.sin(t * 3.7 + 1);
// critic: talking with one finger, cup in the other hand
const talk = (x, X, Y, h, t, o = {}) => { const w = Math.sin(t * 9), pz = { bend: -.03 + .02 * Math.sin(t * 4.5), nod: .03 + .05 * Math.sin(t * 9), fa: [.45, 1.5], na: [1.0 + .1 * w, 1.0 + .3 * w] }; mm(x, X, Y, h, -1, CR, pz, mLit(-1, .5)); const J = sideJ(pz), s = J.at(J.S, -.03, .012), c = [X - h * (s[0] + .17 * Math.sin(.45) + .2 * Math.sin(1.95)), Y + h * (s[1] + .17 * Math.cos(.45) + .2 * Math.cos(1.95))]; cup(x, c[0] - 6, c[1] - 16, .05, h / 640); const H1 = mHand(X, Y, h, -1, pz), a = 2.0 + .4 * w; LN(x, '#a57d68', .021 * h, [H1, [H1[0] - .055 * h * Math.sin(a), H1[1] + .055 * h * Math.cos(a)]]); };
const flr = (x, t, n = 20) => motes(x, t, n, 4, 0, 600, 1500, 1000, '190,200,240', .35);
const num = (x, s) => TXA(x, s, 470, 456, 46, ICEC);
const S1 = [LB0, { fn: (x, t) => { liftIn(x, 0); liftDoors(x, 0); num(x, arD(lerp(9, 7, seg(t, 0, 2)))); carry(x, 470, FY + 40, 450, t, swT(t), { s: .78 }); talk(x, 930, FY + 60, 660, t); flr(x, t); } }];
const S2 = S1;
// the small box: kicked over, lifted
const bxS = [700, FY + 50];
const LU = t => ss(seg(t, 3.55, 4.15));
const S3 = [LB0, { fn: (x, t) => { liftIn(x, 0); liftDoors(x, 0); num(x, arD(6)); const k = sh2(t, 2.9, 3.08, 3.12, 3.35); carry(x, 400, FY + 40, 450, t, swT(t), { s: .78, pose: { ft: [[.0 + .24 * k, .07 * k], [-.02, 0]] } }); const sl = 1 - Math.pow(1 - seg(t, 3.02, 3.6), 3), u = LU(t), X = 930, h = 660, Y = FY + 60, bx = lerp(560, 735, sl), by = lerp(FY + 62, FY - 130, u), pz = { bend: lerp(.06, .62, ss(seg(t, 3.15, 3.6))) * (1 - .55 * u), nod: .15 }, hd = [lerp(X - 150, bx + 60, ss(seg(t, 3.2, 3.6))), lerp(Y - 330, by - 78, ss(seg(t, 3.2, 3.6)))]; mm(x, X, Y, h, -1, CR, { ...pz, fa: rch(X, Y, h, -1, pz, hd[0] - 40, hd[1] + 30, 1) }, mLit(-1, .5)); boxC(x, bx, by, 190, 150, '٤٠ كجم', { c: BXC, d: 30 }); const q = rch(X, Y, h, -1, pz, hd[0] + 30, hd[1] + 10); AT(x, 0, 0, 1, 0, y => { const J = sideJ(pz), s = J.at(J.S, -.03, -.008), p = [X - h * s[0], Y + h * s[1]], e = [p[0] - h * .17 * Math.sin(q[0]), p[1] + h * .17 * Math.cos(q[0])], w = [hd[0] + 30, hd[1] + 10]; LN(y, '#37507a', .1 * h, [p, e, w]); OV(y, '#9a7568', w[0] - 12, w[1] + 12, 21, 17, .5); }); flr(x, t); } }];
// he shakes under one box
const S4 = [LB0, { fn: (x, t) => { liftIn(x, 0); liftDoors(x, 0); const j = lerp(3, 9, seg(t, 4.2, 5)), X = 930, h = 660, Y = FY + 60, kx = Math.sin(t * 41), u = seg(t, 4.2, 5.1), pz = { bend: .1 - .3 * u, nod: -.1 - .15 * u, ft: [[.05 + .012 * kx, 0], [-.06 - .012 * Math.sin(t * 37), 0]] }, bx = X - 200 + j * Math.sin(t * 47), by = FY - 190 + 40 * u + j * Math.cos(t * 39); mm(x, X + .4 * j * kx, Y, h, -1, CR, { ...pz, na: rch(X, Y, h, -1, pz, bx + 60, by - 10), fa: rch(X, Y, h, -1, pz, bx - 40, by + 4, 1) }, mLit(-1, .5)); boxC(x, bx, by, 190, 150, '٤٠ كجم', { c: BXC, d: 30, r: -.05 + .02 * Math.sin(t * 31) }); OV(x, '#9a7568', bx + 62, by - 6, 22, 16, .3); for (let i = 0; i < 7; i++) { const q = (t * 2 + i * .143) % 1, a = -2.9 + i * .45; OV(x, `rgba(196,216,248,${.9 * (1 - q)})`, X - 10 + 120 * q * Math.cos(a), Y - h * .98 + 90 * q * Math.sin(a) + 80 * q * q, 6, 10, a + 1.57); } flr(x, t); } }];
// down he goes, backwards, the box on his chest
const FL_ = t => { const u = clamp((t - 5.0) / .62), b = t > 5.62 ? .07 * Math.abs(Math.sin((t - 5.62) * 11)) * Math.exp(-(t - 5.62) * 6) : 0; return 1.5 * u * u * (1.2 - .2 * u) - b; };
const fallen = (x, t, X, Y, h, na) => { const r = FL_(t); AT(x, X, Y, 1, r, y => { const pz = { bend: -.02, nod: -.06 }; mm(y, 0, 0, h, -1, CR, { ...pz, na: na || [1.35, .5], fa: [1.25, .6], ft: [[.02, .02], [.03 + .1 * seg(t, 5.2, 5.6), .1 * seg(t, 5.2, 5.6)]] }, mLit(-1, .5), { sh: 0 }); AT(y, -.155 * h, -.56 * h, 1, -1.5, z => boxC(z, 0, 95, 190, 150, '٤٠ كجم', { c: BXC, d: 30 })); }); };
const S5 = [LB0, { fn: (x, t) => { const op = ss(seg(t, 5.9, 6.6)); liftIn(x, op); liftDoors(x, op); num(x, arD(5)); carry(x, 400, FY + 40, 450, t, swT(t), { s: .78, lk: ss(seg(t, 5.6, 6)) }); OV(x, 'rgba(4,2,10,.5)', 1050, FY + 66, 330 * seg(t, 5.2, 5.6), 20); fallen(x, t, 740, FY + 60, 660); const d = seg(t, 5.55, 6.9); if (d > 0) for (let i = 0; i < 16; i++) { const a = hsh(i) * 2 - 1; OV(x, `rgba(200,206,240,${.34 * (1 - d)})`, 1050 + 420 * a * (1 - Math.pow(1 - d, 2)), FY + 50 - 90 * hsh(i * 3) * d, 26 + 70 * d * hsh(i * 7), 18 + 36 * d); } const cu = seg(t, 5.05, 6.6), cx = 820 - 330 * (1 - Math.pow(1 - cu, 2)); cup(x, cx, lerp(FY - 300, FY + 110, clamp(cu * 3.4) ** 2), -1.57 - 7 * (1 - Math.pow(1 - cu, 2)), 1.1); flr(x, t); } }];
// he walks into the lift, backs turned, the cat still looking
const S6 = [LB0, { fn: (x, t) => { const u = ss(seg(t, 6.7, 8.0)), w = t * 7.5, s = lerp(1, .74, u), Y = lerp(FY + 50, FY - 78, u), X = lerp(430, 462, u), h = 450 * s; liftIn(x, 1); num(x, '٢٦٠ كجم'); CL(x, u > .55 ? 210 : -800, u > .55 ? 540 : -390, u > .55 ? 520 : 3000, u > .55 ? FY - 560 : 2700, 0, y => carry(y, X, Y, h, t, swT(t) * .8, { back: 1, s: s * .78, tx: 0, lk: 1, pose: { stride: .1 * (1 - seg(t, 7.8, 8.1)), phase: w, la: [2.75, .2], ra: [2.75, .2] } })); OV(x, 'rgba(4,2,10,.5)', 1050, FY + 66, 330, 20); fallen(x, 7.5, 740, FY + 60, 660, [1.35 + .03 * Math.sin(t * 3), .5]); flr(x, t); } }];
// the doors close; the finger comes up once more, and drops
const S7 = [LB0, { fn: (x, t) => { const c = ss(seg(t, 8.35, 9.25)); liftIn(x, 1); CL(x, 210, 540, 520, FY - 560, 0, y => carry(y, 462, FY - 78, 333, t, swT(t) * .8, { back: 1, s: .577, tx: 0, lk: 1, pose: { la: [2.75, .2], ra: [2.75, .2] } })); liftDoors(x, 1 - c); num(x, c > .98 ? arD(1 + 8 * seg(t, 9.25, 10.4)) : '٢٦٠ كجم'); OV(x, 'rgba(4,2,10,.5)', 1050, FY + 66, 330, 20); const f = sh2(t, 8.5, 8.9, 9.35, 9.62), h = 660, na = [lerp(1.35, 1.75, f), lerp(.5, -.1, f) + .25 * f * Math.sin(t * 11)]; fallen(x, 7.5, 740, FY + 60, h, na); const J = sideJ({ bend: -.02 }), s = J.at(J.S, -.03, -.008), a = na[0] + na[1], p = [s[0] + .17 * Math.sin(na[0]) + .2 * Math.sin(a), s[1] + .17 * Math.cos(na[0]) + .2 * Math.cos(a)]; if (f > .01) AT(x, 740, FY + 60, 1, FL_(7.5), y => { y.globalAlpha = clamp(f * 3); LN(y, '#a57d68', .024 * h, [[-p[0] * h, p[1] * h], [-(p[0] + .065 * Math.sin(a)) * h, (p[1] + .065 * Math.cos(a)) * h]]); }); cup(x, 500, FY + 112, -8.5, 1.1); flr(x, t); } }];
const SHOTS = [[0, 1.55, S1, camK([[-.4, 540, 990, 1.3], [.25, 545, 1010, 1.24], [1.2, 590, 1110, 1.03], [1.8, 600, 1110, 1.0]], .22)], [1.3, 2.95, S2, C2(1.2, 1.34, 3, 1.46, 1270, 1250, 790, 800)], [2.72, 4.25, S3, camK([[2.6, 600, 1240, 1.12], [4.3, 680, 1230, 1.22]])], [4.02, 5.05, S4, t => shakeC(C2(3.9, 1.5, 5.1, 1.66, 1290, 1260, 830, 840)(t), 3 * seg(t, 4.1, 5), t)], [4.85, 6.85, S5, t => shakeC(camK([[4.7, 840, 1180, 1.0], [5.6, 900, 1190, .98], [7, 860, 1180, 1.0]], .25)(t), 13 * sh2(t, 5.6, 5.63, 5.67, 6.1), t)], [6.6, 8.35, S6, camK([[6.5, 540, 1100, 1.06], [8.4, 660, 1110, .97]])], [8.05, DUR + 1, S7, camK([[7.9, 840, 1150, .93], [9.0, 890, 1180, .95], [10.4, 1010, 1260, 1.12]], .4)]];
EMFIX(SHOTS);
const kg = (g, Y, lab, v, hot, k) => { g.save(); g.globalAlpha *= k; RR(g, 'rgba(10,6,20,.84)', 44, Y, 250, 128, 20); g.strokeStyle = R1(.4); g.lineWidth = 3; g.beginPath(); g.roundRect(44, Y, 250, 128, 20); g.stroke(); TXA(g, lab, 169, Y + 34, 34, '#d9cfe8'); TXA(g, arD(v) + ' كجم', 169, Y + 88, 54, hot ? ICEC : '#f2ecfa'); g.restore(); };
const devW = (g, t) => { if (NOSUB) return; const k = 1 - ss(seg(t, 8.0, 8.4)); if (k <= 0) return; kg(g, 430, 'صاحب الحمل', lerp(120, 300, ss(seg(t, 0, 1.3))) - 40 * ss(seg(t, 3.02, 3.3)), 0, k); kg(g, 574, 'صاحب النصيحة', 40 * ss(seg(t, 3.7, 4.3)), 1, k); };
const VIG = (g, t) => { const gr = g.createRadialGradient(540, 1060, 600, 540, 1060, 1280); gr.addColorStop(0, 'rgba(6,3,14,0)'); gr.addColorStop(1, 'rgba(6,3,14,.55)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
const GRADES = [...GR, VIG, devW];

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
