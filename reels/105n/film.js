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
const DUR = 12.6, NOFADE = true;
const HOOK = '', HOOK_END = 0, BIG = ['', -9, -9];
const CAP_Y = 250, CREDIT = '', SRC = '';
const CUES = [[0, 1.8, "لازم تتعوّد إنك تمشي لوحدك", 0, [["لازم", 0.0, 0.46], ["تتعوّد", 0.46, 0.94], ["إنك", 0.94, 1.1], ["تمشي", 1.1, 1.4], ["لوحدك", 1.4, 1.88]]], [1.82, 3.92, "جه حد معاك يبقى كويس هنتونّس", 0, [["جه", 1.88, 2.06], ["حد", 2.06, 2.36], ["معاك", 2.36, 2.68], ["يبقى", 2.68, 2.98], ["كويس", 2.98, 3.24], ["هنتونّس", 3.24, 4.0]]], [3.94, 8.3, "مجاش يبقى تروح لوحدك", 0, [["مجاش", 4.0, 5.28], ["يبقى", 6.78, 7.66], ["تروح", 7.66, 7.88], ["لوحدك", 7.88, 8.38]]], [8.32, 9.44, "تتعوّد تمشي لوحدك", 0, [["تتعوّد", 8.38, 8.84], ["تمشي", 8.84, 9.08], ["لوحدك", 9.08, 9.52]]], [9.46, 12.03, "وتقضي الأمور وحدك", 0, [["وتقضي", 9.52, 10.76], ["الأمور", 10.76, 11.14], ["وحدك", 11.14, 11.58]]]];
const ENG = [[0, 1.8, "You have to get used to walking alone."], [1.82, 3.92, "If someone joins you, good: company."], [3.94, 8.3, "If no one comes, you go alone."], [8.32, 9.44, "Get used to walking alone"], [9.46, 12.03, "and handling things on your own."]];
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
// ---- W lib: a modern man (hoodie / jacket, trousers or thobe), faceless, on the shared lighting rig
const TP = (F, c, P, Wd) => { F.fillStyle = c; P.forEach((p, i) => { F.beginPath(); F.arc(p[0], p[1], Wd[i] / 2, 0, 6.3); F.fill(); const q = P[i + 1]; if (!q) return; const a = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2, c0 = Math.cos(a), s0 = Math.sin(a), r0 = Wd[i] / 2, r1 = Wd[i + 1] / 2; F.beginPath(); F.moveTo(p[0] + c0 * r0, p[1] + s0 * r0); F.lineTo(q[0] + c0 * r1, q[1] + s0 * r1); F.lineTo(q[0] - c0 * r1, q[1] - s0 * r1); F.lineTo(p[0] - c0 * r0, p[1] - s0 * r0); F.closePath(); F.fill(); }); };
const FT = (ph, st) => { let u = ph / (2 * Math.PI); u -= Math.floor(u); if (u < .5) return [st * (1 - 4 * u), 0, 0]; const v = (u - .5) * 2; return [lerp(-st, st, ss(v)), Math.sin(Math.PI * v) * .55 * st, .5 * Math.sin(2 * Math.PI * v) * st / .13]; };
function mSide(F, p, S) { const M = p.mod, st = p.stride || 0, ph = p.phase || 0, b = p.bend || 0, hy = -.505 + (p.drop || 0) + .012 * Math.cos(2 * ph) * st / .13, u = [Math.sin(b), -Math.cos(b)], r = [Math.cos(b), Math.sin(b)], at = (a, c) => [u[0] * a + r[0] * c, hy + u[1] * a + r[1] * c], Sh = at(.285, -.005), N = at(.325, .004);
  const feet = p.feet || (st > .01 ? [FT(ph, st), FT(ph + Math.PI, st)] : [[.03, 0, 0], [-.035, 0, 0]]);
  const leg = (f, c, sc) => { const H = [0, hy + .01], A = [f[0], -.045 - f[1]], dx = A[0] - H[0], dy = A[1] - H[1], d = Math.hypot(dx, dy), L = .2425, k = Math.sqrt(Math.max(0, L * L - Math.min(d * d / 4, L * L))), K = [(H[0] + A[0]) / 2 + k * dy / d, (H[1] + A[1]) / 2 - k * dx / d]; F.save(); F.translate(A[0], A[1]); F.rotate(f[2]); SM(F, sc, [[-.042, -.02], [.0, -.03], [.045, .005], [.09, .02], [.092, .045], [-.045, .045]], { 4: 1, 5: 1 }); RR(F, 'rgba(210,225,240,.45)', -.045, .037, .137, .009, .003); F.restore(); TP(F, c, [H, K, A], [.13, .1, .078]); };
  const arm = (a, c, hc) => { const E1 = [Sh[0] + .155 * Math.sin(a[0]), Sh[1] + .012 + .155 * Math.cos(a[0])], d = [Math.sin(a[0] + a[1]), Math.cos(a[0] + a[1])], Wr = [E1[0] + .14 * d[0], E1[1] + .14 * d[1]]; F.save(); F.translate(Wr[0] + d[0] * .032, Wr[1] + d[1] * .032); F.rotate(Math.atan2(d[1], d[0])); OV(F, hc, 0, 0, .037, .024); OV(F, hc, .01, -.022, .024, .01, .3); F.restore(); TP(F, c, [[Sh[0], Sh[1] + .012], E1, Wr], [.104, .088, .07]); LN(F, 'rgba(0,0,0,.28)', .007, [[Wr[0] - d[0] * .014 - d[1] * .034, Wr[1] - d[1] * .014 + d[0] * .034], [Wr[0] - d[0] * .014 + d[1] * .034, Wr[1] - d[1] * .014 - d[0] * .034]]); return Wr; };
  arm(p.fa || [.1, .15], M.topD, '#a87a55'); if (M.thobe) { feet.slice().reverse().forEach(f => { F.save(); F.translate(f[0], -.045 - f[1]); F.rotate(f[2]); SM(F, M.shoe, [[-.042, -.02], [.0, -.03], [.045, .005], [.09, .02], [.092, .045], [-.045, .045]], { 4: 1, 5: 1 }); F.restore(); });
    const x0 = Math.min(feet[0][0], feet[1][0]), x1 = Math.max(feet[0][0], feet[1][0]); const sp = [at(.1, -.095), at(-.05, -.11), [x0 * .8 - .09, -.25], [x0 * .85 - .1, -.04], [x1 * .85 + .11, -.045], [x1 * .8 + .1, -.27], at(-.05, .1), at(.1, .09)]; smooth(F, sp, { 3: 1, 4: 1 }); F.fillStyle = M.robe; F.fill(); F.save(); F.clip(); F.strokeStyle = 'rgba(50,50,80,.28)'; F.lineWidth = .008; [-.05, .02, .075].forEach((o, i) => { F.beginPath(); F.moveTo(o * .8, hy + .05); F.quadraticCurveTo(o * 1.4, -.25, lerp(x0 - .07, x1 + .08, .2 + i * .3), -.03); F.stroke(); }); F.restore(); }
  else { leg(feet[1], M.legD, M.shoe); leg(feet[0], M.leg, M.shoe); }
  if (M.pack) { SM(F, M.pack, [at(.31, -.08), at(.3, -.17), at(.2, -.215), at(.06, -.2), at(.02, -.1), at(.1, -.06)]); CV(F, 'rgba(0,0,0,.3)', .008, at(.2, -.21), at(.17, -.15), at(.19, -.09)); }
  const T = [at(.335, -.03), at(.3, -.09), at(.15, -.1), at(-.075, -.108), at(-.085, .1), at(.13, .105), at(.28, .075), at(.335, .042)]; smooth(F, T, { 3: 1, 4: 1 }); F.fillStyle = M.top; F.fill(); F.save(); F.clip(); if (M.thobe) { PG(F, M.robe, [at(.335, .03), at(.1, .07), at(-.09, .066), at(-.09, .15), at(.335, .15)]); LN(F, 'rgba(0,0,0,.35)', .008, [at(.33, .03), at(.1, .07), at(-.09, .066)]); } else { LN(F, 'rgba(0,0,0,.3)', .008, [at(-.05, -.12), at(-.055, .12)]); CV(F, 'rgba(0,0,0,.25)', .008, at(.06, .03), at(.0, .05), at(-.02, .1)); } CV(F, 'rgba(0,0,0,.18)', .01, at(.2, -.02), at(.1, .05), at(.05, .0)); F.restore();
  F.save(); F.translate(N[0], N[1]); F.rotate(b + (p.nod || 0)); const skin = M.hood ? '#6f5142' : '#b98a62';
  RR(F, skin, -.03, -.045, .056, .07, .01); OV(F, skin, .006, -.083, .054, .066); SM(F, '#21181a', [[-.0, -.072], [.03, -.05], [.06, -.06], [.064, -.03], [.045, -.006], [.012, -.01]]);
  if (M.hood) { SM(F, 'rgba(6,10,18,.85)', [[.056, -.13], [.03, -.1], [.02, -.06], [.04, .0], [-.03, .0], [-.05, -.12]]); SM(F, M.top, [[.062, -.132], [.03, -.172], [-.045, -.168], [-.094, -.105], [-.09, -.03], [-.09, .03], [-.02, .045], [.05, .03], [.044, -.002], [.02, -.05], [.03, -.1]]); CV(F, 'rgba(0,0,0,.3)', .007, [.05, -.13], [-.0, -.06], [.044, .0]); CV(F, 'rgba(0,0,0,.2)', .007, [-.05, -.14], [-.07, -.06], [-.03, .02]); }
  else { SM(F, '#1c1620', [[.056, -.112], [.045, -.15], [-.0, -.168], [-.05, -.15], [-.074, -.1], [-.066, -.05], [-.045, -.03], [-.03, -.055], [-.018, -.09], [.02, -.118]]); OV(F, '#a3754f', -.014, -.078, .012, .018); if (!M.thobe) SM(F, M.topD, [[-.07, -.02], [-.02, -.012], [.03, .0], [.03, .03], [-.05, .045], [-.105, .03]]); else SM(F, M.topD, [[-.045, -.022], [.04, -.004], [.045, .026], [-.05, .03]]);
    if (M.cloth) { const w = p.cw || 0, kn = p.loose || 0; SM(F, M.cloth[1], [[.064, -.112], [.0, -.118], [-.074, -.112], [-.08, -.085], [-.072, -.058], [.0, -.062], [.064, -.072]], { 0: 1, 6: 1 }); SM(F, M.cloth[0], [[.064, -.11], [.0, -.116], [-.07, -.11], [-.074, -.088], [.0, -.088], [.065, -.092]], { 0: 1, 5: 1 }); for (let i = 0; i < 2; i++) { const A = [], B = [], L = .2 - .05 * i; for (let j = 0; j <= 10; j++) { const q = j / 10, X = -.075 - L * q * (1 - .3 * kn), Y = -.085 + (.05 + .09 * i) * q + .035 * q * Math.sin(q * 5 - w * 7 + i * 2); A.push([X, Y - .012 - .006 * q]); B.unshift([X, Y + .012 + .006 * q]); } PG(F, M.cloth[i], [...A, ...B]); } OV(F, M.cloth[1], -.08, -.085, .02, .022); OV(F, M.cloth[0], -.082, -.089, .013, .013); } }
  F.restore(); const Wr = arm(p.na || [.08, .12], M.top, '#b98a62'); if (p.hold) p.hold(F, Wr); }
