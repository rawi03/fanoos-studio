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
const DUR = 46, NOFADE = true;
const HOOK = '', HOOK_END = 0, BIG = ['', -9, -9];
const CAP_Y = 250, CREDIT = '', SRC = '';
const CUES = [
 [0.3, 4.76, "وَعَصَيْتُم مِّن بَعْدِ", 1, [["وَعَصَيْتُم",0.35,3.1], ["مِّن",3.18,4.019], ["بَعْدِ",4.14,4.74]]],
 [4.79, 12.96, "مَا أَرَىٰكُم مَّا تُحِبُّونَ", 1, [["مَا",4.84,7.3], ["أَرَىٰكُم",7.36,8.44], ["مَّا",9.44,9.84], ["تُحِبُّونَ",9.94,12.3]]],
 [12.99, 18.42, "مِنكُم مَّن يُرِيدُ الدُّنْيَا", 1, [["مِنكُم",13.04,14.84], ["مَّن",15.66,15.82], ["يُرِيدُ",16.54,17.22], ["الدُّنْيَا",17.34,18.38]]],
 [18.45, 24.62, "وَمِنكُم مَّن يُرِيدُ الْآخِرَةَ", 1, [["وَمِنكُم",18.5,20.02], ["مَّن",20.86,21.06], ["يُرِيدُ",21.74,22.62], ["الْآخِرَةَ",22.66,23.9]]],
 [24.65, 30.74, "ثُمَّ صَرَفَكُمْ عَنْهُمْ لِيَبْتَلِيَكُمْ", 1, [["ثُمَّ",24.7,25.1], ["صَرَفَكُمْ",26.0,27.06], ["عَنْهُمْ",27.24,28.1], ["لِيَبْتَلِيَكُمْ",28.18,30.16]]],
 [30.77, 35.72, "وَلَقَدْ عَفَا عَنكُمْ", 1, [["وَلَقَدْ",30.82,31.62], ["عَفَا",31.68,32.46], ["عَنكُمْ",32.54,35.24]]],
 [35.75, 39.24, "وَلَقَدْ عَفَا عَنكُمْ", 1, [["وَلَقَدْ",35.8,36.6], ["عَفَا",36.68,37.34], ["عَنكُمْ",37.58,39.16]]],
 [39.27, 45.699999999999996, "وَاللَّهُ ذُو فَضْلٍ عَلَى الْمُؤْمِنِينَ", 1, [["وَاللَّهُ",39.32,40.54], ["ذُو",40.62,41.02], ["فَضْلٍ",41.14,41.64], ["عَلَى",42.2,42.62], ["الْمُؤْمِنِينَ",42.66,45.32]]]];
