// 1,171 paper slips, one per row of the import, rearranged by scrolling.
(() => {
  const TOTAL = 1171, KEPT = 468, DEVICES = [['Desktops', 69], ['Laptops', 59], ['Printers', 32], ['Tablets', 2]];
  const SERVICES = [['Traefik', 'reverse proxy'], ['Frappe HR / ERPNext', 'self-built image'], ['Snipe-IT', 'asset register'], ['Raven', 'team chat'],
    ['Asset intake', 'tablet page'], ['Projects', 'IT task tracker'], ['Homepage', 'health dashboard'], ['MariaDB, Redis', 'data and jobs']];
  const FINDINGS = 35;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const glyph = new Path2D(document.getElementById('yasha').getAttribute('d'));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = t => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;

  let seed = 1171;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const J = Array.from({ length: TOTAL }, () => [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1, rnd()]);
  const ORDER = shuffle(Array.from({ length: TOTAL }, (_, i) => i));
  const FOUND = new Set(shuffle(Array.from({ length: KEPT }, (_, i) => i)).slice(0, FINDINGS));

  // Cut the two characters into exactly TOTAL horizontal slips.
  function cutGlyph(x, y, w) {
    const h = w / 2, c = document.createElement('canvas'), R = 1200;
    c.width = R; c.height = R / 2;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.scale(R / 200, R / 200); g.fill(glyph);
    const px = g.getImageData(0, 0, R, R / 2).data;
    const cut = pitch => {
      const out = [];
      for (let yy = pitch / 2; yy < R / 2; yy += pitch) {
        let start = -1; const row = Math.floor(yy) * R;
        for (let xx = 0; xx <= R; xx++) {
          const on = xx < R && px[(row + xx) * 4 + 3] > 127;
          if (on && start < 0) start = xx;
          if (!on && start >= 0) {
            const run = xx - start, n = Math.max(1, Math.round(run / (pitch * 3)));
            if (run > 2) for (let k = 0; k < n; k++) out.push([start + run * (k + .5) / n, yy, run / n]);
            start = -1;
          }
        }
      }
      return out;
    };
    let lo = 4, hi = 30;
    for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; cut(m).length >= TOTAL ? lo = m : hi = m; }
    const cells = cut(lo), s = w / R, th = lo * s;
    while (cells.length > TOTAL) { let k = 0; cells.forEach((q, i) => { if (q[2] < cells[k][2]) k = i; }); cells.splice(k, 1); }
    while (cells.length < TOTAL) cells.push(cells[cells.length - 1].slice());
    return cells.map(q => [x + q[0] * s, y + q[1] * s, Math.max(1.5, q[2] * s - Math.max(1, th * .16)), th * .74]);
  }

  // A slip in a layout: x, y, width, height, rotation, opacity, tone (0 pale, 1 mid, 2 strong)
  const layouts = {
    name(W, H, b, wide) {
      const w = wide ? Math.min(W * .84, (H - 250) * 2) : W * .92;
      const cells = cutGlyph(wide ? W - w - W * .02 : W * .04, wide ? H * .07 : H * .16, w);
      return ORDER.map(k => { const c = cells[k]; return [c[0], c[1], c[2], c[3], 0, 1, 1.25 + J[k][0] * .55]; });
    },
    grid(b) {
      const cols = 18, rows = 26, cw = b.w / cols, ch = b.h / rows;
      return i => [b.x + cw * (i % cols + .5), b.y + ch * (Math.floor(i / cols) + .5), cw * .78, ch * .5];
    },
    mess(W, H, b) {
      const at = layouts.grid(b);
      return J.map((j, i) => { const [x, y, w, h] = at(i % KEPT), d = i < KEPT ? .25 : 1;
        return [x + j[0] * w * .62 * d, y + j[1] * h * 1.5 * d, w, h, j[2] * .34 * d, 1, i < KEPT ? 1.7 : .55 + j[3] * .7]; });
    },
    clean(W, H, b) {
      const at = layouts.grid(b);
      return J.map((j, i) => { const [x, y, w, h] = at(i % KEPT);
        return i < KEPT ? [x, y, w, h, 0, 1, 1.8] : [x + j[0] * 90, H + 40 + j[3] * H * .5, w, h, j[2] * 5, 1, .4]; });
    },
    devices(W, H, b) {
      const base = layouts.clean(W, H, b), per = 5, gap = b.w * .035, colw = (b.w - gap * 3) / 4, cw = colw / per, ch = Math.min(cw * .74, (b.h - 60) / 14);
      const labels = []; let i = 0;
      DEVICES.forEach(([name, n], c) => {
        const x0 = b.x + c * (colw + gap);
        for (let k = 0; k < n; k++, i++) base[i] = [x0 + cw * (k % per + .5), b.y + b.h - 58 - ch * (Math.floor(k / per) + .5), cw * .8, ch * .7, 0, 1, 1.9 - c * .25];
        labels.push([x0, b.y + b.h - 28, String(n), 'num'], [x0, b.y + b.h - 4, name, 'small']);
      });
      for (; i < KEPT; i++) { const q = base[i]; base[i] = [q[0], q[1] - 40, q[2], q[3], 0, 0, 1]; }
      for (i = KEPT; i < TOTAL; i++) base[i][5] = 0;
      return Object.assign(base, { labels });
    },
    server(W, H, b) {
      const base = layouts.clean(W, H, b), labels = []; let i = 0;
      const ring = (x, y, w, h, nx, ny, t, tone) => {
        const sx = w / nx, sy = (h - t * 2) / ny;
        for (let k = 0; k < nx; k++) { base[i++] = [x + sx * (k + .5), y + t / 2, sx * .82, t * .8, 0, 1, tone]; base[i++] = [x + sx * (k + .5), y + h - t / 2, sx * .82, t * .8, 0, 1, tone]; }
        for (let k = 0; k < ny; k++) { base[i++] = [x + t / 2, y + t + sy * (k + .5), t * .8, sy * .82, 0, 1, tone]; base[i++] = [x + w - t / 2, y + t + sy * (k + .5), t * .8, sy * .82, 0, 1, tone]; }
      };
      const t = clamp(b.w / 80, 4, 8), pad = b.w * .045, bw = (b.w - pad * 3) / 2, bh = (b.h - pad * 5) / 4;
      ring(b.x, b.y, b.w, b.h, 24, 18, t, 1.1);
      SERVICES.forEach(([name, what], s) => {
        const x = b.x + pad + (s % 2) * (bw + pad), y = b.y + pad + Math.floor(s / 2) * (bh + pad);
        ring(x, y, bw, bh, 18, 6, t, 2);
        if (bh < 52) labels.push([x + t * 2.4, y + bh / 2 + 4, name, 'name']);
        else labels.push([x + t * 2.4, y + bh / 2 - 2, name, 'name'], [x + t * 2.4, y + bh / 2 + 17, what, 'small']);
      });
      for (i = KEPT; i < TOTAL; i++) base[i][5] = 0;
      return Object.assign(base, { labels });
    },
    audit(W, H, b) {
      const at = layouts.grid(b), base = layouts.clean(W, H, b);
      for (let i = 0; i < KEPT; i++) { const [x, y, w, h] = at(i), j = J[i];
        base[i] = FOUND.has(i) ? [x + j[0] * 4, y + j[1] * 4, w * 1.35, h * 1.9, j[2] * .3, 1, 2.3] : [x, y, w, h, 0, .5, .35]; }
      for (let i = KEPT; i < TOTAL; i++) base[i][5] = 0;
      return base;
    },
    pile(W, H) {
      return J.map((j, i) => [W * (.5 + j[0] * .52), H - 6 - j[3] * j[3] * 90 * (1 - Math.abs(j[0]) * .6), clamp(W / 60, 12, 24), clamp(W / 200, 4, 7), j[2] * .7, 1, 1 + j[1] * .6]);
    },
    back(W, H, b, wide) {
      const w = wide ? W * .5 : W * .9, cells = cutGlyph(wide ? W * .47 : W * .05, wide ? (H - w / 2) / 2 : H * .05, w);
      return ORDER.map(k => { const c = cells[k]; return [c[0], c[1], c[2], c[3], 0, 1, 1.25 + J[k][0] * .55]; });
    }
  };

  class Field {
    constructor(canvas, names, progress) {
      Object.assign(this, { canvas, names, progress, g: canvas.getContext('2d'), s: null, mouse: null, push: 0 });
      this.resize();
      new ResizeObserver(() => { this.resize(); wake(); }).observe(canvas);
    }
    resize() {
      const W = this.canvas.clientWidth, H = this.canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
      this.canvas.width = W * d; this.canvas.height = H * d; this.d = d; this.W = W; this.H = H;
      const wide = W > 820; this.wide = wide;
      const b = wide ? { w: Math.min(W * .47, H * .84), h: H * .74 } : { w: W - 40, h: H * (H < 720 ? .38 : .46) };
      b.x = wide ? W * .95 - b.w : 20; b.y = wide ? H * .14 : H < 720 ? 60 : 76;
      this.L = this.names.map(n => layouts[n](W, H, b, wide));
      this.colours(); this.dirty = true;
    }
    colours() {
      const css = getComputedStyle(document.documentElement);
      this.tones = ['--slip-0', '--slip-1', '--slip-2'].map(n => css.getPropertyValue(n).trim().match(/\w\w/g).map(x => parseInt(x, 16)));
      this.ink = css.getPropertyValue('--hero-ink'); this.soft = css.getPropertyValue('--soft'); this.dirty = true;
    }
    frame() {
      const r = this.canvas.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return false;
      const goal = this.progress();
      const before = this.s;
      if (this.s === null || still.matches) this.s = goal;
      this.s += (goal - this.s) * .14;
      if (Math.abs(goal - this.s) < .0006) this.s = goal;
      const m = this.mouse, wasPush = this.push;
      this.push += ((m ? 1 : 0) - this.push) * .12; if (this.push < .004) this.push = 0;
      if (before !== this.s || this.dirty || wasPush !== this.push || (m && m.moved)) { this.draw(); this.dirty = false; if (m) m.moved = false; }
      return this.s !== goal || (this.push > 0 && this.push < .99) || (m && m.moved);
    }
    draw() {
      const { g, d, W, H, L, tones } = this, k = clamp(Math.floor(this.s), 0, L.length - 1), f = this.s - k, A = L[k], B = L[k + 1] || A;
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
      const q = still.matches ? Math.round(f) : f, m = this.last, R = 120;
      for (let i = TOTAL - 1; i >= 0; i--) {
        const a = A[i], b = B[i]; if (!a[5] && !b[5]) continue;
        const j = J[i], lag = .45 * (.6 * clamp(b[0] / W) + .4 * j[3]), t = smooth(clamp((q - lag) / .55)), far = clamp(Math.hypot(b[0] - a[0], b[1] - a[1]) / 160), arc = Math.sin(Math.PI * t) * far;
        let x = mix(a[0], b[0], t) + arc * j[0] * W * .05, y = mix(a[1], b[1], t) + arc * j[1] * H * .07;
        const o = mix(a[5], b[5], t); if (o < .01) continue;
        if (this.push && m) { const dx = x - m.x, dy = y - m.y, l = Math.hypot(dx, dy) || 1; if (l < R) { const p = (1 - l / R) ** 2 * 34 * this.push; x += dx / l * p; y += dy / l * p; } }
        const w = mix(a[2], b[2], t), h = mix(a[3], b[3], t), rot = mix(a[4], b[4], t) + arc * j[2] * 1.4;
        const c = clamp(mix(a[6], b[6], t), 0, 2), n = Math.min(1, Math.floor(c)), u = c - n, p = tones[n], z = tones[n + 1];
        g.globalAlpha = o; g.fillStyle = `rgb(${mix(p[0], z[0], u) | 0},${mix(p[1], z[1], u) | 0},${mix(p[2], z[2], u) | 0})`;
        if (Math.abs(rot) < .002) g.fillRect(x - w / 2, y - h / 2, w, h);
        else { const cs = Math.cos(rot) * d, sn = Math.sin(rot) * d; g.setTransform(cs, sn, -sn, cs, x * d, y * d); g.fillRect(-w / 2, -h / 2, w, h); g.setTransform(d, 0, 0, d, 0, 0); }
      }
      [[A, clamp(1 - q * 5)], [B, clamp((q - .85) / .15)]].forEach(([Z, o]) => {
        if (!Z.labels || !o || (Z === A && A === B && o < 1)) return;
        g.globalAlpha = o;
        for (const [x, y, s, kind] of Z.labels) {
          g.fillStyle = kind === 'small' ? this.soft : this.ink;
          g.font = kind === 'num' ? `500 ${this.wide ? 34 : 24}px "Shippori Mincho"` : kind === 'name' ? `700 ${this.wide ? 17 : W < 380 ? 11.5 : 12.5}px "Zen Kaku"` : `400 ${this.wide ? 15 : 13}px "Zen Kaku"`;
          g.fillText(s, x, y);
        }
      });
      g.globalAlpha = 1;
    }
  }

  const story = document.getElementById('story'), scenes = [...story.querySelectorAll('.scene')], counter = document.querySelector('[data-count]');
  // Scene n has fully arrived when its section reaches the top of the window.
  const storyAt = () => { let s = 0; for (let i = 1; i < scenes.length; i++) s += clamp(1 - scenes[i].getBoundingClientRect().top / innerHeight); return s; };
  const foot = document.getElementById('contact');
  const footAt = () => clamp((innerHeight - foot.getBoundingClientRect().top) / Math.min(innerHeight, foot.offsetHeight) * 1.25 - .25);

  const copies = scenes.map(s => s.querySelector('.copy'));
  // Text fades between scenes so it never sits on top of moving slips.
  const fade = s => copies.forEach((c, i) => {
    const o = clamp(i ? (s - i + .3) / .22 : 1) * clamp(1 - (s - i - (i ? .06 : 0)) / (i ? .2 : .09));
    if (c.o !== o) { c.o = o; c.style.opacity = o; c.style.visibility = o ? '' : 'hidden'; }
  });

  let raf = 0; const fields = [];
  const tick = () => {
    raf = 0; let busy = false;
    for (const f of fields) busy = f.frame() || busy;
    fade(still.matches ? Math.round(fields[0].s) : fields[0].s);
    const n = String(Math.round(TOTAL - (TOTAL - KEPT) * clamp(((still.matches ? Math.round(fields[0].s) : fields[0].s) - 1.35) / .6)).toLocaleString('en-US'));
    if (counter.textContent !== n) counter.textContent = n;
    if (busy) wake();
  };
  const wake = () => { raf = raf || requestAnimationFrame(tick); };

  const start = () => {
    fields.push(new Field(story.querySelector('canvas'), scenes.map(s => s.dataset.scene), storyAt), new Field(foot.querySelector('canvas'), ['pile', 'back'], footAt));
    addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake);
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { fields.forEach(f => f.colours()); wake(); });
    if (matchMedia('(hover: hover)').matches && !still.matches) fields.forEach(f => {
      const host = f.canvas.closest('.story, footer');
      host.addEventListener('pointermove', e => { const r = f.canvas.getBoundingClientRect(); f.mouse = f.last = { x: e.clientX - r.left, y: e.clientY - r.top, moved: true }; wake(); });
      host.addEventListener('pointerleave', () => { f.mouse = null; wake(); });
    });
    wake();
  };
  Promise.all(['500 20px "Shippori Mincho"', '700 16px "Zen Kaku"', '400 16px "Zen Kaku"'].map(f => document.fonts.load(f))).then(start, start);
})();