function mBack(F, p, S) { const M = p.mod, ph = p.phase || 0, st = p.stride || 0, w = Math.sin(ph) * (st / .13), sh = .012 * w; [[-1, Math.max(0, w)], [1, Math.max(0, -w)]].forEach(([d, l]) => { const X = d * .056, y = -.035 - l * .05, kx = X + d * .006; TP(F, d < 0 ? M.leg : M.legD, [[d * .05 + sh, -.5], [kx, -.27 - l * .02], [X, y - .01]], [.125, .098, .08]); RR(F, M.shoe, X - .036, y - .01, .072, .045 + l * .035, .016); RR(F, 'rgba(210,225,240,.4)', X - .034, y + .027 + l * .035, .068, .007, .002); });
  F.save(); F.translate(sh, 0); const AR = (d, a) => { const s = [d * .122, -.772], E1 = [s[0] + d * .155 * Math.sin(a[0]), s[1] + .155 * Math.cos(a[0]) * (a[2] || 1)], q = a[0] + a[1], Wr = [E1[0] + d * .14 * Math.sin(q), E1[1] + .14 * Math.cos(q) * (a[2] || 1)]; OV(F, '#a87a55', Wr[0] + d * .03 * Math.sin(q), Wr[1] + .034 * Math.cos(q), .024, .035, -d * q); TP(F, d < 0 ? M.top : M.topD, [s, E1, Wr], [.1, .086, .07]); LN(F, 'rgba(0,0,0,.28)', .007, [[Wr[0] - .034, Wr[1] - .012], [Wr[0] + .034, Wr[1] - .012]]); return Wr; };
  const W1 = AR(-1, p.la || [.12 , .03, 1 - .08 * w]), W2 = AR(1, p.ra || [.12, .03, 1 + .08 * w]); if (p.bags) p.bags(F, W1, W2);
  smooth(F, [[0, -.848], [.07, -.84], [.138, -.795], [.142, -.66], [.118, -.45], [-.118, -.45], [-.142, -.66], [-.138, -.795], [-.07, -.84]], { 4: 1, 5: 1 }); F.fillStyle = M.top; F.fill(); LN(F, 'rgba(0,0,0,.3)', .008, [[-.118, -.475], [.118, -.475]]); CV(F, 'rgba(0,0,0,.16)', .01, [-.08, -.6], [-.02, -.55], [.07, -.5]); CV(F, 'rgba(0,0,0,.16)', .01, [.1, -.68], [.05, -.6], [-.06, -.57]);
  if (M.pack) { RR(F, 'rgba(0,0,0,.28)', -.088, -.79, .186, .27, .05); RR(F, M.pack, -.09, -.8, .18, .26, .05); RR(F, 'rgba(0,0,0,.25)', -.065, -.65, .13, .085, .02); LN(F, 'rgba(220,230,240,.35)', .005, [[-.06, -.72], [.06, -.72]]); LN(F, M.pack, .022, [[-.07, -.79], [-.085, -.835]]); LN(F, M.pack, .022, [[.07, -.79], [.085, -.835]]); }
  if (M.hood) { const t = p.up || 0; SM(F, M.topD, [[-.1, -.82], [0, -.785], [.1, -.82], [.075, -.87], [-.075, -.87]]); SM(F, M.top, [[0, -1.0], [.05, -.985], [.078, -.925], [.08, -.86], [.05, -.815], [0, -.8], [-.05, -.815], [-.08, -.86], [-.078, -.925], [-.05, -.985]]); CV(F, 'rgba(0,0,0,.24)', .006, [0, -.99], [.008, -.9], [0, -.82]); CV(F, 'rgba(0,0,0,.18)', .008, [-.055, -.85], [0, -.825], [.055, -.85]); }
  else { RR(F, '#a87a55', -.034, -.88, .068, .06, .02); OV(F, '#b98a62', 0, -.92, .056, .066); [-1, 1].forEach(d => OV(F, '#a3754f', d * .058, -.915, .011, .019)); SM(F, '#1c1620', [[0, -.995], [.045, -.985], [.063, -.94], [.056, -.895], [.03, -.872], [-.03, -.872], [-.056, -.895], [-.063, -.94], [-.045, -.985]]); SM(F, M.topD, [[-.095, -.835], [-.05, -.858], [.05, -.858], [.095, -.835], [.07, -.79], [0, -.755], [-.07, -.79]]); }
  F.restore(); }
{ const a = sidePaint, b = backPaint; sidePaint = (F, p, S) => p.mod ? mSide(F, p, S) : a(F, p, S); backPaint = (F, p, S) => p.mod ? mBack(F, p, S) : b(F, p, S); }
const mm = (x, X, Y, h, face, mod, pose, lit, o = {}) => hero(x, { x: X, y: Y, h, face, view: o.back ? 'back' : 'side', pose: { ...pose, mod }, lit, shadow: null, a: o.a ?? 1 });
const mirrorM = (x, X, Y, h, face, mod, pose, lit, o = {}) => { x.save(); x.translate(X, Y); x.scale(1, -(o.sq || .5)); mm(x, 0, 0, h, face, mod, pose, lit, { ...o, a: o.a || .16 }); x.restore(); };
const gait = (X, h, st = .13, sw = .4) => { const ph = X / (2 * st * h) * Math.PI; return { stride: st, phase: ph, bend: .05, na: [-sw * Math.cos(ph), .3], fa: [sw * Math.cos(ph), .3] }; };
const ripples = (x, t, n, X0, Y0, w, h, c, a = .5) => { for (let i = 0; i < n; i++) { const r = 1.3 + hsh(i), u = (t * r + hsh(i * 3)) % 1, k = Math.floor(t * r + hsh(i * 3)), q = hsh(i * 9 + k * 1.7); ringW(x, X0 + w * hsh(i * 7 + k * 3.3), Y0 + h * q, (5 + 30 * u) * (.6 + .7 * q), a * (1 - u), .26, c, 2.6); } };
const smear = (x, X, Y, w, h, c, a) => { x.fillStyle = vgrad(x, Y, Y + h, [[0, `rgba(${c},${a})`], [1, `rgba(${c},0)`]]); for (let i = 0; i < 14; i++) { const u = i / 14; x.globalAlpha = 1 - u; RR(x, `rgba(${c},${a})`, X - w / 2 * (1 - .3 * u) + 9 * Math.sin(i * 2.3), Y + u * h, w * (1 - .3 * u), h / 20, 5); } x.globalAlpha = 1; };
// fist with thumb toward the viewer, palm side hidden: reuse grip(), night sleeves
const PJ = (F, HY, eye) => (X, Y, z) => [540 + F * X / z, HY - F * (Y - eye) / z];
// ===== learn to walk alone: last metro, empty platform, overpass in the rain. petrol blue + rose-beige =====
const ROS = '#e3b9a6', LUI = { top: '#2f6371', topD: '#22505d', leg: '#1c2b38', legD: '#14212c', shoe: '#0a141b', pack: '#12303b' }, LUH = { ...LUI, hood: 1 }, SAD = { top: '#c9998a', topD: '#a57a70', leg: '#26323f', legD: '#1b2632', shoe: '#0e171e' };
const PL = (side = 1, k = .36, c = '150,205,215', amb = .34) => ({ amb: [5, 26, 38, amb], key: { side, col: c, a: k }, rims: [{ side, col: '196,234,240', a: .85, w: .011 }, { side: -side, col: '227,185,166', a: .45, w: .01 }] });
const SKP = skyP([[0, '#020b10'], [.5, '#08222c'], [1, '#1d4a58']], { h: 1400, cl: [10, '110,160,172', .1, 60, 760], seed: 21 });
const flP = (x, X, Y, w, h, sd, lit = .2, c = ['#16404d', '#0a2430']) => { const r = rng(sd); x.fillStyle = vgrad(x, Y - h, Y, [[0, c[0]], [1, c[1]]]); x.fillRect(X, Y - h, w, h); RR(x, '#2b6170', X - 4, Y - h - 8, w + 8, 12, 2); const nx = Math.max(1, Math.floor(w / 62)), ny = Math.max(1, Math.floor((h - 40) / 84)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = X + (i + .5) * w / nx - 15, b = Y - h + 34 + j * 84, on = r() < lit; RR(x, on ? (r() < .65 ? '#e6b894' : '#a9d3da') : '#061820', a, b, 30, 46, 2); if (on) RR(x, 'rgba(230,184,148,.13)', a - 9, b - 9, 48, 64, 10); } };
const hazP = (x, X, Y, w, h, a, c = '110,165,178') => { x.fillStyle = vgrad(x, Y, Y + h, [[0, `rgba(${c},0)`], [.5, `rgba(${c},${a})`], [1, `rgba(${c},0)`]]); x.fillRect(X, Y, w, h); };
// ---------- 1. the last metro pulls out with everyone in it
const TUN = plate(2400, 2300, -660, -100, .8, x => { x.fillStyle = vgrad(x, -100, 1500, [[0, '#04141b'], [.4, '#0d323e'], [1, '#0a2631']]); x.fillRect(-660, -100, 2400, 2300); for (let i = 0; i < 17; i++) for (let j = 0; j < 10; j++) RR(x, (i + j) % 3 ? '#124150' : '#0f3845', -650 + i * 144, 420 + j * 92, 136, 84, 4); RR(x, '#d9ae9c', -660, 640, 2400, 20); RR(x, '#d9ae9c', -660, 800, 2400, 20); RR(x, '#0a2a36', -660, 660, 2400, 140); [-680, 400, 1480].forEach(X => { RR(x, '#e9d6cb', X - 210, 674, 420, 112, 10); TXA(x, 'المحطة الأخيرة', X, 728, 58, '#0d3440'); }); hazP(x, -660, 300, 2400, 500, .14); x.fillStyle = '#020a0e'; x.fillRect(-660, 1340, 2400, 300); [-1].forEach(() => { RR(x, '#3a6b78', -660, 1400, 2400, 9); RR(x, '#3a6b78', -660, 1460, 2400, 11); }); });
const PFLO = (x, Y, X0 = -900, w = 3000) => { x.fillStyle = vgrad(x, Y, Y + 760, [[0, '#2a5f6d'], [.14, '#184452'], [.6, '#0c2733'], [1, '#051319']]); x.fillRect(X0, Y, w, 900); RR(x, '#d9ae9c', X0, Y + 34, w, 30); for (let i = 0; i < w / 34; i++) OV(x, '#a87f71', X0 + 14 + i * 34, Y + 49, 7, 4); RR(x, 'rgba(210,240,245,.6)', X0, Y, w, 5); for (let i = 0; i < 6; i++) LN(x, 'rgba(3,18,25,.4)', 4, [[X0, Y + 110 + i * i * 24], [X0 + w, Y + 110 + i * i * 24]]); for (let i = -12; i < 30; i++) LN(x, 'rgba(3,18,25,.35)', 4, [[540 + (i - 8) * 130, Y + 66], [540 + (i - 8) * 330, Y + 800]]); };
const FLO1 = plate(2600, 1100, -760, 1400, 1, x => PFLO(x, 1420, -760, 2600));
// one carriage 1500 px long, its left end at 0, floor line y = 0 (top -760)
const CARR = (() => { const c = mk(1510, 900), x = c.getContext('2d'); x.translate(5, 800); x.fillStyle = vgrad(x, -760, 40, [[0, '#4d8594'], [.1, '#2d6271'], [.2, '#3f7685'], [.62, '#2a5b69'], [1, '#0e2f3a']]); x.beginPath(); x.roundRect(0, -760, 1496, 800, 26); x.fill(); RR(x, '#d9ae9c', 0, -232, 1496, 26); RR(x, 'rgba(226,246,250,.6)', 10, -758, 1476, 5); for (let d = 0; d < 3; d++) { const X = 190 + d * 480; RR(x, '#0b2833', X - 8, -640, 176, 680, 12); RR(x, '#386e7d', X, -632, 77, 672, 8); RR(x, '#386e7d', X + 83, -632, 77, 672, 8); [X + 10, X + 93].forEach(a => { RR(x, '#f0d3bd', a, -600, 57, 320, 8); RR(x, '#c9dfe2', a, -600, 57, 90, 8); }); }
  for (let d = 0; d < 4; d++) { const X = d ? 368 + (d - 1) * 480 : 30, w = d && d < 3 ? 286 : d ? 120 : 136; x.save(); x.beginPath(); x.roundRect(X, -600, w, 330, 22); x.clip(); x.fillStyle = vgrad(x, -600, -270, [[0, '#f6e0cf'], [1, '#d9a78f']]); x.fillRect(X, -600, w, 330); for (let i = 0; i < w / 70; i++) { const px = X + 36 + i * 74, hh = 200 + 50 * hsh(d * 5 + i), c = ['#1d4552', '#35535c', '#5b4a4c', '#274b45'][(d + i) % 4]; OV(x, c, px, -270 - hh, 27, 33); SM(x, c, [[px - 50, -262], [px - 44, -270 - hh + 62], [px, -270 - hh + 34], [px + 44, -270 - hh + 62], [px + 50, -262]]); if (i % 2) LN(x, c, 15, [[px + 30, -270 - hh + 70], [px + 44, -560]]); } LN(x, '#35606b', 7, [[X, -566], [X + w, -566]]); PG(x, 'rgba(255,255,255,.16)', [[X + w * .6, -600], [X + w * .8, -600], [X + w * .5, -270], [X + w * .3, -270]]); x.restore(); x.strokeStyle = '#0f3340'; x.lineWidth = 7; x.beginPath(); x.roundRect(X, -600, w, 330, 22); x.stroke(); }
  return c; })();