const ENG = [[0.3, 4.76, "And you disobeyed, after"], [4.79, 12.96, "He had shown you what you love."], [12.99, 18.42, "Among you are some who want this world,"], [18.45, 24.62, "and among you are some who want the Hereafter."], [24.65, 30.74, "Then He turned you away from them to test you."], [30.77, 35.72, "Yet He has surely pardoned you,"], [35.75, 39.24, "He has surely pardoned you,"], [39.27, 45.699999999999996, "and Allah is full of favour to the believers."]];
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
// ===== Al Imran 152: he left his post at the lighthouse for gold on the sand; the tide came in =====
// palette: ink navy, slate, teal-grey. Gold is the only warm colour. Night until 39 s, then grey-blue first light, even, no beam, no glow.
const SKN = [[0, '#050b18'], [.5, '#0f2036'], [1, '#27435a']], STL = { amb: [14, 26, 50, .46], key: { side: 1, col: '130,170,210', a: .42 }, rims: [{ side: 1, col: '170,205,235', a: .8, w: .013 }, { side: -1, col: '80,110,150', a: .5, w: .012 }] };
const STL2 = { amb: [40, 56, 76, .26], key: { side: 1, col: '200,215,225', a: .4 }, rims: [{ side: 1, col: '225,236,242', a: .75, w: .013 }, { side: -1, col: '120,145,170', a: .45, w: .012 }] }; // first light
const SKS = skyP(SKN, { h: 1300, cl: [16, '70,98,124', .2, 60, 900], seed: 8 });            // storm sky plate
const SKD = skyP([[0, '#2c4560'], [.6, '#5d7a90'], [1, '#93a8b2']], { h: 1300, cl: [12, '190,205,214', .2, 100, 900], seed: 5 }); // first light sky
// sea: rows of waves from y0 down; c = [far, near] rgb arrays; amp 1 = rough
function sea(x, t, X0, y0, w, h, amp = 1, c = [[34, 62, 84], [9, 22, 38]], n = 9, seed = 0) { for (let i = 0; i < n; i++) { const k = i / (n - 1), y = y0 + h * Math.pow(k, 1.5), A = (6 + 46 * k) * amp, L = 130 + 330 * k, v = (24 + 70 * k) * (i % 2 ? 1 : .7); x.beginPath(); x.moveTo(X0, y0 + h + 400); const Y = X => y + A * (Math.sin((X + t * v) / L + i * 1.7 + seed) * .6 + Math.pow(Math.abs(Math.sin((X - t * v * .6) / L * .7 + i * 2.3)), 3) * -.9); for (let X = X0; X <= X0 + w; X += 18) x.lineTo(X, Y(X)); x.lineTo(X0 + w, y0 + h + 400); x.closePath(); x.fillStyle = rgbm(c[0], c[1], k); x.fill(); x.beginPath(); for (let X = X0; X <= X0 + w; X += 18) X === X0 ? x.moveTo(X, Y(X)) : x.lineTo(X, Y(X)); x.strokeStyle = `rgba(190,215,230,${.1 + .16 * k * amp})`; x.lineWidth = 2 + 3 * k; x.stroke(); } }
// tower: foot at (X, Y), s = 1 is 900 tall; lamp 0..1 (its own lamp room, small and warm)
function tower(x, X, Y, s, lamp = 0, day = 0) { AT(x, X, Y, s, 0, y => { SM(y, '#101d2c', [[-190, 10], [-150, -40], [150, -40], [200, 10], [230, 40], [-230, 40]]); PG(y, vgradX(y, -110, 110, day ? ['#6f8390', '#a9b7bd', '#7c8d99'] : ['#1a2c40', '#40586e', '#22364a']), [[-110, 0], [-70, -700], [70, -700], [110, 0]]); [[-104, -100, 104, .9], [-91, -330, 91, .9], [-79, -550, 79, .9]].forEach(q => PG(y, day ? 'rgba(60,84,104,.75)' : 'rgba(14,28,46,.75)', [[q[0], q[1]], [q[2], q[1]], [q[2] - 6, q[1] - 105], [q[0] + 6, q[1] - 105]])); RR(y, '#0c1826', -34, -120, 68, 120, 34); [-300, -500].forEach(v => RR(y, '#0a1420', -13, v, 26, 46, 13)); RR(y, day ? '#4d6272' : '#0f1d2d', -104, -724, 208, 26, 4); for (let i = 0; i < 9; i++) RR(y, '#0f1d2d', -100 + i * 24, -768, 5, 46); RR(y, '#0f1d2d', -104, -772, 208, 7); RR(y, rgbm(day ? [126, 146, 158] : [24, 40, 58], [255, 214, 140], lamp), -54, -820, 108, 98, 4); [-54, -20, 14, 48].forEach(v => RR(y, '#0f1d2d', v, -820, 6, 98)); PG(y, day ? '#3d5262' : '#0f1d2d', [[-72, -818], [72, -818], [0, -900]]); }); }
function vgradX(x, a, b, c) { const g = x.createLinearGradient(a, 0, b, 0); c.forEach((q, i) => g.addColorStop(i / (c.length - 1), q)); return g; }
// twisted rope through points P, width w
const ropeP = (x, P, w, off = 0) => { LN(x, 'rgba(4,10,18,.55)', w + 10, P); LN(x, '#8d7a5c', w, P); x.save(); x.setLineDash([w * .34, w * .5]); x.lineDashOffset = off; LN(x, '#5d4c36', w * .9, P); x.restore(); LN(x, 'rgba(230,214,180,.28)', w * .18, P.map(p => [p[0], p[1] - w * .3])); };
// gold: coins lying flat, necklace, cup, half-buried chest. g = glint phase
const coinF = (x, X, Y, r, a = 0, sq = .5) => AT(x, X, Y, 1, a, y => { OV(y, 'rgba(2,8,16,.45)', 4, r * sq * .6, r, r * sq); OV(y, '#8a6020', 0, r * .14, r, r * sq); OV(y, '#e2ae45', 0, 0, r, r * sq); OV(y, '#c18d30', 0, 0, r * .72, r * sq * .72); OV(y, '#eec566', -r * .1, -r * sq * .12, r * .55, r * sq * .5); });
const neck = (x, X, Y, s, a = 0) => AT(x, X, Y, s, a, y => { for (let i = 0; i <= 26; i++) { const u = i / 26 * 5.2 + .55, px = 120 * Math.sin(u) + 14 * Math.sin(u * 3), py = 52 * Math.cos(u); OV(y, 'rgba(2,8,16,.4)', px + 3, py + 8, 11, 8); OV(y, '#dba53e', px, py, 10, 9); OV(y, '#ffe6a0', px - 3, py - 3, 3.4); } SM(y, '#2f7f78', [[0, 58], [26, 80], [0, 116], [-26, 80]], { 0: 1, 1: 1, 2: 1, 3: 1 }); SM(y, '#6fc0b4', [[0, 66], [12, 80], [0, 92], [-12, 80]], { 0: 1, 1: 1, 2: 1, 3: 1 }); });
const cupG = (x, X, Y, s, a = 0) => AT(x, X, Y, s, a, y => { SM(y, '#c18d30', [[-60, -90], [60, -90], [46, -20], [14, 6], [-14, 6], [-46, -20]], { 0: 1, 1: 1 }); SM(y, '#eec566', [[-50, -88], [-14, -88], [-16, -24], [-34, -34]], { 0: 1, 1: 1 }); RR(y, '#a87626', -9, 2, 18, 50); OV(y, '#c18d30', 0, 56, 46, 12); OV(y, '#7a5418', 0, -90, 60, 14); });
const chestG = (x, X, Y, s, a = 0) => AT(x, X, Y, s, a, y => { SM(y, '#4a3021', [[-210, -250], [-190, -330], [0, -360], [190, -330], [210, -250]], { 0: 1, 4: 1 }); RR(y, '#2b1a12', -210, -250, 420, 60); for (let i = 0; i < 16; i++) coinF(y, -170 + 23 * i, -196 - 26 * Math.abs(Math.sin(i * 2.1)), 34, 0, .6); RR(y, '#5f3d28', -216, -190, 432, 230, 10); RR(y, '#74502f', -216, -190, 432, 40, 6); [-180, 0, 160].forEach(v => RR(y, '#b88a3a', v - 10, -190, 26, 230)); RR(y, '#d8aa50', -34, -170, 68, 74, 8); OV(y, '#3a2513', 0, -136, 9, 13); });
const glint = (x, X, Y, r, k) => { if (k <= 0) return; x.save(); x.translate(X, Y); x.fillStyle = `rgba(255,240,190,${.9 * k})`; const q = r * k; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? q * .16 : q; x.lineTo(d * Math.cos(a), d * Math.sin(a)); } x.fill(); x.restore(); };
const tw = (t, i, v = 1.3) => Math.pow(Math.max(0, Math.sin(t * v + i * 2.4)), 6);
// stepping-stone road to the tower, seen along its length: stone i (0 near .. n far); returns [x, y, scale]
const stone = (x, X, Y, s, seed = 0, wet = 1) => AT(x, X, Y, s, 0, y => { SM(y, '#0c1826', [[-190, 26], [-150, 66], [140, 70], [200, 24], [150, -10], [-150, -8]]); SM(y, '#4a6072', [[-176, 6], [-120, -40], [20 + 20 * hsh(seed), -50], [150, -34], [180, 4], [120, 40], [-120, 44]]); if (wet) SM(y, 'rgba(190,214,228,.28)', [[-110, -14], [-30, -36], [90, -30], [40, -14], [-60, 2]]); });
// tide gauge on the left (clear of Instagram's buttons): v 0..1 how far the water has risen, a = opacity
const gauge = (g, v, a) => { if (NOSUB || a <= 0) return; g.save(); g.globalAlpha = a; RR(g, 'rgba(5,12,24,.62)', 44, 470, 122, 440, 18); g.strokeStyle = 'rgba(160,195,220,.4)'; g.lineWidth = 3; g.beginPath(); g.roundRect(44, 470, 122, 440, 18); g.stroke(); TXA(g, 'الماء', 105, 506, 36, '#d7e4ee'); RR(g, 'rgba(120,160,190,.18)', 70, 542, 70, 340, 10); CL(g, 70, 542, 70, 340, 10, y => RR(y, '#4d8fae', 70, 882 - 340 * clamp(v), 70, 360)); for (let i = 1; i < 6; i++) RR(g, 'rgba(215,230,240,.55)', 70, 542 + i * 56.6, i % 2 ? 18 : 28, 4); g.restore(); };
// ---- A: he leaves, the empty post, the gold, the tide
const foam = (x, t, X0, w, Y, A, seed, a = .8, below = '#16324a', top = Y - 900) => { const F = X => Y + A * Math.sin(X / 190 + seed + t * .5) + A * .5 * Math.sin(X / 71 + seed * 2 - t * .9); x.beginPath(); x.moveTo(X0, top); for (let X = X0; X <= X0 + w; X += 16) x.lineTo(X, F(X)); x.lineTo(X0 + w, top); x.closePath(); x.fillStyle = below; x.fill(); [[0, 9, a], [-26, 5, a * .5], [-58, 3, a * .3]].forEach(([d, lw, al]) => { x.beginPath(); for (let X = X0; X <= X0 + w; X += 16) X === X0 ? x.moveTo(X, F(X) + d) : x.lineTo(X, F(X) + d); x.strokeStyle = `rgba(214,230,240,${al})`; x.lineWidth = lw; x.stroke(); }); };
const sandP = (y0, seed, X0 = -700, w = 2500, h = 1900) => plate(w, h, X0, y0, 1, x => { const r = rng(seed); x.fillStyle = vgrad(x, y0, y0 + h, [[0, '#24384a'], [.35, '#1a2938'], [1, '#0a121d']]); x.fillRect(X0, y0, w, h); for (let i = 0; i < 90; i++) { const Y = y0 + h * Math.pow(r(), 1.4), X = X0 + r() * w, L = 90 + 260 * r(); CV(x, `rgba(${r() < .5 ? '150,180,204' : '4,10,20'},${.06 + .08 * r()})`, 3 + 5 * r(), [X, Y], [X + L / 2, Y - 12 + 24 * r()], [X + L, Y]); } for (let i = 0; i < 120; i++) OV(x, `rgba(170,195,215,${.08 + .12 * r()})`, X0 + r() * w, y0 + h * r(), 2 + 4 * r(), 1.5 + 2 * r()); });
// 1
const A1s = sandP(1500, 3), a1x = t => 500 + 118 * t;
const A1 = [SKS, { p: .45, fn: (x, t) => { sea(x, t, -500, 1010, 2100, 560, 1.15, [[36, 64, 86], [16, 36, 56]], 8); tower(x, 190, 1100, .6, (1 - E(t, .75, 1.15)) * (.85 + .15 * Math.sin(t * 40))); } }, { p: .8, fn: (x, t) => { [[190, 1130, .2], [215, 1180, .32], [180, 1260, .48], [240, 1370, .68], [190, 1500, .95]].forEach((q, i) => stone(x, q[0], q[1], q[2], i)); } }, A1s,
 { fn: (x, t) => { foam(x, t, -700, 2500, 1560 + 26 * Math.sin(t * 1.1), 16, 1, .5, 'rgba(20,46,68,.85)', 1500); const X = a1x(t), f = E(t, .15, .62), h = 920, w = walk(X * 1.25, h, .15, { bend: .13, nod: .1, na: [lerp(-.7, .25 + .3 * Math.sin(X / 42), f), .3] });
   const hx = lerp(X - 200, 215, f), hy = lerp(1330, 1735, f * f); ropeP(x, [[-500, 1770], [-260, 1762], [-60, 1750], [lerp(80, 60, f), lerp(1650, 1758, f)], [lerp(200, 150, f), lerp(1500, 1738, f)], [hx, hy]], 34); 
   man(x, X, 1800, h, 1, 'sand', w, STL, { sk: -.7 }); for (let i = 0; i < 7; i++) { const s = X - 170 - i * 118; if (s > 330 && i * 118 < X - 500 + 90) print(x, s, 1812 + (i % 2) * 20, 0, .8, i % 2 ? 1 : -1, .34, .45, '4,10,20'); }
   coinF(x, 1010, 1880, 46, .1); coinF(x, 1120, 1842, 38, -.1); glint(x, 1012, 1860, 60, tw(t, 1, 2)); } }, { p: 1.1, fn: (x, t) => { wind(x, t, 14, 40, -300, 700, 1900, 1100, 900, '170,200,225', .2); } }];