const TR = t => 2250 - 620 * t - 560 * t * t; // x of the train's tail
const METRO = [TUN, { fn: (x, t) => { const T = TR(t), v = 620 + 1120 * t, g = 1430; for (let i = 1; i < 5; i++) { const X = T - i * 1500; if (X > 1900 || X + 1500 < -700) continue; const n = 4; for (let k = 0; k < n; k++) { x.globalAlpha = k ? .3 : 1; x.drawImage(CARR, X - 5 + k * v * .006, g - 800); } x.globalAlpha = 1; } if (T > -700 && T < 1900) { RR(x, '#0c2d38', T - 14, g - 740, 26, 740, 12); OV(x, '#b5564e', T - 4, g - 190, 10, 20); OV(x, '#b5564e', T - 4, g - 560, 10, 16); } } }, FLO1,
  { fn: (x, t) => { const T = TR(t), v = 620 + 1120 * t; add(x, () => { for (let i = 0; i < 30; i++) { const X = T - 120 - i * 240; if (X < -900 || X > 1900) continue; smear(x, X, 1490, 150, 420, '236,190,160', .2 * clamp(i < 1 ? .5 : 1)); } }); wind(x, t, 26, 60, -700, 700, 2400, 900, -v * 1.2, '214,236,240', .26);
    const X = 690 + 30 * t, h = 1160, Y = 1905, q = gait(t * 130, h, .07); const P = { stride: .07, phase: t * 4.2, la: [.13 + .03 * Math.sin(t * 7), .05], ra: [.12, .04] }; OV(x, 'rgba(0,8,12,.55)', X, Y - 4, 190, 22); mm(x, X, Y, h, 1, LUI, P, PL(-1, .5, '240,200,176'), { back: 1 }); } },
  { p: 1.35, fn: (x, t) => wind(x, t, 9, 90, -700, 500, 2400, 1300, -2600, '226,240,242', .22) }];
const cMT = t => shakeC(cam(lerp(600, 560, seg(t, 0, 2)), lerp(1210, 1170, seg(t, 0, 2)), lerp(1.2, 1.06, ss(seg(t, -.4, 2)))), 5 * (1 - E(t, 1.2, 1.9)), t);
// ---------- 2. with company: the moving walkway
const HALL = plate(3400, 2000, -900, 100, .7, x => { x.fillStyle = vgrad(x, 100, 1600, [[0, '#06202a'], [.5, '#12404d'], [1, '#0c2d38']]); x.fillRect(-900, 100, 3400, 2000); for (let i = 0; i < 8; i++) { const X = -860 + i * 420; RR(x, '#071f28', X - 10, 560, 380, 760, 14); x.save(); x.beginPath(); x.roundRect(X, 570, 360, 740, 10); x.clip(); x.fillStyle = vgrad(x, 570, 1310, [[0, '#041219'], [1, '#1d4c5a']]); x.fillRect(X, 570, 360, 740); flP(x, X - 20, 1310, 130, 330 + 200 * hsh(i * 3), i + 3, .3); flP(x, X + 120, 1310, 120, 240 + 200 * hsh(i * 7), i + 30, .3); flP(x, X + 250, 1310, 140, 300 + 240 * hsh(i * 5), i + 60, .3); PG(x, 'rgba(210,238,244,.08)', [[X + 210, 570], [X + 320, 570], [X + 140, 1310], [X + 30, 1310]]); x.restore(); LN(x, '#2f6a7a', 6, [[X + 180, 570], [X + 180, 1310]]); RR(x, 'rgba(206,238,244,.4)', X, 566, 360, 4); } RR(x, '#0a2832', -900, 430, 3400, 90); for (let i = 0; i < 14; i++) RR(x, '#e3c3b2', -880 + i * 250, 1334, 160, 9, 4); hazP(x, -900, 1230, 3400, 210, .2, '236,200,180'); });
const WKW = plate(3600, 1000, -900, 1380, 1, x => { x.fillStyle = vgrad(x, 1560, 2300, [[0, '#1d4a58'], [1, '#05141a']]); x.fillRect(-900, 1560, 3600, 820); RR(x, '#0b2a35', -900, 1596, 3600, 120); RR(x, '#3d7584', -900, 1590, 3600, 12); RR(x, 'rgba(214,240,246,.5)', -900, 1590, 3600, 3); RR(x, '#0e3340', -900, 1720, 3600, 40); });
const TWO = [SKP, HALL, WKW, { fn: (x, t) => { const d = (t - 1.7) * 210, mv = (t - 1.7) * 330; for (let i = 0; i < 60; i++) { const X = -900 + ((i * 60 + mv) % 3600); LN(x, 'rgba(120,178,192,.35)', 4, [[X, 1606], [X - 20, 1712]]); } const a = 330 + mv, b = 640 + mv, h1 = 870, h2 = 900, g = 1690; const Q1 = gait(d + 60, h1, .11, .3), Q2 = gait(d, h2, .115, .3), w = Math.sin(t * 5); mirrorM(x, a, g, h1, 1, SAD, Q1, PL(-1)); OV(x, 'rgba(0,8,12,.5)', a, g, 130, 12); OV(x, 'rgba(0,8,12,.5)', b, g, 130, 12);
    mm(x, a, g, h1, 1, SAD, { ...Q1, nod: -.02, na: [.75 + .12 * w, 1.0 + .25 * w], hold: 0 }, PL(1, .4, '240,206,186')); mm(x, b, g, h2, 1, LUI, { ...Q2, nod: -.12 + .04 * Math.sin(t * 4), na: [.35, 1.45] , hold: (F, W1) => { PG(F, '#efe0d6', [[W1[0] + .015, W1[1] - .075], [W1[0] + .07, W1[1] - .075], [W1[0] + .062, W1[1] + .0], [W1[0] + .024, W1[1] + .0]]); RR(F, '#8a5f52', W1[0] + .012, W1[1] - .084, .062, .012, .004); RR(F, '#b98a7a', W1[0] + .021, W1[1] - .05, .045, .024, .003); } }, PL(1, .4, '240,206,186'));
    // glass side with the rubber handrail running past
    for (let i = 0; i < 16; i++) { const X = -900 + i * 240; PG(x, 'rgba(170,215,226,.07)', [[X, 1400], [X + 232, 1400], [X + 232, 1740], [X, 1740]]); LN(x, 'rgba(206,238,244,.35)', 4, [[X, 1400], [X, 1740]]); PG(x, 'rgba(230,248,250,.07)', [[X + 120, 1400], [X + 170, 1400], [X + 90, 1740], [X + 40, 1740]]); } RR(x, '#04141b', -900, 1372, 3600, 36, 16); RR(x, 'rgba(206,238,244,.5)', -900, 1374, 3600, 4); for (let i = 0; i < 20; i++) RR(x, ROS, -900 + ((i * 180 + mv) % 3600), 1386, 44, 8, 4); } }];