const av1 = camK([[0, 500, 1290, 1.1], [1.2, 540, 1250, .98], [2.9, 690, 1250, .98]], .3);
// 2 the empty post
const A2p = plate(1900, 2600, -410, -300, 1, x => { const r = rng(12); x.fillStyle = vgrad(x, -300, 1650, [[0, '#0a1422'], [1, '#22384c']]); x.fillRect(-410, -300, 1900, 2000); for (let j = 0; j < 22; j++) for (let i = 0; i < 13; i++) RR(x, `rgba(${r() < .5 ? '6,14,26' : '130,165,195'},${.04 + .05 * r()})`, -410 + i * 152 - (j % 2) * 76, -300 + j * 92, 145, 85, 5); x.fillStyle = vgrad(x, 1640, 2300, [[0, '#33475a'], [1, '#0f1b29']]); x.fillRect(-410, 1640, 1900, 700); for (let i = -4; i < 14; i++) LN(x, 'rgba(6,14,24,.55)', 5, [[540 + (i - 5) * 170, 1640], [540 + (i - 5) * 300, 2300]]); RR(x, '#0b1624', -410, 1622, 1900, 24); });
const A2 = [A2p, { fn: (x, t) => { // window
   RR(x, '#0a1422', 382, 520, 660, 760, 330); CL(x, 412, 550, 600, 720, 300, y => { y.fillStyle = vgrad(y, 520, 1000, [[0, '#0b1930'], [1, '#33536a']]); y.fillRect(380, 500, 700, 800); sea(y, t, 380, 930, 700, 330, .6, [[48, 78, 100], [20, 44, 64]], 6); PG(y, '#1c2f40', [[380, 1290], [380, 1200], [560, 1165], [820, 1140], [1050, 1160], [1050, 1290]]); [[640, 1168, .2], [690, 1120, .15], [730, 1080, .11]].forEach((q, i) => stone(y, q[0], q[1], q[2], i)); const X = 720 + 34 * (t - 2.6); man(y, X, 1214, 210, 1, 'sand', walk(X * 1.3, 210, .14, { bend: .12 }), STL, { sh: 0 }); [[890, 1206], [940, 1226], [972, 1200]].forEach((q, i) => { OV(y, '#e2ae45', q[0], q[1], 9, 5); glint(y, q[0], q[1] - 3, 26, tw(t, i, 2.2)); }); rainB(y, t, 60, 380, 520, 700, 780, -.12, '190,215,235', .28); }); LN(x, '#0a1422', 16, [[712, 540], [712, 1270]]); LN(x, '#0a1422', 16, [[400, 900], [1024, 900]]); RR(x, '#3c5266', 350, 1270, 724, 40, 6);
   // dead lamp with a thread of smoke
   RR(x, '#0d1826', 60, 1210, 220, 440, 10); RR(x, '#33495c', 60, 1210, 220, 24, 6); RR(x, '#5d7384', 92, 930, 156, 280, 40); RR(x, 'rgba(12,24,38,.72)', 108, 948, 124, 244, 30); [975, 1030, 1085, 1140].forEach(v => RR(x, 'rgba(180,205,222,.22)', 100, v, 140, 8, 4)); PG(x, '#22364a', [[70, 934], [270, 934], [170, 850]]); x.lineCap = 'round'; for (let i = 0; i < 26; i++) { const u = i / 26, a = .3 * (1 - u) * E(t, 2.3, 2.7); OV(x, `rgba(190,205,218,${a * .5})`, 172 + 46 * u * Math.sin(u * 7 - t * 2.4), 850 - 330 * u, 9 + 24 * u); }
   // the rope he held, slack, still swinging
   const sw = 60 * Math.exp(-(t - 2.4) * .35) * Math.sin((t - 2.4) * 3.1); ropeP(x, [[300, 380], [300 + sw * .2, 700], [306 + sw * .6, 1000], [312 + sw, 1290], [330 + sw * 1.1, 1400]], 30); OV(x, '#6d5a40', 330 + sw * 1.1, 1400, 26, 32); OV(x, '#22364a', 300, 372, 34, 34);
   // chair and coat
   const c = (y, k, X, Y, w, h, r = 4) => RR(y, k, X, Y, w, h, r); OV(x, 'rgba(2,8,16,.5)', 640, 1852, 270, 40); c(x, '#3a2a20', 770, 1240, 32, 600); c(x, '#3a2a20', 470, 1240, 32, 600); c(x, '#5a4030', 470, 1530, 332, 46, 6); c(x, '#4a3427', 440, 1560, 32, 300); c(x, '#4a3427', 800, 1560, 32, 300); [1270, 1350, 1430].forEach(v => c(x, '#5a4030', 490, v, 290, 28, 6)); const fl = 14 * Math.sin(t * 2.6); const hem = q => 1690 + 10 * Math.sin(q * 3 + t * 2.4) + 8 * Math.sin(q * 7); SM(x, '#1f5f68', [[500, 1226], [636, 1212], [772, 1226], [846, 1290], [872 + fl * .3, 1500], [866 + fl, hem(4)], [750 + fl, hem(3) + 26], [636 + fl, hem(2)], [520 + fl, hem(1) + 22], [404 + fl, hem(0)], [400 + fl * .3, 1500], [426, 1290]], { 5: 1, 9: 1 }); [[470, 420], [560, 540], [712, 736], [802, 846]].forEach((q, i) => CV(x, 'rgba(6,28,38,.45)', 12, [q[0], 1300], [q[0] + (i < 2 ? -20 : 20), 1480], [q[1] + fl, 1680])); [[505, 470], [610, 628], [770, 800]].forEach(q => CV(x, 'rgba(110,176,184,.3)', 8, [q[0], 1270], [q[0], 1460], [q[1] + fl, 1670])); SM(x, '#174a53', [[520, 1222], [636, 1200], [752, 1222], [700, 1262], [636, 1276], [572, 1262]], {}); LN(x, 'rgba(150,210,216,.55)', 5, [[506, 1230], [636, 1212], [766, 1230]]); } }];
const av2 = camK([[2.5, 700, 1080, 1.34], [3.6, 600, 1160, 1.06], [5.3, 560, 1200, 1.0]], .35);
// 3 what you love
const A3s = sandP(300, 9, -900, 3300, 2100);
const A3I = [[-140, 1500], [30, 1650], [150, 1380], [420, 1720], [520, 1340], [760, 1640], [860, 1420], [1010, 1700], [1240, 1300], [1360, 1660], [1500, 1520], [1700, 1390]];
const A3 = [A3s, { fn: (x, t) => { const pull = E(t, 4.7, 6.4); A3I.forEach((q, i) => coinF(x, q[0], q[1], 58 + 22 * hsh(i), .5 * (hsh(i + 9) - .5), .62)); cupG(x, 190, 1130, 1.7, -1.15); chestG(x, 1330, 1200, 1.35, -.07); SM(x, '#1c2c3b', [[980, 1290], [1100, 1236], [1330, 1262], [1560, 1228], [1720, 1300], [1500, 1350], [1200, 1346]], {}); coinF(x, 1110, 1330, 70, .1); coinF(x, 1560, 1320, 60, -.2);
   const up = E(t, 8.25, 9.1); neck(x, 640 + 30 * up, 1150 - 330 * up, 2.05, .12 - .1 * up); const hx = lerp(1700, 760, E(t, 7.2, 8.15)), hy = lerp(1500, 1070, E(t, 7.2, 8.15)) - 330 * up; if (t > 7.1) grip(x, hx, hy, 1.5, 1, .16);
   foam(x, t, -900, 3300, lerp(1900, 560, pull) + 40 * Math.sin(t * .9), 26, 2, .75, 'rgba(24,54,76,.72)'); A3I.forEach((q, i) => glint(x, q[0] - 14, q[1] - 14, 84, tw(t, i, 1.9) * pull)); glint(x, 560, 1120 - 330 * up, 100, tw(t, 5, 1.5)); glint(x, 1300, 900, 110, tw(t, 3, 1.7)); } }];
const av3 = camK([[4.8, 260, 1270, 1.24], [6.4, 560, 1230, 1.0], [7.6, 720, 1190, .98], [9.1, 640, 1010, 1.12]], .4);
// 4 he fills his robe; the tide does not wait
const A4s = sandP(1330, 5);
const A4 = [SKS, { p: .5, fn: (x, t) => { sea(x, t, -500, 1010, 2100, 420, 1.1, [[36, 64, 86], [16, 36, 56]], 7); tower(x, 880, 1070, .56, 0); } }, { p: .75, fn: (x, t) => [[850, 1120, .26], [820, 1180, .36], [860, 1262, .5], [800, 1364, .66]].forEach((q, i) => { const g = E(t, 9.6 + (3 - i) * .7, 10.8 + (3 - i) * .7); x.save(); x.globalAlpha = 1 - .85 * g; stone(x, q[0], q[1] + 16 * g, q[2], i); x.restore(); }) }, A4s,
 { fn: (x, t) => { const k = E(t, 8.6, 13), Y = lerp(1400, 1700, k) + 14 * Math.sin(t * 1.5); foam(x, t, -700, 2500, Y, 20, 4, .8, '#18364e', 1330); const c = (t - 8.6) * 1.25, u = c % 1, n = Math.floor(c), rch = Math.sin(u * Math.PI), P = { kneel: 1, bend: .2 + .22 * rch, nod: .3, na: [lerp(.7, 1.15, rch), lerp(1.5, .35, rch)], fa: [.75, 1.45] };
   const M = { x: 400, y: 1800, h: 1020, face: 1, view: 'side', pose: { ...P, pal: PALC.sand }, lit: STL, shadow: { a: .3, sk: -.5, sy: .15, blur: 6 } }; hero(x, M); 
   SM(x, '#c3a676', [[470, 1560], [600, 1530], [740, 1570], [770, 1660], [640, 1730], [480, 1700]], {}); for (let i = 0; i < 7 + 3 * Math.min(n, 5); i++) coinF(x, 500 + 220 * hsh(i), 1590 - 9 * (i / 3) + 40 * hsh(i + 5), 34, .4 * (hsh(i + 2) - .5), .6); SM(x, '#d9bd8d', [[470, 1610], [560, 1660], [700, 1650], [775, 1620], [770, 1700], [640, 1760], [480, 1730]], {});
   const h = handS({ x: 400, y: 1800, h: 1020, face: 1, view: 'side', pose: P }); if (h && u > .5) coinF(x, h[0] + 20, h[1] + 24, 34, 0, .7); for (let i = 0; i < 7; i++) coinF(x, 770 + 290 * hsh(i * 3 + 1), 1770 + 130 * hsh(i * 5 + 2), 44, .3 * (hsh(i) - .5), .5); glint(x, 860, 1790, 60, tw(t, 2, 2)); glint(x, 600, 1590, 60, tw(t, 4, 2.4));
   rainB(x, t, 90, -300, 300, 1700, 1700, -.16, '180,205,228', .22 * E(t, 9, 11)); } }];