const cTW = t => cam(530 + (t - 1.7) * 330, 1170, lerp(1.06, 1.18, ss(seg(t, 1.5, 4.1))));
// ---------- 3. two wet tracks, then one
const TILE = plate(1900, 3600, -410, -1500, 1, x => { x.fillStyle = vgrad(x, -1500, 2100, [[0, '#0d2f3b'], [1, '#123c49']]); x.fillRect(-410, -1500, 1900, 3600); for (let i = 0; i < 9; i++) for (let j = 0; j < 17; j++) { RR(x, `rgba(${34 + 16 * hsh(i * 3 + j * 7) | 0},${88 + 30 * hsh(i * 3 + j * 7) | 0},${104 + 32 * hsh(i * 3 + j * 7) | 0},.5)`, -404 + i * 212, -1494 + j * 212, 204, 204, 5); LN(x, 'rgba(190,230,238,.13)', 3, [[-402 + i * 212, -1492 + j * 212], [-202 + i * 212, -1492 + j * 212]]); } RR(x, '#c79c8c', 1060, -1500, 90, 3600); for (let j = 0; j < 90; j++) [0, 1].forEach(q => OV(x, '#96705f', 1084 + q * 42, -1490 + j * 40, 12)); const r = rng(3); for (let i = 0; i < 26; i++) OV(x, 'rgba(160,215,226,.07)', -400 + 1500 * r(), -1400 + 3400 * r(), 80 + 120 * r(), 50 + 90 * r()); });
const topH = (x, X, Y, s, a, ph, c) => AT(x, X, Y, s, a, y => { OV(y, 'rgba(0,8,12,.5)', -30, 44, 84, 66); [-1, 1].forEach(d => { const k = d * Math.sin(ph); OV(y, c[3], d * 24, -44 * k, 17, 34); TP(y, c[0], [[d * 58, 6], [d * 70, -16 * -k], [d * 58, 34 * k - 6]], [40, 36, 30]); OV(y, '#a87a55', d * 57, 46 * k - 12, 12, 13); }); OV(y, c[0], 0, 4, 76, 42); CV(y, 'rgba(210,238,244,.6)', 5, [-70, -4], [-40, -36], [0, -37]); RR(y, c[2], -36, 18, 72, 56, 16); OV(y, c[1], 0, 2, 46, 44); OV(y, c[4], 0, -4, 36, 40); CV(y, 'rgba(210,238,244,.5)', 4, [-34, -14], [-26, -42], [4, -43]); });
const STEP = 118, UA = t => (t - 3.6) * 430; // distance walked
const trackA = route([[400, 1500], [392, 900], [404, 300], [396, -400], [402, -1200]], 16), trackB = route([[700, 1500], [702, 1180], [750, 930], [890, 760], [1130, 670], [1400, 630], [1800, 610]], 16);
const PRN = [TILE, { fn: (x, t) => { const go = (Tr, u, c, off) => { const n = Math.floor(Tr.length * 16 / STEP); for (let i = 0; i < n; i++) { const d = i * STEP + off, al = ss(clamp((u - d - 30) / 46)); if (al <= 0 || d / 16 >= Tr.length) continue; const p = at(Tr, d / 16), dry = 1 - .35 * clamp((u - d - 300) / 1500); AT(x, p[0], p[1], 1, 0, y => { y.fillStyle = `rgba(190,232,240,${.1 * al * dry})`; y.beginPath(); y.arc(0, 0, 44, 0, 6.3); y.fill(); }); print(x, p[0], p[1], p[2], 1.1, i % 2 ? 1 : -1, .85 * al * dry, 1, c); } };
    const ua = 620 + UA(t), ub = 560 + UA(t); go(trackA, ua, '4,20,28', 0); go(trackB, ub, '4,20,28', 40); const A = at(trackA, ua / 16), B = at(trackB, ub / 16); const ph = ua / STEP * Math.PI; topH(x, A[0], A[1], 1.45, A[2] + Math.PI / 2, ph, ['#2f6371', '#22505d', '#12303b', '#0a141b', '#1c1620']); if (B[0] < 1550) topH(x, B[0], B[1], 1.45, B[2] + Math.PI / 2, ph + 1, ['#c9998a', '#a57a70', '#a57a70', '#0e171e', '#1c1620']); } }, { p: 1.1, fn: (x, t) => { for (let i = 0; i < 3; i++) { const Y = -1300 + i * 1150; x.fillStyle = vgrad(x, Y - 130, Y + 130, [[0, 'rgba(214,240,246,0)'], [.5, 'rgba(214,240,246,.09)'], [1, 'rgba(214,240,246,0)']]); x.fillRect(-500, Y - 130, 2100, 260); } } }];
const cPR = t => cam(lerp(560, 520, E(t, 3.8, 5.6)), 1000 - UA(t) * .96, lerp(1.06, .98, E(t, 3.6, 5.6)));
// ---------- 4. the chat list goes quiet
const LAP = [plate(1900, 2500, -410, -300, .8, x => { x.fillStyle = vgrad(x, -300, 2200, [[0, '#06202a'], [.5, '#0f3845'], [1, '#08222c']]); x.fillRect(-410, -300, 1900, 2500); const Q = PJ(700, 380, 1.5); for (let i = 0; i < 16; i++) { const z = .5 + i * .32; LN(x, 'rgba(3,18,25,.5)', 5, [Q(-6, 0, z), Q(6, 0, z)]); } for (let i = -12; i < 13; i++) LN(x, 'rgba(3,18,25,.5)', 5, [Q(i * .36, 0, .5), Q(i * .36, 0, 9)]); RR(x, '#c79c8c', -410, 560, 1900, 34); for (let i = 0; i < 50; i++) OV(x, '#96705f', -400 + i * 38, 577, 8, 5); x.fillStyle = '#020b10'; x.fillRect(-410, 300, 1900, 250); RR(x, '#3a6b78', -410, 430, 1900, 8); RR(x, '#3a6b78', -410, 500, 1900, 9); for (let i = 0; i < 14; i++) OV(x, 'rgba(236,200,180,.07)', -300 + 1700 * hsh(i * 3), 700 + 1000 * hsh(i * 5), 120, 26); }),
  { fn: x => { [-1, 1].forEach(d => { const X = 540 + d * 250; SM(x, '#16242f', [[X - 170, 2300], [X - 150, 1900], [X - 96, 1700], [X + 96, 1700], [X + 150, 1900], [X + 170, 2300]]); SM(x, '#0a141b', [[X - 92, 1730], [X - 96, 1560], [X - 50, 1430], [X + 50, 1430], [X + 96, 1560], [X + 92, 1730]]); CV(x, 'rgba(206,238,244,.5)', 5, [X - 92, 1600], [X - 80, 1440], [X, 1434]); RR(x, 'rgba(214,240,246,.55)', X - 60, 1430, 120, 12, 6); for (let i = 0; i < 4; i++) LN(x, '#7fa6b0', 7, [[X - 34, 1520 + i * 38], [X + 34, 1532 + i * 38]]); }); } },
  { fn: (x, t) => { const X = 540 + 6 * Math.sin(t * 1.5), Y = 1130 + 8 * Math.sin(t * 1.9), R = -.03 + .012 * Math.sin(t * 1.7), s = 2.05; x.save(); x.translate(X, Y); x.rotate(R);
    TP(x, '#22505d', [[150, 520], [330, 1200]], [290, 380]); TP(x, '#2f6371', [[130, 540], [290, 1200]], [250, 320]); RR(x, 'rgba(3,18,25,.4)', -10, 470, 290, 40, 18); SM(x, '#8e6750', [[-60, 200], [120, 120], [270, 200], [260, 420], [180, 560], [30, 560], [-60, 420]]); x.restore();
    phoneN(x, X, Y, s, R, 1, y => { RR(y, vgrad(y, -194, 194, [[0, '#12333e'], [1, '#0b232c']]), -90, -194, 180, 388); TXA(y, '١٢:٤٧', 62, -180, 13, '#cfe6ea'); TXA(y, 'الدردشات', 78, -152, 22, '#f1e4dc', 'right'); const L = [['سالم', 'جاي معي؟', 0], ['أبو فهد', 'مشغول الليلة', 5.55], ['شلّة السبت', 'مرة ثانية إن شاء الله', 5.85], ['ماجد', 'وصلت البيت', 6.15], ['كريم', 'تصبح على خير', 6.45]]; L.forEach(([n, m, T], i) => { const Yy = -112 + i * 62, k = T ? 1 - E(t, T, T + .5) : 1, al = lerp(.22, 1, k); y.save(); y.globalAlpha *= al; RR(y, i ? 'rgba(160,215,226,.1)' : 'rgba(227,185,166,.2)', -82, Yy - 24, 164, 54, 10); OV(y, rgbm([70, 96, 104], i ? [[86, 142, 156], [176, 132, 118], [96, 130, 120], [130, 118, 140]][i - 1] : [227, 185, 166], k), 56, Yy + 3, 18); OV(y, 'rgba(8,30,38,.75)', 56, Yy - 2, 6.5); y.fillStyle = 'rgba(8,30,38,.75)'; y.beginPath(); y.arc(56, Yy + 17, 11, Math.PI, 0); y.fill(); TXA(y, n, 32, Yy - 7, 16, '#f2f6f6', 'right'); TXA(y, m, 32, Yy + 13, 12.5, '#b5cdd3', 'right'); if (i && k > .02) { y.globalAlpha *= k; OV(y, '#e3b9a6', -66, Yy + 3, 5.5); } if (!i) { LN(y, '#b5cdd3', 2, [[-72, Yy + 4], [-68, Yy + 9], [-60, Yy - 1]]); } y.restore(); }); });
    x.save(); x.translate(X, Y); x.rotate(R); for (let i = 0; i < 4; i++) { const y = -20 + i * 92; TP(x, '#5b4036', [[-250, y + 30], [-218, y + 6], [-180, y + 6]], [70, 70, 62]); TP(x, '#a97a5e', [[-250, y + 26], [-218, y], [-182, y]], [58, 58, 52]); OV(x, '#c49a80', -176, y, 15, 18); } TP(x, '#5b4036', [[250, 330], [226, 180], [176, 90]], [104, 88, 70]); TP(x, '#b08064', [[250, 326], [226, 176], [174, 84]], [92, 76, 60]); SM(x, '#c49a80', [[150, 84], [158, 62], [180, 54], [192, 70], [178, 96]]); x.restore(); } }];
const cLP = t => cam(540, lerp(1060, 1040, seg(t, 5.4, 7.1)), lerp(1.0, 1.12, ss(seg(t, 5.3, 7.2))));
// ---------- 5. the whole platform to himself
const K5 = PJ(980, 1010, 1.55);
const LONG = plate(1900, 2500, -410, -300, 1, x => { const q = (a, b, c, d, col) => PG(x, col, [K5(...a), K5(...b), K5(...c), K5(...d)]); x.fillStyle = '#04141b'; x.fillRect(-410, -300, 1900, 2500); glowAt(x, 540, 980, 420, '150,205,216', .4); const N = 15, zz = i => 1.05 * Math.pow(1.24, i);
  for (let i = N; i >= 0; i--) { const a = zz(i), b = zz(i + 1), k = clamp(i / N), C = (u, v) => rgbm(u, v, k); q([-3.1, 0, a], [-3.1, 4.4, a], [-3.1, 4.4, b], [-3.1, 0, b], i % 2 ? C([22, 74, 90], [92, 146, 158]) : C([17, 62, 76], [84, 138, 150])); q([-3.1, 1.7, a], [-3.1, 1.86, a], [-3.1, 1.86, b], [-3.1, 1.7, b], C([217, 174, 156], [180, 176, 172])); q([-3.1, 2.55, a], [-3.1, 2.71, a], [-3.1, 2.71, b], [-3.1, 2.55, b], C([217, 174, 156], [180, 176, 172]));
    q([-3.1, 4.4, a], [6, 4.4, a], [6, 4.4, b], [-3.1, 4.4, b], i % 2 ? C([8, 34, 44], [80, 132, 144]) : C([11, 42, 53], [88, 140, 152])); q([-1.4, 4.38, lerp(a, b, .2)], [-.6, 4.38, lerp(a, b, .2)], [-.6, 4.38, lerp(a, b, .8)], [-1.4, 4.38, lerp(a, b, .8)], '#f3e0d4'); q([1.9, 4.38, lerp(a, b, .2)], [2.6, 4.38, lerp(a, b, .2)], [2.6, 4.38, lerp(a, b, .8)], [1.9, 4.38, lerp(a, b, .8)], '#dbe9ea');
    q([-3.1, 0, a], [1.9, 0, a], [1.9, 0, b], [-3.1, 0, b], i % 2 ? C([20, 60, 73], [88, 142, 154]) : C([25, 70, 84], [94, 148, 160])); q([1.9, 0, a], [6, -1.2, a], [6, -1.2, b], [1.9, 0, b], C([3, 14, 19], [50, 98, 110])); q([6, -1.2, a], [6, 4.4, a], [6, 4.4, b], [6, -1.2, b], i % 2 ? C([12, 46, 58], [82, 134, 146]) : C([9, 38, 49], [76, 128, 140])); }
  for (let i = -8; i < 6; i++) LN(x, 'rgba(3,18,25,.3)', 3, [K5(i * .4 + .1, 0, 1.05), K5(i * .4 + .1, 0, 26)]); q([1.35, 0, 1.05], [1.62, 0, 1.05], [1.62, 0, 26], [1.35, 0, 26], '#d9ae9c'); for (let i = 0; i < 60; i++) { const z = 1.2 * Math.pow(1.05, i); [1.42, 1.55].forEach(X => { const p = K5(X, 0, z); OV(x, 'rgba(120,84,72,.6)', p[0], p[1], 22 / z, 9 / z); }); } LN(x, 'rgba(214,240,246,.6)', 4, [K5(1.9, 0, 1.05), K5(1.9, 0, 26)]); [2.7, 4.4].forEach(X => LN(x, 'rgba(130,180,192,.5)', 4, [K5(X, -.9, 1.4), K5(X, -.9, 26)]));
  add(x, () => { for (let i = 0; i < 12; i++) { const p = K5(-1, 0, 1.3 * Math.pow(1.25, i)); OV(x, 'rgba(240,206,186,.1)', p[0], p[1], 300 / Math.pow(1.25, i), 40 / Math.pow(1.22, i)); } });
  // empty benches and columns
  [7.6, 4.9, 3.1].forEach(z => { const s = 980 / z, p = K5(-2.55, 0, z), q2 = K5(-2.55, 0, z * 1.24); OV(x, 'rgba(0,8,12,.5)', p[0] + .2 * s, p[1], .55 * s, .06 * s); PG(x, '#0d3341', [K5(-3, .48, z), K5(-2.1, .48, z), K5(-2.1, .48, z * 1.3), K5(-3, .48, z * 1.3)]); PG(x, '#c99a8a', [K5(-3, .56, z), K5(-2.1, .56, z), K5(-2.1, .56, z * 1.3), K5(-3, .56, z * 1.3)]); PG(x, '#8f6a60', [K5(-3, .48, z), K5(-2.1, .48, z), K5(-2.1, .56, z), K5(-3, .56, z)]); [-2.9, -2.25].forEach(X => LN(x, '#08222c', .05 * s, [K5(X, 0, z), K5(X, .48, z)])); }); [[10], [6.2], [3.9]].forEach(([z]) => { const s = 980 / z, a = K5(.95, 0, z), b = K5(.95, 4.4, z); RR(x, vgradX(x, a[0] - .16 * s, a[0] + .16 * s, ['#4f8a99', '#1f5563', '#0d3340']), a[0] - .16 * s, b[1], .32 * s, a[1] - b[1]); RR(x, '#d9ae9c', a[0] - .165 * s, a[1] - 1.9 * s, .33 * s, .12 * s); OV(x, 'rgba(0,8,12,.5)', a[0], a[1], .26 * s, .04 * s); });
  // hanging clock
  { x.save(); const p0 = K5(-1.75, 2.95, 5.4); x.translate(p0[0], p0[1]); x.scale(.72, .72); const p = [0, 0]; LN(x, '#08222c', 8, [[0, -330], [0, 0]]); RR(x, '#08222c', p[0] - 116, p[1] - 48, 232, 100, 14); RR(x, '#133f4c', p[0] - 106, p[1] - 38, 212, 80, 8); TXA(x, '١٢:٤٧', p[0], p[1] + 4, 66, '#f0c9b4'); x.restore(); } });