const av4 = camK([[8.6, 640, 1330, 1.0], [10.6, 610, 1370, 1.1], [13.1, 590, 1330, 1.0]], .4);
const SH_A = [[0, 2.95, A1, av1], [2.6, 5.2, A2, av2], [4.85, 9.0, A3, av3], [8.65, 13.05, A4, av4]];
// ----- B: 5 those who want this world, 6 those who want the next, 7 cut off -----
const BSD = plate(2600, 3000, -760, -400, 1, x => { const r = rng(12); x.fillStyle = '#33465a'; x.fillRect(-760, -400, 2600, 3000); const g = x.createRadialGradient(540, 1100, 100, 540, 1100, 1300); g.addColorStop(0, 'rgba(110,134,152,.45)'); g.addColorStop(1, 'rgba(8,18,34,.6)'); x.fillStyle = g; x.fillRect(-760, -400, 2600, 3000);
  for (let j = 0; j < 74; j++) { const y = -400 + j * 41, ph = r() * 6, A = 8 + 8 * r(), P = []; for (let X = -760; X < 1860; X += 26) P.push([X, y + A * Math.sin(X / 90 + ph) + 26 * Math.sin(X / 420 + j * .22)]); LN(x, 'rgba(9,20,36,.34)', 9, P); LN(x, 'rgba(178,200,214,.13)', 4, P.map(p => [p[0], p[1] - 8])); }
  for (let i = 0; i < 900; i++) OV(x, r() < .5 ? 'rgba(200,216,226,.2)' : 'rgba(6,14,26,.35)', -760 + r() * 2600, -400 + r() * 3000, 1.5 + 2.5 * r()); for (let i = 0; i < 26; i++) { const X = -760 + r() * 2600, Y = -400 + r() * 3000, q = 12 + 20 * r(); OV(x, 'rgba(4,10,20,.5)', X - 5, Y + 7, q, q * .8); OV(x, '#566a7c', X, Y, q, q * .8, r()); } });
// route, gleam kind, colours; the first is our man
const BC = ['#d9bd8d', '#a5895f', '#fbf6ea'], BCo = [['#8b98ad', '#626e86', '#dfe3ea'], ['#6f8f92', '#4c696e', '#dfe3ea'], ['#9a8b86', '#6d605f', '#e6e2dc'], ['#7d89a8', '#58627e', '#dfe3ea']];
const BM = [[[[520, 1000], [470, 1120], [560, 1260], [520, 1420]], 0], [[[660, 860], [790, 900], [860, 1040], [1010, 1080]], 1], [[[400, 860], [280, 930], [230, 1060], [60, 1100]], 2], [[[590, 720], [650, 560], [560, 430], [660, 270]], 1], [[[430, 700], [300, 640], [220, 480], [70, 420]], 0], [[[760, 700], [900, 620], [930, 480], [1090, 400]], 2], [[[680, 1080], [760, 1230], [880, 1330], [900, 1540]], 0], [[[380, 1100], [250, 1290], [240, 1450], [110, 1640]], 1]].map(q => [route(q[0], 34), q[1]]);
const Bd = t => ss(seg(t, 12.1, 18.9)) * .86 + .1, BU = i => t => (BM[i][0].length - 3.4) * Math.min(1, Bd(t) * (1 + .08 * hsh(i * 5)));
const Bgold = (x, k, X, Y) => k === 0 ? (neck(x, X, Y, .62, .4), coinF(x, X + 70, Y + 34, 20)) : k === 1 ? (coinF(x, X, Y, 26, .2, .8), coinF(x, X + 34, Y + 22, 24, 0, .8), coinF(x, X - 26, Y + 30, 22, 0, .8)) : (cupG(x, X, Y, .58, 1.2), coinF(x, X - 44, Y + 30, 22, 0, .8));
// a sheet of dark water with a ragged foam edge. side: 0 left 1 right 2 bottom 3 top; d = how far in
function Btide(x, t, side, d, seed) { const L = side < 2 ? 3000 : 2600, P = []; for (let u = 0; u <= L; u += 30) { const v = d + 70 * Math.sin(u / 260 + seed + t * .35) + 46 * Math.sin(u / 118 - t * .5 + seed * 2) + 34 * Math.sin(t * 1.5 + u / 380 + seed); P.push(side === 0 ? [-760 + v, -400 + u] : side === 1 ? [1840 - v, -400 + u] : side === 2 ? [-760 + u, 2600 - v] : [-760 + u, -400 + v]); }
  const E0 = side === 0 ? [[-900, 2600], [-900, -400]] : side === 1 ? [[2000, 2600], [2000, -400]] : side === 2 ? [[1840, 2800], [-760, 2800]] : [[1840, -600], [-760, -600]], n = side === 0 ? [1, 0] : side === 1 ? [-1, 0] : side === 2 ? [0, -1] : [0, 1], sh = q => P.map(p => [p[0] + n[0] * q, p[1] + n[1] * q]);
  PG(x, 'rgba(10,22,38,.42)', [...sh(38), ...E0]); PG(x, 'rgba(9,26,44,.86)', [...P, ...E0]); LN(x, 'rgba(206,226,238,.62)', 11, P); LN(x, 'rgba(206,226,238,.2)', 6, sh(-34 - 8 * Math.sin(t * 2))); LN(x, 'rgba(150,190,215,.12)', 5, sh(-96)); }
const B5 = [BSD, { fn: (x, t) => { BM.forEach(([R, k], i) => { const e = R[R.length - 1]; Bgold(x, k, e[0], e[1]); });
  BM.forEach(([R], i) => { const u = BU(i)(t); for (let j = 0; j < u - .4; j++) { const p = at(R, j); print(x, p[0], p[1], p[2], .5, j % 2 ? 1 : -1, .62 * clamp((u - j) * 1.4), 1, '8,16,30'); } });
  BM.forEach(([R], i) => { const u = BU(i)(t), p = at(R, u), d = i ? 1.0 : 1.12, go = E(t, 15.6 + hsh(i) * 1.4, 17.4 + hsh(i) * 1.2); topMan(x, p[0], p[1], p[2], d, .25 + .75 * go, t * 5.4 + i * 2, 0, 0, i ? BCo[i % 4] : BC); });
  const r = E(t, 12.6, 18.9); Btide(x, t, 0, 300 + 480 * r, 1); Btide(x, t, 1, 330 + 500 * r, 2.4); Btide(x, t, 2, 380 + 420 * r, 4); Btide(x, t, 3, 60 + 330 * r, 5.2);
  BM.forEach(([R], i) => { const e = R[R.length - 1]; glint(x, e[0] + 14, e[1] - 14, i ? 34 : 62, tw(t, i * 1.3, 1.1)); }); wind(x, t, 16, 40, -300, 200, 1800, 1900, 320, '190,212,226', .12); } }];
const vB5 = camK([[12.5, 520, 1130, 1.42], [13.6, 520, 1120, 1.3], [16.6, 540, 1010, .96], [19, 545, 990, .87]], .45);