const ALONE = [LONG, { fn: (x, t) => { const d = (t - 6.7) * 1.25, z = 1.95 + d * .75, s = 980 / z, p = K5(-.28, 0, z), h = 1.72 * s, P = { stride: .11, phase: d / .42 * 1.5 }, w = Math.sin(P.phase); x.save(); x.translate(p[0], p[1]); x.scale(1, -.42); mm(x, 0, 0, h, 1, LUI, P, PL(1), { back: 1, a: .18 }); x.restore(); OV(x, 'rgba(0,8,12,.5)', p[0], p[1], .17 * h, .02 * h); mm(x, p[0] + .012 * h * w, p[1] - .012 * h * Math.abs(w), h, 1, LUI, P, PL(-1, .4, '240,206,186'), { back: 1 });
    // a sheet of newspaper sliding along the empty floor
    const u = (t - 6.7) / 2, n = K5(-1.9 + 3 * u, .05 + .1 * Math.abs(Math.sin(t * 5)), 2.4 + .8 * u); AT(x, n[0], n[1], .8, .3 * Math.sin(t * 4), y => { PG(y, '#a9bfc2', [[-60, 14], [40, 22], [66, -16], [-34, -26]]); for (let i = 0; i < 4; i++) LN(y, 'rgba(20,50,60,.5)', 3, [[-40 + i * 6, 8 - i * 9], [36 + i * 6, 14 - i * 9]]); }); } }];
const cAL = t => cam(lerp(520, 532, seg(t, 6.6, 8.6)), lerp(1120, 1060, seg(t, 6.6, 8.6)), lerp(1.0, 1.2, seg(t, 6.6, 8.7)));
// ---------- 6. the overpass in the rain, hood up
const SKYL = plate(3000, 1900, -900, 100, .45, x => { for (let i = 0; i < 14; i++) flP(x, -900 + i * 215, 1500, 200, 420 + 560 * hsh(i * 3 + 2), 100 + i, .2); hazP(x, -900, 900, 3000, 700, .3); });
const ROADB = plate(3000, 900, -900, 1480, .7, x => { x.fillStyle = vgrad(x, 1480, 2300, [[0, '#2a5f6d'], [.2, '#143d4a'], [1, '#06181f']]); x.fillRect(-900, 1480, 3000, 900); [1870].forEach(Y => { for (let i = 0; i < 16; i++) RR(x, 'rgba(206,232,238,.4)', -900 + i * 200, Y, 100, 7, 3); }); });
const OVER = [SKP, SKYL, { p: .55, fn: (x, t) => rainB(x, t, 50, -900, 100, 2800, 1500, -.16, '140,190,202', .25) }, ROADB, { p: .7, fn: (x, t) => { add(x, () => { for (let i = 0; i < 11; i++) { const l = i % 2, v = l ? 620 : -540, Y = l ? 1962 : 1772, X = -700 + ((i * 430 + t * v) % 2600 + 2600) % 2600, c = l ? '240,214,196' : '206,110,100', k = l ? .9 : .7; x.fillStyle = x.createLinearGradient(X - Math.sign(v) * 260, 0, X, 0); x.fillStyle.addColorStop(0, `rgba(${c},0)`); x.fillStyle.addColorStop(1, `rgba(${c},${.34 * k})`); x.fillRect(Math.min(X, X - Math.sign(v) * 260), Y - 6, 260, 12); glowAt(x, X, Y, 60, c, .6 * k); } }); for (let i = 0; i < 11; i++) { const l = i % 2, v = l ? 620 : -540, Y = l ? 2000 : 1800, X = -700 + ((i * 430 + t * v) % 2600 + 2600) % 2600, D = Math.sign(v); SM(x, l ? '#3f7c8b' : '#2c6473', [[0, -4], [16, -44], [70, -58], [100, -92], [190, -92], [236, -52], [246, -4]].map(([a, b]) => [X - D * a * 1.25, Y + b * 1.25]), { 0: 1, 6: 1 }); [58, 192].forEach(a => { OV(x, '#051319', X - D * a * 1.25, Y - 8, 27); OV(x, '#5b93a0', X - D * a * 1.25, Y - 8, 12); }); PG(x, 'rgba(206,236,242,.3)', [[108, -62], [124, -84], [182, -84], [206, -60]].map(([a, b]) => [X - D * a * 1.25, Y + b * 1.25])); } } },
  { fn: (x, t) => { const d = (t - 8.1) * 300, X = 430 + d, g = 1560; // deck, truss, rail
    RR(x, '#123a47', -900, g, 3400, 46); RR(x, 'rgba(206,238,244,.6)', -900, g, 3400, 5); RR(x, '#06181f', -900, g + 46, 3400, 60); for (let i = 0; i < 24; i++) { const a = -900 + i * 150; LN(x, '#0a2630', 16, [[a, g + 50], [a + 75, g + 190], [a + 150, g + 50]]); } RR(x, '#0c2d38', -900, g + 180, 3400, 30); RR(x, 'rgba(206,238,244,.35)', -900, g + 180, 3400, 4); ripples(x, t, 22, X - 700, g + 4, 1500, 22, '206,238,244', .6);
    for (let i = 0; i < 8; i++) { const a = -760 + i * 560; RR(x, '#0a2630', a - 14, g - 400, 28, 400); RR(x, '#08222c', a - 24, g - 410, 48, 12, 4); RR(x, '#f0cdb8', a - 17, g - 396, 34, 52, 8); glow(x, a, g - 370, 190, '236,190,162', .32); }
    const q = gait(d * .82, 900, .13, .25), P = { ...q, bend: .13, nod: .1 + .02 * Math.sin(t * 5), na: [.22 + .1 * Math.sin(q.phase), .9], fa: [.2 - .1 * Math.sin(q.phase), .9] }; mirrorM(x, X, g + 6, 900, 1, LUH, P, PL(1), { sq: .05 }); mm(x, X, g + 6, 900, 1, LUH, P, PL(1, .3, '236,196,174')); for (let i = 0; i < 16; i++) { const u = (t * 2.6 + hsh(i * 3)) % 1, a = hsh(i * 5); OV(x, `rgba(214,240,246,${.75 * (1 - u)})`, X - 90 + 150 * a + (a - .4) * 50 * u, g - 880 + 110 * Math.abs(a - .7) * 2 - 30 * u + 60 * u * u, 3, 4); }
    for (let i = 0; i < 46; i++) RR(x, '#1c4f5d', -900 + i * 74, g - 300, 8, 300); RR(x, '#2f6a7a', -900, g - 316, 3400, 24, 10); RR(x, 'rgba(214,240,246,.6)', -900, g - 316, 3400, 5); wind(x, t, 16, 20, X - 800, 700, 1800, 900, -1100, '200,230,236', .2); } }, { p: 1.2, fn: (x, t) => rainB(x, t, 150, -700, 0, 3200, 2100, -.26, '196,228,236', .42) }];