// 6 the ones who stayed
const Bcl = [['white', 0], ['grey', 1], ['blue', 2], ['green', 3]], BX = [-120, 214, 876, 1210], BY = 1660;
const Bflr = plate(2300, 1300, -610, 1500, 1, x => { const r = rng(6); x.fillStyle = vgrad(x, 1560, 2400, [[0, '#3a5064'], [1, '#101e30']]); x.fillRect(-610, 1560, 2300, 1240); for (let j = 0; j < 5; j++) { const y = 1560 + j * j * 26 + j * 44, h = 44 + j * 52; for (let i = 0; i < 14; i++) RR(x, rgbm([40, 58, 76], [74, 96, 114], r()), -610 + i * 190 - (j % 2) * 90, y + 3, 184, h - 5, 8); } x.fillStyle = 'rgba(180,206,224,.09)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(-500 + r() * 2000, 1600 + r() * 480, 60 + 90 * r(), 7 + 9 * r(), 0, 0, 6.3); x.fill(); } RR(x, '#152435', -610, 1528, 2300, 38); RR(x, '#5d7588', -610, 1528, 2300, 8); });
const Bpull = t => Math.sin(t * 1.5) * .6 + Math.sin(t * 3.7) * .25;
const Brp = t => { const p = Bpull(t) * 12, P = []; for (let X = -500; X <= 1600; X += 30) { const d = (X - 545) / 120; P.push([X + p, 1224 + 140 * Math.exp(-d * d * 1.5) + 5 * Math.sin(X / 70 + t * 9)]); } return P; };
const B6 = [SKS, { p: .5, fn: (x, t) => sea(x, t * 1.4, -500, 1010, 2100, 640, 1.9, [[40, 68, 90], [9, 22, 38]], 8, 2) }, { fn: (x, t) => { const s = t * .9 % 3 / 3, a = Math.sin(Math.PI * s); for (let i = 0; i < 26; i++) { const q = hsh(i * 3 + Math.floor(t * .3) * 7), k = 330 * a * (.4 + q); OV(x, `rgba(205,226,238,${.34 * a})`, -200 + 1500 * hsh(i * 5), 1530 - k, 4 + 8 * hsh(i)); } } }, Bflr, { fn: (x, t) => {
    // the empty place: only wet stone and two worn prints where someone stood
    [-1, 1].forEach(d => print(x, 545, 1716, -1.57 + d * .1, 1.15, d * 1.6, .55, .5, '6,14,26'));
    ropeP(x, Brp(t), 44, Bpull(t) * 12); for (let i = 0; i < 5; i++) { const f = (t * .8 + i * .37) % 1, X = 470 + i * 38; OV(x, `rgba(190,215,232,${.6 * (1 - f)})`, X, 1400 + 330 * f * f, 4, 8); }
    BX.forEach((X, i) => { const w = Math.sin(t * 1.5 + i * .8) * .5 + Bpull(t), y = BY + (i % 2) * 14; x.save(); x.translate(X, y); x.rotate((X < 545 ? -1 : 1) * .055 + w * .014); x.translate(-X, -y); man(x, X, y, 880 - (i % 2) * 24, 1, Bcl[i][0], { sway: 0, la: [.3, .56], ra: [.3, .56], nod: .1 }, STL, { back: 1, sk: .1 }); x.restore(); });
    rainB(x, t, 170, -500, 100, 2100, 1900, -.34, '185,210,230', .34); wind(x, t, 14, 9, -400, 500, 1900, 1100, -900, '190,212,228', .14); } }];
const vB6 = camK([[18.2, 700, 1120, .9], [21.4, 640, 1130, .97], [23, 560, 1170, 1.13], [24.9, 545, 1190, 1.24]], .4);
// 6b the hands
const Bskn = [['#c98f61', '#d9a573', '#8a553a'], ['#b57c52', '#c99263', '#7a4830']], Bwet = ['#8e9bb0', '#5d6981'], Bwet2 = ['#7f8794', '#535a68'];
const B6fl = plate(2100, 1300, -500, 1480, .9, x => { const r = rng(4); x.fillStyle = '#14233a'; x.fillRect(-500, 1520, 2100, 1260); for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) RR(x, rgbm([34, 50, 68], [60, 80, 98], r()), -500 + i * 330 - (j % 2) * 150, 1540 + j * 190, 322, 182, 14); [-1, 1].forEach(d => print(x, 540, 1700, -1.57 + d * .1, 1.7, d * 1.5, .7, .55, '6,14,26')); }, 3);
const B6b = [SKS, { p: .6, fn: (x, t) => { sea(x, t * 1.4, -500, 900, 2100, 1100, 1.7, [[34, 58, 80], [7, 18, 32]], 8, 1); x.fillStyle = 'rgba(5,12,24,.35)'; x.fillRect(-900, 0, 3000, 2600); } }, B6fl, { fn: (x, t) => { const p = Bpull(t * 1.15) * 13, j = 3 * Math.sin(t * 27), P = []; for (let X = -500; X <= 1600; X += 30) P.push([X + p, 1050 + 62 * Math.exp(-Math.pow((X - 540) / 260, 2)) + 5 * Math.sin(X / 60 + t * 10)]); ropeP(x, P, 96, p);
    // strands giving way on the bare stretch
    [[470, -1, .9], [540, 1, 1], [600, -1, .7], [655, 1, .8]].forEach(([X, d, l], i) => { const w = 20 * Math.sin(t * 7 + i * 2); CV(x, '#a28c68', 7, [X + p, 1105 + d * 34], [X + p + 24 * d, 1105 + d * 84 * l], [X + p + 50 + w, 1105 + d * 112 * l + 10]); });
    for (let i = 0; i < 8; i++) { const f = (t * 1.1 + hsh(i) * 3) % 1; OV(x, `rgba(195,218,234,${.75 * (1 - f)})`, 420 + i * 34 + p, 1160 + 620 * f * f, 5, 11); }
    grip(x, 170 + p, 1056 + j, 1.5, -1, .16, Bwet, Bskn[0]); grip(x, 910 + p, 1056 - j, 1.5, 1, .16, Bwet2, Bskn[1]);
    [[150, 0], [900, 1]].forEach(([X, k]) => { for (let i = 0; i < 6; i++) { const f = (t * 1.4 + hsh(i + k * 9)) % 1; OV(x, `rgba(205,226,240,${.6 * (1 - f)})`, X + (hsh(i * 3 + k) - .5) * 180 + p, 1130 + 380 * f * f, 4, 9); } }); rainB(x, t, 120, -400, 100, 1900, 1900, -.34, '185,210,230', .36); } }];
const vB6b = camK([[21, 540, 1200, .96], [23.2, 540, 1170, 1.08]], .3);

// 7 the road goes under
const BST = [[520, 1560, 1.0], [664, 1428, .74], [748, 1324, .55], [784, 1242, .41], [798, 1178, .3], [804, 1130, .22], [808, 1094, .16]], Bgo = i => 24.75 + i * .44;
const Bcoin = (x, t, T, X, Y, vx, g0) => { const u = t - T; if (u < 0) return; const f = Math.min(u, .62), y = Y + 60 * f + 1350 * f * f, X1 = X + vx * f; if (u < .62) coinF(x, X1, y, 25, u * 9, .35 + .5 * Math.abs(Math.cos(u * 13))); else { coinF(x, X1, y, 25, .1, .42); ringW(x, X1, y, 130 * (u - .62), .5 * (1 - E(u, .62, 1.6)), .32, '200,224,238', 5); } };
const B7 = [SKS, { fn: (x, t) => { sea(x, t, -500, 1080, 2100, 1300, .8, [[36, 62, 84], [10, 25, 42]], 10, 3); tower(x, 812, 1096, .56, 0); BST.map((q, i) => [q, i]).reverse().forEach(([q, i]) => { const k = E(t, Bgo(i), Bgo(i) + .7), dy = 66 * q[2] * k, a = 1 - E(t, Bgo(i) + .3, Bgo(i) + .85); if (a > 0) { x.save(); x.globalAlpha = a; stone(x, q[0], q[1] + dy, q[2], i); x.restore(); } const w = Math.sin(t * 2 + i) * 6; if (k > 0) { ringW(x, q[0], q[1] + 16 * q[2], (120 + 200 * k) * q[2], .6 * Math.sin(Math.PI * clamp(seg(t, Bgo(i), Bgo(i) + 1.3))), .24, '210,230,242', 6 * q[2] + 2); } else LN(x, 'rgba(205,226,238,.4)', 5 * q[2] + 1, [[q[0] - 200 * q[2], q[1] + 40 * q[2] + w * q[2]], [q[0], q[1] + 66 * q[2] + w * q[2]], [q[0] + 200 * q[2], q[1] + 38 * q[2] + w * q[2]]]); }); } },
  { fn: (x, t) => { // a spit of sand and the water taking the prints
    const Y = X => 1745 + 26 * Math.sin(X / 150) + (X > 250 ? (X - 250) * (X - 250) * .0009 : 0); SM(x, '#26384b', [[-560, 1690], [-200, 1700], [160, 1720], [430, 1790], [640, 1960], [700, 2200], [600, 2700], [-560, 2700]], { 0: 1, 6: 1, 7: 1 }); SM(x, 'rgba(140,166,184,.16)', [[-560, 1696], [-200, 1706], [150, 1728], [420, 1800], [300, 1830], [-560, 1790]], { 0: 1, 5: 1 });
    const R = [[-60, 2010], [60, 1960], [170, 1985], [285, 1925], [400, 1950], [500, 1890]], wv = 760 - 560 * E(t, 25.0, 27.6); R.forEach(([X, y], i) => print(x, X, y, -.25, .95, i % 2 ? 1 : -1, .7 * (1 - clamp((X - wv + 40) / 110)), .55, '6,14,26'));
    const F = []; for (let i = 0; i <= 72; i++) { const y = 1700 + i * 15.5; F.push([wv - i * 2 + 62 * Math.sin(i * .1 + t * 1.3) + 26 * Math.sin(i * .23 - t * 1.7) + 9 * Math.sin(i * .55 + t * 2.4), y]); } PG(x, vgrad(x, 1700, 1900, [[0, 'rgba(12,32,52,0)'], [1, 'rgba(12,32,52,.74)']]), [...F, [1700, 2816], [1700, 1700]]); LN(x, vgrad(x, 1700, 1860, [[0, 'rgba(212,231,242,0)'], [1, 'rgba(212,231,242,.6)']]), 11, F); LN(x, vgrad(x, 1700, 1860, [[0, 'rgba(212,231,242,0)'], [1, 'rgba(212,231,242,.2)']]), 6, F.map(p => [p[0] + 40, p[1]])); } },
  { fn: (x, t) => { const up = E(t, 24.5, 25.5), sl = E(t, 25.5, 27.6), X = 345, Yf = 1905, sw = Math.sin(t * 2.2); [[24.9, 420, 60], [25.35, 458, 130], [25.7, 406, 20], [26.0, 462, 170], [26.35, 430, 90], [26.6, 470, 210], [26.95, 416, 40], [27.2, 456, 150], [27.5, 440, 100], [27.75, 466, 180]].forEach(q => Bcoin(x, t, q[0], q[1], 1370 + 90 * hsh(q[1]), q[2], 0));
    man(x, X, Yf, 1000, 1, 'sand', { bend: lerp(.3, .03, up) + .008 * sw, nod: lerp(.3, -.1, up), na: [lerp(.7, .2, sl), lerp(1.75, .35, sl)], fa: [lerp(.8, .3, sl), lerp(1.75, .4, sl)] }, STL, { sk: -.3 }); rainB(x, t, 150, -500, 100, 2100, 2200, -.3, '185,210,230', .3); wind(x, t, 12, 5, -400, 500, 1900, 1300, -700, '190,212,228', .13); } }];
const vB7 = camK([[24.3, 500, 1330, .9], [25.6, 520, 1300, .94], [28.4, 590, 1250, 1.06]], .4);
const SH_B = [[12.7, 18.75, B5, vB5], [18.4, 21.7, B6, vB6], [21.35, 23.0, B6b, vB6b], [22.65, 24.85, B6, vB6], [24.5, 28.2, B7, vB7]];
// ===== C8..C11 : the test, the pardon, the way back, his place =====
const CSTONE = [[600, 1650, 1.2], [700, 1520, 1.0], [745, 1415, .8], [780, 1330, .62], [815, 1262, .47], [842, 1206, .36], [858, 1162, .27]];
const Crain = (n, a) => ({ fn: (x, t) => rainB(x, t, n, -400, 200, 1900, 1900, -.16, '190,215,235', typeof a === 'function' ? a(t) : a) });
// 8 ---- chest deep; he opens his hand and the gold goes down. water line at y = 1000
const C8W = 1000, C8o = 28.95, C8wl = (X, t) => C8W + 13 * Math.sin(X / 150 + t * 1.5) + 7 * Math.sin(X / 63 - t * 2.1);
const C8bob = t => 11 * Math.sin(t * 1.5 + 1), C8man = t => ({ x: 350, y: 1700 + C8bob(t), h: 1050, face: 1, pose: { bend: .1 - .05 * E(t, C8o, C8o + .9), nod: .2 - .05 * E(t, C8o, 30), na: [lerp(.62, .72, E(t, C8o, C8o + .7)), .12], fa: [.35, .5], pal: PALC.sand } });
const C8sack = (x, X, Y, s, a, sp) => AT(x, X, Y, s, a, y => { SM(y, '#2c3140', [[-34, -86], [-150, 20], [-140, 150], [0, 196], [140, 150], [150, 20], [34, -86]], { 0: 1, 6: 1 }); SM(y, '#4a5163', [[-28, -76], [-126, 24], [-112, 128], [-34, 150], [-20, 30]], { 0: 1 }); SM(y, '#3c4254', [[-36, -84], [-86, -150 + 16 * sp], [0, -134], [86, -150 - 16 * sp], [36, -84]], { 0: 1, 4: 1 }); LN(y, '#8d7a5c', 13, [[-40, -84], [40, -84]]); [[70, 74], [104, 96], [84, 122], [46, 108], [112, 60]].forEach((q, i) => coinF(y, q[0], q[1], 25, i, .7)); });
const C8deep = [{ fn: (x, t) => { x.fillStyle = vgrad(x, C8W - 40, 2300, [[0, '#1d4158'], [.35, '#0f283c'], [1, '#030812']]); x.beginPath(); x.moveTo(-500, 2700); for (let X = -500; X <= 1600; X += 20) x.lineTo(X, C8wl(X, t)); x.lineTo(1600, 2700); x.fill(); } }];
const C8 = [SKS, { p: .5, fn: (x, t) => { sea(x, t, -500, 890, 2100, 170, .55, [[30, 54, 74], [17, 42, 60]], 5); tower(x, 830, 905, .2, 0); } },
 ...C8deep, { fn: (x, t) => {
  const f = C8man(t), H = handS(f), g = Math.max(0, t - C8o), k = E(t, C8o, C8o + .5);
  // under the surface: same body, colder and darker
  hero(x, { ...f, lit: { amb: [8, 34, 56, .66], key: { side: 1, col: '90,150,180', a: .25 }, rims: [{ side: 1, col: '110,170,200', a: .4, w: .01 }] }, shadow: null });
  const drop = 30 * g + 250 * Math.pow(g, 1.45), sx = H[0] + 20 + 26 * Math.sin(g * 1.7), sy = H[1] + 176 + drop, sa = .05 * Math.sin(t * 2) + .34 * Math.sin(g * 1.15);
  if (g < .7) { x.save(); x.globalAlpha = 1 - E(g, .05, .6); x.lineCap = 'round'; ropeP(x, [[H[0] + 6, H[1]], [H[0] + 14, H[1] + 90 + drop * .6]], 13); x.restore(); }
  for (let i = 0; i < 15; i++) { const b = .12 * i, q = g - b * .8 - .1; if (q <= 0) continue; const cy = H[1] + 200 + 150 * q + 70 * q * q + 40 * hsh(i), cx = H[0] + 40 + (hsh(i + 3) - .4) * 250 * Math.min(1, q) + 28 * Math.sin(q * 2.6 + i); coinF(x, cx, cy, 24 + 9 * hsh(i + 7), Math.sin(q * 2 + i) * .8, .25 + .7 * Math.abs(Math.sin(q * 2.4 + i * 1.7))); }
  C8sack(x, sx, sy, .92, sa, Math.sin(t * 3));
  { const q = g - .35; if (q > 0) neck(x, H[0] + 175 + 30 * Math.sin(q * 2), H[1] + 190 + 120 * q + 60 * q * q, .72, .5 + .7 * Math.sin(q * 1.3)); }
  x.fillStyle = 'rgba(12,34,54,.2)'; x.fillRect(-500, C8W + 10, 2100, 1500);
  for (let i = 0; i < 22; i++) { const u = (t * (.16 + .16 * hsh(i)) + hsh(i * 3)) % 1, X = 150 + 620 * hsh(i * 7) + 14 * Math.sin(t * 3 + i), Y = 1980 - u * 960; x.strokeStyle = `rgba(190,225,240,${.32 * (1 - u) * Math.min(1, u * 6)})`; x.lineWidth = 3; x.beginPath(); x.arc(X, Y, 4 + 9 * hsh(i * 5), 0, 6.3); x.stroke(); }
  // above the surface: the body again, clipped to the air
  x.save(); x.beginPath(); x.moveTo(-500, -400); for (let X = -500; X <= 1600; X += 20) x.lineTo(X, C8wl(X, t)); x.lineTo(1600, -400); x.closePath(); x.clip(); hero(x, { ...f, lit: STL, shadow: null }); x.restore();
  x.beginPath(); for (let X = -500; X <= 1600; X += 16) X === -500 ? x.moveTo(X, C8wl(X, t)) : x.lineTo(X, C8wl(X, t)); x.strokeStyle = 'rgba(190,222,238,.75)'; x.lineWidth = 7; x.stroke(); x.strokeStyle = 'rgba(120,170,196,.25)'; x.lineWidth = 26; x.stroke();
  for (let i = 0; i < 3; i++) { const u = (t * .45 + i / 3) % 1; ringW(x, 370, C8W + 4, 130 + 330 * u, .4 * (1 - u), .1, '200,228,242', 5); } } },
 { fn: (x, t) => { x.save(); x.beginPath(); x.rect(-500, -200, 2100, C8W + 200); x.clip(); rainB(x, t, 150, -400, 100, 1900, 1100, -.16, '190,215,235', .3); x.restore(); for (let i = 0; i < 26; i++) { const u = (t * 1.9 + hsh(i)) % 1, X = -60 + 1200 * hsh(i * 3 + Math.floor(t * 1.9 + hsh(i))); ringW(x, X, C8wl(X, t) + 4, 26 * u, .5 * (1 - u), .22, '210,232,244', 3); } } }];
const Cv8 = camK([[27.9, 480, 1010, 1.06], [28.9, 500, 1090, 1.1], [31, 540, 1310, 1.0]], .4);
// 9 ---- on his knees; the road comes up out of the water
const C9up = (t, i) => E(t, 31.75 + i * .5, 32.95 + i * .5);
const C9road = (x, t, ks, day) => { for (let i = CSTONE.length - 1; i >= 0; i--) { const [X, Y, s] = CSTONE[i], k = ks(t, i); if (k <= 0) continue; x.save(); x.beginPath(); x.rect(X - 260 * s, Y - 200 * s, 520 * s, 200 * s + 52 * s); x.clip(); stone(x, X, Y + (1 - k) * 104 * s, s * 1.06, i); x.restore(); const w = 1 - E(k, .55, 1); ringW(x, X, Y + 46 * s, 205 * s, .22 + .5 * w * k, .2, '205,228,240', 4 + 5 * s); ringW(x, X, Y + 48 * s, (205 + 130 * k) * s, .5 * k * w, .2, '205,228,240', 4); if (k > .4 && k < 1) for (let j = 0; j < 5; j++) LN(x, `rgba(205,228,240,${.6 * w})`, 5 * s, [[X + (-130 + j * 62) * s, Y + 10 * s], [X + (-136 + j * 65) * s, Y + (22 + 26 * hsh(i * 5 + j)) * s]]); } };
const C9man = t => ({ kneel: 1, bend: .22 - .1 * E(t, 34.2, 35.6), nod: .36 - .3 * E(t, 34.2, 35.6), na: [lerp(.98, .72, E(t, 34.4, 35.7)), lerp(2.18, 1.35, E(t, 34.4, 35.7))], fa: [lerp(.9, .6, E(t, 34.4, 35.7)), lerp(2.1, 1.2, E(t, 34.4, 35.7))] });
const C9 = [SKS, { fn: (x, t) => { const lo = E(t, 31.4, 35.4); sea(x, t, -500, 1080, 2100, 760, lerp(1, .32, lo), [[40, 68, 90], [10, 24, 40]], 8, 2); tower(x, 868, 1118, .47, 0); C9road(x, t, C9up);
  x.save(); x.translate(145, 0); // his rock: the wet band grows as the level falls
  SM(x, '#081220', [[-300, 1900], [-260, 1690], [-80, 1640], [220, 1652], [330, 1740], [390, 1950], [380, 2300], [-300, 2300]]); SM(x, '#32475a', [[-300, 1720], [-240, 1652], [-60, 1628], [200, 1640], [300, 1716], [220, 1752], [40, 1730], [-160, 1748]]); SM(x, 'rgba(180,206,222,.2)', [[-160, 1680], [-40, 1644], [140, 1654], [120, 1684], [-40, 1690]]); for (let i = 0; i < 7; i++) LN(x, `rgba(150,184,204,${.28 * lo})`, 6, [[-200 + i * 84, 1762], [-206 + i * 87, 1790 + 90 * lo * (.5 + hsh(i))]]);
  x.restore(); const wy = 1800 + 120 * lo; x.fillStyle = '#0b1c2e'; x.beginPath(); x.moveTo(-500, 2700); for (let X = -500; X <= 1600; X += 20) x.lineTo(X, wy + 240 * E(X, 260, 1100) + lerp(26, 9, lo) * Math.sin(X / 140 + t * 1.6)); x.lineTo(1600, 2700); x.fill(); x.strokeStyle = 'rgba(190,215,230,.4)'; x.lineWidth = 6; x.beginPath(); for (let X = -500; X <= 640; X += 20) { const Y = wy + 240 * E(X, 260, 1100) + lerp(26, 9, lo) * Math.sin(X / 140 + t * 1.6); X === -500 ? x.moveTo(X, Y) : x.lineTo(X, Y); } x.stroke();
  man(x, 205, 1690 + 3 * Math.sin(t * 1.5), 1000, 1, 'sand', C9man(t), STL, { sk: -.3 }); const dr = (t * 1.4) % 1; OV(x, `rgba(200,225,240,${.7 * (1 - dr)})`, 381, 1360 + 300 * dr * dr, 6, 11); } }, Crain(150, t => .3 * (1 - .75 * E(t, 31.6, 35.5)))];
const Cv9 = camK([[30.7, 370, 1330, 1.1], [33, 420, 1310, .98], [35.9, 470, 1275, .93]], .5);
// 10a ---- wet feet, stone after stone
const Cft = [[-560, 34.5], [-140, 35.35], [280, 36.2], [700, 37.05], [1120, 37.9], [1540, 38.75]], CGY = 1450; // stone centre, time of landing
const Cfoot = (t, side) => { for (let i = side; i < Cft.length; i += 2) { const nx = Cft[i + 2]; const st = Cft[i + 1] ? Cft[i + 1][1] + .1 : 99, en = nx ? nx[1] : 99; if (t < st || !nx) return [Cft[i][0], CGY, 0, 1]; if (t < en) { const u = ss((t - st) / (en - st)); return [lerp(Cft[i][0], nx[0], u), CGY - 120 * Math.sin(Math.PI * u), .5 * Math.sin(Math.PI * 2 * u) * (u < .5 ? 1 : .55), 0]; } } };
const C10x = t => glideP(Cft.map(q => [q[1] + .25, q[0], 0, 1]), t, .24)[0];
const Cshoe = (x, X, Y, a, far) => AT(x, X, Y, 1, a, y => { const c = far ? ['#8a5e40', '#241a16'] : ['#bd875c', '#33241c']; SM(y, c[0], [[-46, -230], [-42, -90], [-62, -40], [-54, -12], [96, -12], [104, -34], [44, -70], [22, -100], [30, -230]], { 0: 1, 3: 1, 8: 1 }); RR(y, c[1], -66, -16, 180, 20, 9); LN(y, c[1], 17, [[-30, -74], [30, -66]]); LN(y, c[1], 15, [[40, -14], [58, -60], [84, -14]]); });
const C10a = [SKS, { p: .55, fn: (x, t) => sea(x, t, -900, 700, 4400, 500, .3, [[38, 66, 88], [24, 48, 68]], 5, 4) }, { fn: (x, t) => { sea(x, t, -900, 1190, 4400, 700, .3, [[28, 54, 74], [8, 20, 34]], 6);
  Cft.forEach(([X], i) => { const s = 1.0 + .1 * hsh(i); SM(x, 'rgba(6,16,28,.6)', [[X - 210, CGY + 120], [X - 160, CGY + 170], [X + 150, CGY + 172], [X + 214, CGY + 118], [X, CGY + 70]]); SM(x, '#1c3044', [[X - 196 * s, CGY + 20], [X - 206 * s, CGY + 110], [X - 120, CGY + 150], [X + 120, CGY + 152], [X + 206 * s, CGY + 110], [X + 194 * s, CGY + 16]]); SM(x, '#50687a', [[X - 196 * s, CGY + 12], [X - 140, CGY - 30], [X + 130, CGY - 34], [X + 196 * s, CGY + 8], [X + 120, CGY + 56], [X - 130, CGY + 58]]); SM(x, 'rgba(196,218,232,.26)', [[X - 120, CGY + 4], [X - 40, CGY - 22], [X + 110, CGY - 18], [X + 50, CGY + 8], [X - 60, CGY + 20]]); ringW(x, X, CGY + 146, 230 + 14 * Math.sin(t * 2 + i), .3, .13, '205,228,240', 5); if (t > Cft[i][1]) { const u = (t - Cft[i][1]) / .6; if (u < 1) for (let j = 0; j < 9; j++) { const a = -Math.PI * (.12 + .76 * j / 8); OV(x, `rgba(205,228,240,${.7 * (1 - u)})`, X + 120 * u * Math.cos(a) * 1.7, CGY + 170 * u * Math.sin(a) + 160 * u * u, 6, 7); } } });
  coinF(x, 812, CGY + 14, 46, -.1, .5); coinF(x, 768, CGY + 26, 40, .1, .5); glint(x, 830, CGY - 2, 34, tw(t, 1, 1.6) * .8);
  const bx = C10x(t) + 40, by = 10 * Math.sin((t - 35.35) / .85 * Math.PI * 2), A = Cfoot(t, 0), B = Cfoot(t, 1), hm = CGY - 172 + by, lo = Math.min(A[0], B[0]), hi = Math.max(A[0], B[0]);
  Cshoe(x, B[0], B[1] + 4, B[2], 1);
  const hA = [lerp(bx - 60, lo, .92) - 104, hm + 4], hB = [lerp(bx + 60, hi, .72) + 104, hm - 26], sw = 14 * Math.sin(t * 4);
  Cshoe(x, A[0], A[1] + 12, A[2], 0);
  const gr = vgradX(x, bx - 260, bx + 280, ['#4e5668', '#8c8a86', '#b5ab98', '#d6d8d6']); SM(x, gr, [[bx - 190, -200], [bx - 236, 700], hA, [hA[0] + 60, hm + 14], [lerp(hA[0], hB[0], .5), hm - 14 + sw], [hB[0] - 40, hm + 10], hB, [bx + 212, 700], [bx + 190, -200]], { 0: 1, 2: 1, 6: 1, 8: 1 });
  x.save(); smooth(x, [[bx - 190, -200], [bx - 236, 700], hA, [hA[0] + 60, hm + 14], [lerp(hA[0], hB[0], .5), hm - 14 + sw], [hB[0] - 40, hm + 10], hB, [bx + 212, 700], [bx + 190, -200]], { 0: 1, 2: 1, 6: 1, 8: 1 }); x.clip(); x.fillStyle = vgrad(x, 760, hm + 20, [[0, 'rgba(14,26,44,.1)'], [.5, 'rgba(14,26,44,.42)'], [1, 'rgba(10,20,36,.72)']]); x.fillRect(bx - 700, -300, 1400, 2200); [-.62, -.2, .25, .66].forEach((v, i) => CV(x, 'rgba(20,28,46,.34)', 12, [bx + v * 190, 420], [bx + v * 220, 900], [lerp(hA[0], hB[0], .5 + v * .52), hm + 10])); LN(x, 'rgba(190,220,238,.6)', 9, [[bx + 192, -200], [bx + 210, 700], hB]); x.restore();
  for (let i = 0; i < 6; i++) { const u = (t * 1.5 + hsh(i)) % 1; OV(x, `rgba(205,228,240,${.75 * (1 - u)})`, lerp(hA[0], hB[0], hsh(i * 3 + Math.floor(t * 1.5 + hsh(i)))), hm + 10 + 200 * u * u, 5, 9); } } }, Crain(60, .1)];
const Cv10a = t => cam(C10x(t) + 70 + 30 * Math.sin(t * .8), 1190, 1.0 + .05 * seg(t, 35.4, 38));
// 10b ---- the tower, close now
const C10b = [SKS, { fn: (x, t) => { sea(x, t, -500, 1130, 2100, 760, .25, [[44, 72, 94], [12, 28, 44]], 8, 2); tower(x, 610, 1190, 1.0, 0); [[590, 1262, .62], [560, 1345, .82], [530, 1452, 1.06], [500, 1592, 1.36], [470, 1780, 1.75]].forEach((q, i) => { stone(x, ...q, i); ringW(x, q[0], q[1] + 44 * q[2], 208 * q[2], .22, .2, '205,228,240', 5); });
  const k = seg(t, 37.5, 39.6), X = lerp(500, 540, k), Y = lerp(1608, 1470, k), h = lerp(760, 590, k), b = Math.abs(Math.sin((t - 37.5) * 3.7)); man(x, X + 7 * Math.sin((t - 37.5) * 3.7), Y - 12 * b, h, 1, 'sand', { la: [.16 + .1 * Math.sin((t - 37.5) * 3.7), .14], ra: [.16 - .1 * Math.sin((t - 37.5) * 3.7), .14] }, STL, { back: 1, sh: 0 }); } }, Crain(40, .08)];
const Cv10b = camK([[37.6, 540, 1230, 1.02], [39.6, 550, 1130, 1.16]], .4);
function Chand(x, t, wx, wy, d, op, ink) { x.save(); x.translate(wx, wy); x.rotate(d * lerp(-.12, .1, op)); x.scale(d * 1.42, 1.42); x.lineCap = x.lineJoin = 'round';
  // drawn with the thumb on the right (+x): little finger is on the left
  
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
// 11a ---- his hand comes back to the rope. palm side: the fingers fold over the rope
const CRY = 1000, C11g = t => E(t, 40.55, 41.15), Crp = (X, t) => CRY + (1 - .75 * C11g(t)) * 74 * Math.exp(-Math.pow((X - 540) / 230, 2)) + 7 * Math.sin(X / 210 + t * 1.4);
const Cgrip = (x, t, X, Y, d, op) => { x.save(); Chand(x, t, X, Y, d, op, 0); x.restore(); };
const Cfold = (x, t, X, Y, d, op) => { const k = E(1 - op, .35, .95); if (k <= 0) return; x.save(); x.beginPath(); x.rect(X - 200, Y - 420, 400, 80 + 330 * k); x.clip(); Chand(x, t, X, Y, d, op, 0); x.restore(); };
const C11a = [SKD, { p: .5, fn: (x, t) => sea(x, t, -500, 1010, 2100, 900, .14, [[118, 144, 158], [60, 86, 106]], 7, 1) }, { fn: (x, t) => { x.fillStyle = 'rgba(30,48,66,.28)'; x.fillRect(-500, -400, 2100, 3200); const y0 = X => Crp(X, t), L = [-20, y0(-20) + 262 + 5 * Math.sin(t * 1.2)], R = [1100, y0(1100) + 262 + 5 * Math.sin(t * 1.1 + 2)], u = ss(seg(t, 39.5, 40.5)), M = [540 + 26 * (1 - u), lerp(1960, y0(540) + 262, u)], op = 1 - C11g(t);
  Cgrip(x, t, ...L, 1, 0); Cgrip(x, t, ...R, -1, 0); Cgrip(x, t, ...M, 1, op); const P = []; for (let X = -400; X <= 1500; X += 30) P.push([X, y0(X)]); ropeP(x, P, 58, 0); Cfold(x, t, ...L, 1, 0); Cfold(x, t, ...R, -1, 0); Cfold(x, t, ...M, 1, op); } }];
const Cv11a = camK([[39.2, 540, 1010, .94], [40.6, 540, 1040, 1.04], [42.2, 540, 1040, 1.13]], .4);
// 11b ---- the row is whole
const CROW = [[-850, 'blue'], [-510, 'white'], [-170, 'grey'], [540 - 370, null], [540, 'sand'], [880, 'white'], [1220, 'blue'], [1560, 'grey']].filter(q => q[1]).map(q => q);
const C11b = [SKD, { p: .7, fn: (x, t) => { sea(x, t, -900, 1060, 3000, 520, .16, [[126, 152, 166], [74, 102, 122]], 8, 1); } }, { fn: (x, t) => {
  x.fillStyle = vgrad(x, 1420, 2300, [[0, '#7b909c'], [1, '#2f4456']]); x.fillRect(-1100, 1430, 3300, 1300); RR(x, '#93a7b1', -1100, 1418, 3300, 26); for (let j = 0; j < 5; j++) for (let i = 0; i < 18; i++) { const h = 60 + j * 34, y = 1448 + j * 46 + j * j * 17; RR(x, `rgba(${hsh(i * 7 + j) < .5 ? '40,62,80' : '190,206,214'},.13)`, -1100 + i * 190 - (j % 2) * 90, y, 182, h - 6, 5); }
  for (let i = 0; i < 6; i++) SM(x, 'rgba(200,216,224,.2)', [[-700 + i * 420, 1660 + 90 * hsh(i)], [-560 + i * 420, 1640 + 90 * hsh(i)], [-430 + i * 420, 1664 + 90 * hsh(i)], [-560 + i * 420, 1688 + 90 * hsh(i)]]);
  const MX = [-480, -140, 200, 540, 880, 1220, 1560], PL = ['green', 'white', 'grey', 'sand', 'blue', 'green', 'white'], br = i => 4 * Math.sin(t * 1.25 + i * .8), RYb = 1540 - .515 * 760, P = []; for (let X = -1000; X <= 2100; X += 30) P.push([X, RYb + 5 * Math.sin(X / 160 + t * 1.2) + 118 * (1 - E(t, 41.5, 42.5)) * Math.exp(-Math.pow((X - 540) / 118, 2) * 1.4)]); ropeP(x, P, 34); [-1, 1].forEach(d => print(x, 540, 1580, -1.57, .95, d * 1.3, .5, .42, '30,46,62')); const wu = ss(seg(t, 38.9, 41.9)), wk = Math.sin(Math.min(t, 41.9) * 6.6) * Math.min(1, 1.6 * (1 - wu));
  [0, 1, 2, 4, 5, 6, 3].forEach(i => { let X = MX[i], Y = 1540, h = 760 + br(i) * .7; const w = .02 * Math.sin(t * 1.1 + i * 1.3); if (i === 3) { h = lerp(1420, h, wu); Y = lerp(2330, 1540, wu) + 7 * Math.abs(wk); X += 12 * wk * (1.4 - wu); } const r = i === 3 ? E(t, 41.2, 42.3) : 1; man(x, X, Y, h, 1, PL[i], { la: [lerp(.14 + .1 * wk, .4 + w, r), .28 * r + .08], ra: [lerp(.14 - .1 * wk, .4 - w, r), .28 * r + .08] }, STL2, { back: 1, sk: -.35 }); }); } }];
const Cv11b = camK([[39.2, 540, 1330, .92], [41.8, 540, 1190, 1.06], [44.6, 540, 1170, .9], [47, 540, 1180, .84]], .6);
const SH_C = [[27.9, 31.05, C8, Cv8], [30.7, 35.95, C9, Cv9], [35.55, 38.0, C10a, Cv10a], [37.65, 39.6, C10b, Cv10b], [39.2, 47, C11b, Cv11b]];
const SHOTS = [...SH_A, ...SH_B, ...SH_C];
const GV = t => lerp(.08, .95, seg(t, 8.7, 30)) - .85 * E(t, 31, 38.5), GA = t => E(t, 8.9, 9.4) * (1 - E(t, 38.8, 39.4));
EMFIX(SHOTS); const GRADES = [...GR, (g, t) => gauge(g, GV(t), GA(t))];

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