const cOV = t => cam(500 + (t - 8.1) * 300, 1180, lerp(1.0, 1.1, ss(seg(t, 8, 9.8))));
// ---------- 7. up the steps with his own load, steady
const K7 = PJ(1000, 760, 1.6);
const STAIR = plate(1900, 2500, -410, -300, .9, x => { const r = rng(8); x.fillStyle = vgrad(x, -300, 1000, [[0, '#020b10'], [.6, '#0c2d38'], [1, '#2a5f6d']]); x.fillRect(-410, -300, 1900, 2500); flP(x, 360, 900, 170, 330, 7, .3, ['#2d6271', '#245462']); flP(x, 540, 900, 200, 260, 9, .3, ['#2d6271', '#245462']);
  [-1, 1].forEach(d => { for (let i = 5; i >= 0; i--) { const z0 = 1.1 * Math.pow(1.55, i), z1 = z0 * 1.55, X = d * 2.35, H = 6 + 4 * hsh(i * 3 + d + 4), k = i / 6, b0 = -3; const gg = vgrad(x, K7(0, H, z1)[1], 2000, [[0, rgbm([26, 78, 92], [60, 116, 130], k)], [1, rgbm([8, 32, 41], [44, 96, 110], k)]]); PG(x, gg, [K7(X, b0, z0), K7(X, H, z0), K7(X, H, z1), K7(X, b0, z1)]); LN(x, 'rgba(180,222,232,.35)', 3, [K7(X, H, z0), K7(X, H, z1)]); LN(x, 'rgba(2,12,16,.45)', 4, [K7(X, b0, z1), K7(X, H, z1)]); for (let f = 0; f < 5; f++) for (let w = 0; w < 2; w++) { const a = lerp(z0, z1, .15 + w * .46), b = lerp(z0, z1, .45 + w * .46), y = .6 + f * 1.5; if (y + 1 > H) continue; const on = r() < .32; PG(x, on ? (r() < .7 ? '#e6b894' : '#a9d3da') : '#05161d', [K7(X, y, a), K7(X, y + 1, a), K7(X, y + 1, b), K7(X, y, b)]); LN(x, '#2f6a7a', clamp(9 / z0, 1.5, 7), [K7(X, y - .04, a), K7(X, y - .04, b)]); } } });
  hazP(x, -410, 500, 1900, 560, .22); });
const SN = 30; const STPS = [STAIR, { fn: (x, t) => { const v = (t - 9.3) * 1.35, f = v - Math.floor(v); // treads come towards us: depth index n
    for (let n = SN; n >= -4; n--) { const k = n - f, z = 1.5 * Math.pow(1.088, k + .0), z2 = 1.5 * Math.pow(1.088, k + 1), Y = kk => 1900 - 1040 * (1 - Math.pow(.93, kk + 1)), y0 = Y(k), y1 = Y(k + 1), w0 = 1000 / z * 2.3, w1 = 1000 / z2 * 2.3, ry = lerp(y0, y1, .52), a = clamp(k / 20), idx = n + Math.floor(v); x.fillStyle = vgrad(x, ry, y0, [[0, rgbm([26, 76, 90], [62, 118, 132], a)], [1, rgbm([10, 38, 48], [48, 102, 116], a)]]); PG(x, x.fillStyle, [[540 - w0, ry], [540 + w0, ry], [540 + w0, y0 + 2], [540 - w0, y0 + 2]]); PG(x, rgbm([52, 116, 132], [96, 152, 164], a), [[540 - w0, ry], [540 + w0, ry], [540 + w1, y1], [540 - w1, y1]]); LN(x, `rgba(214,240,246,${.6 * (1 - a * .6)})`, clamp(5 / z, 1, 4), [[540 - w0, ry], [540 + w0, ry]]); if (n < 12) for (let j = 0; j < 3; j++) { const px = 540 + w0 * (-.85 + 1.7 * hsh(idx * 7 + j)); OV(x, `rgba(236,196,174,${.16 * clamp((11 - k) / 3)})`, px, lerp(ry, y1, .5), 60 / z, 9 / z); const u = (t * 2 + hsh(idx * 3 + j)) % 1; LN(x, `rgba(214,240,246,${.5 * (1 - u) * clamp((11 - k) / 3)})`, 3, [[px, ry + 4], [px + 2, ry + 4 + (y0 - ry) * u]]); } }
    LN(x, '#1c4f5d', 22, [[540 - 760, 1560], [540 - 210, 700]]); LN(x, 'rgba(214,240,246,.55)', 5, [[540 - 766, 1552], [540 - 214, 694]]); for (let i = 0; i < 7; i++) { const u = ((i - f) / 7 + 1) % 1, px = lerp(540 - 700, 540 - 230, 1 - (1 - u) * (1 - u)), py = lerp(1470, 730, 1 - (1 - u) * (1 - u)); LN(x, `rgba(28,79,93,${clamp((1 - u) * 6)})`, lerp(18, 6, u), [[px, py], [px, py + lerp(430, 110, u)]]); }
    // a wall lamp on the right
    RR(x, '#08222c', 950, 850, 44, 20, 6); RR(x, '#f3d2be', 936, 866, 34, 56, 10); glow(x, 950, 896, 260, '236,190,162', .34);
    const h = 1010, ph = v * Math.PI, w = Math.sin(ph), X = 560 + 14 * w, Y = 1690 - 16 * Math.abs(Math.cos(ph)) , P = { stride: .17, phase: ph, la: [.14, .02], ra: [.15, .02], bags: (F, A, B) => { [[A, -1, '#d9ae9c', '#b98a7a'], [B, 1, '#4f8a99', '#3a7080']].forEach(([q, d, c, c2], i) => { const sw = .03 * Math.sin(ph + i + .6); F.save(); F.translate(q[0] + d * .012, q[1] + .035); F.rotate(sw); CV(F, c2, .008, [-.03, .05], [0, -.03], [.03, .05]); SM(F, c, [[-.05, .05], [.05, .05], [.078, .2], [.06, .262], [-.06, .262], [-.078, .2]]); CV(F, c2, .007, [-.03, .07], [-.045, .16], [-.03, .25]); CV(F, c2, .007, [.025, .07], [.03, .16], [.04, .25]); if (i === 0) { OV(F, c2, .0, .045, .03, .014); } F.restore(); }); } };
    OV(x, 'rgba(0,8,12,.5)', X, 1690, 190, 20); mm(x, X, Y, h, 1, LUH, P, PL(1, .36, '240,206,186'), { back: 1 }); for (let i = 0; i < 18; i++) { const u = (t * 2.6 + hsh(i * 3)) % 1, a = hsh(i * 5); OV(x, `rgba(214,240,246,${.7 * (1 - u)})`, X - 150 + 300 * a + (a - .5) * 40 * u, Y - h * (.98 - .36 * Math.pow(Math.abs(a - .5) * 2, 1.4)) - 30 * u + 60 * u * u, 3, 4); } } }, { p: 1.15, fn: (x, t) => rainB(x, t, 130, -400, 0, 1900, 2100, -.1, '196,228,236', .4) }];
const cST = t => cam(540, lerp(1120, 1080, seg(t, 9.2, 12.8)) + 5 * Math.sin((t - 9.3) * 1.35 * 2 * Math.PI), lerp(1.16, 1.0, ss(seg(t, 9.1, 12.9))));
const SHOTS = [[0, 1.98, METRO, cMT], [1.7, 3.9, TWO, cTW], [3.6, 5.75, PRN, cPR], [5.4, 7.0, LAP, cLP], [6.68, 8.45, ALONE, cAL], [8.15, 9.7, OVER, cOV], [9.4, DUR + 1, STPS, cST]];
EMFIX(SHOTS); const GRADES = [...GR];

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
