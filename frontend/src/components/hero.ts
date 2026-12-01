// Cena do hero: campo de partículas (proporção da base), lente do cursor,
// vírion grande em destaque que gira e o Aedes aegypti orbitando-o.
// Pausa fora da tela; com prefers-reduced-motion desenha uma cena estática.

type Virus = 'dengue' | 'chik';

interface Particula {
  x: number; y: number; z: number; d: boolean; r: number;
  rot: number; vr: number; vx: number; vy: number; n: number;
  s: number; // escala da lente
  f: number; // foco atual (1 = em destaque, valor baixo = esmaecido)
}

type V3 = [number, number, number];

const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

// ---------- geometria ----------

/** Icosaedro unitário: 12 vértices e as 20 faces (triplas de arestas de mesmo comprimento). */
function icosaedro(): { v: V3[]; f: [number, number, number][] } {
  const t = (1 + Math.sqrt(5)) / 2;
  const raw: V3[] = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ];
  const n = Math.hypot(1, t);
  const v = raw.map(([x, y, z]) => [x / n, y / n, z / n] as V3);
  const d2 = (a: V3, b: V3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const aresta = d2(v[0], v[1]);
  const perto = (a: number, b: number) => Math.abs(d2(v[a], v[b]) - aresta) < 1e-6;
  const f: [number, number, number][] = [];
  for (let i = 0; i < 12; i++)
    for (let j = i + 1; j < 12; j++)
      for (let k = j + 1; k < 12; k++)
        if (perto(i, j) && perto(j, k) && perto(i, k)) f.push([i, j, k]);
  return { v, f };
}

/** 80 pontos quase uniformes na esfera (espiral de Fibonacci). */
function esfera(n: number): V3[] {
  const out: V3[] = [];
  const g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) * (2 / n);
    const r = Math.sqrt(1 - y * y);
    out.push([Math.cos(g * i) * r, y, Math.sin(g * i) * r]);
  }
  return out;
}

function gira([x, y, z]: V3, ay: number, ax: number): V3 {
  const c = Math.cos(ay), s = Math.sin(ay);
  const x1 = x * c + z * s, z1 = -x * s + z * c;
  const c2 = Math.cos(ax), s2 = Math.sin(ax);
  return [x1, y * c2 - z1 * s2, y * s2 + z1 * c2];
}

const ICO = icosaedro();
const ESPICULAS = esfera(80);
// 90 posições para os dímeros da proteína E na superfície da dengue
const DIMEROS = esfera(90).map((p, i) => ({ p, giro: (i % 3) * (Math.PI / 3) }));
// arestas do icosaedro, só como sugestão da simetria
const ARESTAS: [number, number][] = (() => {
  const s = new Set<string>();
  const out: [number, number][] = [];
  for (const f of ICO.f)
    for (const [a, b] of [[f[0], f[1]], [f[1], f[2]], [f[0], f[2]]] as [number, number][]) {
      const k = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!s.has(k)) { s.add(k); out.push([a, b]); }
    }
  return out;
})();

interface Ret { x: number; y: number; w: number; h: number; }

// ---------- cena ----------

export function iniciaHero(hero: HTMLElement): void {
  const cv = hero.querySelector<HTMLCanvasElement>('[data-cena]');
  const palco = hero.querySelector<HTMLElement>('[data-palco]');
  if (!cv || !palco) return;
  const cx = cv.getContext('2d');
  if (!cx) return;

  const RM = window.matchMedia('(prefers-reduced-motion: reduce)');
  const propDengue = Number(hero.dataset.propDengue) || 0.5;
  const rotulo: Record<Virus, string> = {
    dengue: hero.dataset.rotuloDengue ?? 'Dengue',
    chik: hero.dataset.rotuloChik ?? 'Chikungunya',
  };

  const col = { dengue: '', chik: '', ink: '', bg: '', card: '' };
  let W = 0, H = 0, T = 0, raf = 0, visivel = true;
  let parts: Particula[] = [];
  let selecionado: Virus = 'dengue';
  const mouse = { x: 0, y: 0, on: false };
  const vir = { x: 0, y: 0, R: 0, ay: 0.6, ax: 0.38, theta: 0.9 };
  // áreas de texto: partículas esmaecem ali para não competir com a leitura
  let evitar: Ret[] = [];
  const dentroDoTexto = (x: number, y: number) =>
    evitar.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h);

  function leCores() {
    const s = getComputedStyle(document.documentElement);
    (Object.keys(col) as (keyof typeof col)[]).forEach((k) => (col[k] = s.getPropertyValue(`--${k}`).trim()));
  }

  function mede() {
    const d = Math.min(2, window.devicePixelRatio || 1);
    W = cv!.clientWidth; H = cv!.clientHeight;
    cv!.width = Math.round(W * d); cv!.height = Math.round(H * d);
    cx!.setTransform(d, 0, 0, d, 0, 0);
    const rh = hero.getBoundingClientRect();
    const rp = palco!.getBoundingClientRect();
    vir.x = rp.left - rh.left + rp.width / 2;
    vir.y = rp.top - rh.top + rp.height / 2;
    vir.R = Math.max(50, Math.min(rp.width * 0.2, rp.height * 0.3, 120));
    const folga = 18;
    evitar = [...hero.querySelectorAll<HTMLElement>('[data-evitar]')].map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - rh.left - folga, y: r.top - rh.top - folga, w: r.width + folga * 2, h: r.height + folga * 2 };
    });
  }

  function semeia() {
    const n = W < 700 ? 30 : Math.min(84, Math.round((W * H) / 16000));
    parts = [];
    for (let i = 0; i < n; i++) {
      const d = Math.random() < propDengue;
      parts.push({
        x: rnd(0, W), y: rnd(0, H), z: rnd(0.35, 1), d,
        r: d ? rnd(9, 15) : rnd(8, 13), rot: rnd(0, TAU), vr: rnd(-0.004, 0.004),
        vx: rnd(-0.18, 0.18), vy: rnd(-0.12, 0.12), n: d ? 12 : 9, s: 1,
        f: alvoFoco(d),
      });
    }
    parts.sort((a, b) => a.z - b.z);
  }

  const alvoFoco = (d: boolean) => ((d ? 'dengue' : 'chik') === selecionado ? 1 : 0.22);

  // ---- partícula pequena (a mesma linguagem do protótipo) ----
  function particula(p: Particula) {
    const c = p.d ? col.dengue : col.chik;
    const r = p.r * p.z * p.s;
    const a = (0.25 + 0.6 * p.z) * p.f;
    cx!.save();
    cx!.translate(p.x, p.y); cx!.rotate(p.rot);
    cx!.strokeStyle = c; cx!.fillStyle = c; cx!.lineWidth = Math.max(1, r * 0.11); cx!.globalAlpha = a;
    for (let k = 0; k < p.n; k++) {
      const t = (k / p.n) * TAU, cs = Math.cos(t), sn = Math.sin(t);
      cx!.beginPath(); cx!.moveTo(cs * r, sn * r); cx!.lineTo(cs * r * 1.38, sn * r * 1.38); cx!.stroke();
      cx!.beginPath(); cx!.arc(cs * r * 1.42, sn * r * 1.42, r * 0.13, 0, TAU); cx!.fill();
    }
    cx!.beginPath(); cx!.arc(0, 0, r, 0, TAU);
    cx!.globalAlpha = a * 0.22; cx!.fill(); cx!.globalAlpha = a; cx!.stroke();
    cx!.beginPath();
    if (p.d) {
      for (let k = 0; k < 6; k++) {
        const t = (k / 6) * TAU, x = Math.cos(t) * r * 0.55, y = Math.sin(t) * r * 0.55;
        if (k) cx!.lineTo(x, y); else cx!.moveTo(x, y);
      }
      cx!.closePath();
    } else cx!.arc(0, 0, r * 0.45, 0, TAU);
    cx!.globalAlpha = a * 0.5; cx!.stroke();
    cx!.restore();
  }

  // ---- vírion grande: dengue (esfera lisa e densa, simetria icosaédrica sugerida) ----
  function virionDengue() {
    const { x: ox, y: oy, R } = vir;
    const c = col.dengue;
    cx!.save();
    cx!.fillStyle = c; cx!.strokeStyle = c;
    // envelope: contorno circular, liso
    cx!.globalAlpha = 0.16; cx!.beginPath(); cx!.arc(ox, oy, R, 0, TAU); cx!.fill();
    cx!.globalAlpha = 0.9; cx!.lineWidth = 1.6; cx!.stroke();
    // arestas do icosaedro inscrito, bem leves, só no hemisfério da frente
    const pv = ICO.v.map((v) => gira(v, vir.ay, vir.ax));
    cx!.lineWidth = 1;
    for (const [a, b] of ARESTAS) {
      const A = pv[a], B = pv[b];
      const z = (A[2] + B[2]) / 2;
      if (z < 0) continue;
      cx!.globalAlpha = 0.1 + 0.18 * z;
      cx!.beginPath(); cx!.moveTo(ox + A[0] * R * 0.97, oy + A[1] * R * 0.97); cx!.lineTo(ox + B[0] * R * 0.97, oy + B[1] * R * 0.97); cx!.stroke();
    }
    // 90 dímeros da proteína E deitados na superfície, em espinha de peixe
    cx!.lineCap = 'round';
    const pts = DIMEROS.map((d) => ({ q: gira(d.p, vir.ay, vir.ax), giro: d.giro })).sort((a, b) => a.q[2] - b.q[2]);
    for (const { q, giro } of pts) {
      if (q[2] < 0.02) continue;
      const z = q[2];
      const x = ox + q[0] * R * 0.93, y = oy + q[1] * R * 0.93;
      // eixo tangente: rotaciona no plano da tela e encurta pela inclinação
      const ang = Math.atan2(q[1], q[0]) + Math.PI / 2 + giro;
      const meio = R * 0.085, enc = 0.35 + 0.65 * z;
      const ux = Math.cos(ang) * meio, uy = Math.sin(ang) * meio * enc;
      const nx = -Math.sin(ang) * R * 0.032, ny = Math.cos(ang) * R * 0.032 * enc;
      cx!.globalAlpha = 0.3 + 0.65 * z;
      cx!.lineWidth = Math.max(1, R * 0.028);
      for (const s of [-1, 1]) {
        cx!.beginPath(); cx!.moveTo(x + nx * s - ux, y + ny * s - uy); cx!.lineTo(x + nx * s + ux, y + ny * s + uy); cx!.stroke();
      }
    }
    cx!.restore();
  }

  // ---- vírion grande: chikungunya (esférico, 80 espículas em trímeros) ----
  function virionChik() {
    const { x: ox, y: oy, R } = vir;
    const c = col.chik;
    cx!.save();
    cx!.fillStyle = c; cx!.strokeStyle = c;
    cx!.globalAlpha = 0.16; cx!.beginPath(); cx!.arc(ox, oy, R, 0, TAU); cx!.fill();
    cx!.globalAlpha = 0.9; cx!.lineWidth = 1.6; cx!.stroke();
    cx!.globalAlpha = 0.35; cx!.lineWidth = 1; cx!.beginPath(); cx!.arc(ox, oy, R * 0.62, 0, TAU); cx!.stroke();
    const pts = ESPICULAS.map((p) => gira(p, vir.ay, vir.ax)).sort((a, b) => a[2] - b[2]);
    for (const p of pts) {
      if (p[2] < -0.15) continue;
      const vis = Math.min(1, (p[2] + 0.15) / 0.6);
      const bx = ox + p[0] * R, by = oy + p[1] * R;
      const tx = ox + p[0] * R * 1.2, ty = oy + p[1] * R * 1.2;
      cx!.globalAlpha = 0.25 + 0.7 * vis;
      cx!.lineWidth = Math.max(1, R * 0.018);
      cx!.beginPath(); cx!.moveTo(bx, by); cx!.lineTo(tx, ty); cx!.stroke();
      // trímero: três lóbulos em torno da ponta
      const rs = R * 0.05 * (0.65 + 0.35 * vis);
      const giro = Math.atan2(p[1], p[0]) + vir.ay;
      for (let k = 0; k < 3; k++) {
        const a = giro + (k * TAU) / 3;
        cx!.beginPath();
        cx!.arc(tx + Math.cos(a) * rs * 0.95, ty + Math.sin(a) * rs * 0.95 * (0.5 + 0.5 * vis), rs, 0, TAU);
        cx!.fill();
      }
    }
    cx!.restore();
  }

  // ---- Aedes aegypti: patas listradas, anéis no abdômen, lira no tórax ----
  function seg(x1: number, y1: number, x2: number, y2: number, w: number) {
    cx!.lineWidth = w; cx!.beginPath(); cx!.moveTo(x1, y1); cx!.lineTo(x2, y2); cx!.stroke();
  }
  function listras(x1: number, y1: number, x2: number, y2: number, k: number) {
    cx!.fillStyle = col.bg;
    for (const t of [0.28, 0.52, 0.76]) {
      cx!.beginPath(); cx!.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 1.25 * k, 0, TAU); cx!.fill();
    }
  }
  function mosquito(x: number, y: number, ang: number, k: number) {
    cx!.save();
    cx!.translate(x, y); cx!.rotate(ang);
    cx!.strokeStyle = col.ink; cx!.fillStyle = col.ink; cx!.lineCap = 'round';
    const bal = Math.sin(T * 0.25) * 1.5;
    const patas = [[6, 8, 24, 30, 30], [0, -2, 26, -8, 42], [-6, -14, 22, -38, 32]];
    for (const s of [1, -1])
      for (const L of patas) {
        const kx = L[1] * k, ky = s * L[2] * k, fx = L[3] * k, fy = s * (L[4] * k + bal);
        cx!.globalAlpha = 0.9;
        seg(L[0] * k, 0, kx, ky, 1.4 * k); seg(kx, ky, fx, fy, 1.1 * k);
        listras(kx, ky, fx, fy, k); cx!.fillStyle = col.ink;
      }
    const bate = Math.sin(T * 1.9);
    for (const s of [1, -1]) {
      cx!.save(); cx!.rotate(s * (0.5 + bate * 0.35));
      cx!.beginPath(); cx!.ellipse(-16 * k, 0, 18 * k, 5.5 * k, 0, 0, TAU);
      cx!.globalAlpha = 0.16; cx!.fill(); cx!.globalAlpha = 0.35; cx!.lineWidth = 0.8; cx!.stroke();
      cx!.restore();
    }
    cx!.globalAlpha = 1;
    // abdômen com anéis
    cx!.beginPath(); cx!.ellipse(-20 * k, 0, 17 * k, 4.6 * k, 0, 0, TAU); cx!.fill();
    cx!.fillStyle = col.bg;
    for (let i = 0; i < 5; i++) cx!.fillRect((-31 + i * 5.2) * k, -4.4 * k, 1.2 * k, 8.8 * k);
    // tórax com a marca em lira
    cx!.fillStyle = col.ink;
    cx!.beginPath(); cx!.ellipse(2 * k, 0, 8 * k, 6 * k, 0, 0, TAU); cx!.fill();
    cx!.strokeStyle = col.bg; cx!.lineWidth = 1 * k;
    cx!.beginPath(); cx!.arc(4 * k, 0, 3.4 * k, 1.9, 4.4); cx!.stroke();
    cx!.beginPath(); cx!.arc(0, 0, 3.4 * k, -1.2, 1.2); cx!.stroke();
    // cabeça, probóscide e antenas
    cx!.strokeStyle = col.ink; cx!.fillStyle = col.ink;
    cx!.beginPath(); cx!.arc(12.5 * k, 0, 4.2 * k, 0, TAU); cx!.fill();
    seg(16 * k, 0, 36 * k, 0, 1.2 * k);
    seg(15 * k, -1.5 * k, 24 * k, -6 * k, 0.9 * k); seg(15 * k, 1.5 * k, 24 * k, 6 * k, 0.9 * k);
    cx!.restore();
  }

  /** Órbita inclinada em torno do vírion; z < 0 passa por trás. */
  function orbita() {
    const Ro = vir.R * 2.1;
    const th = vir.theta;
    const x = vir.x + Math.cos(th) * Ro;
    const y = vir.y + Math.sin(th) * Ro * 0.3 - Math.cos(th) * Ro * 0.12;
    const z = Math.sin(th);
    const dx = -Math.sin(th) * Ro, dy = Math.cos(th) * Ro * 0.3 + Math.sin(th) * Ro * 0.12;
    const k = Math.max(0.95, Math.min(1.6, vir.R / 75)) * (0.85 + 0.15 * z);
    return { x, y, z, ang: Math.atan2(dy, dx), k };
  }

  function quadro() {
    T += 1;
    cx!.clearRect(0, 0, W, H);
    const animar = !RM.matches;

    // campo de partículas e lente
    let perto: Particula | null = null, pd = 1e9;
    const RL = Math.min(190, W * 0.22);
    if (mouse.on) {
      cx!.save(); cx!.strokeStyle = col.ink; cx!.globalAlpha = 0.18; cx!.lineWidth = 1; cx!.setLineDash([3, 6]);
      cx!.beginPath(); cx!.arc(mouse.x, mouse.y, RL, 0, TAU); cx!.stroke(); cx!.restore();
    }
    for (const p of parts) {
      if (animar) { p.x += p.vx * p.z; p.y += p.vy * p.z; p.rot += p.vr; }
      let alvo = 1;
      if (mouse.on) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < RL && d > 1) {
          const f = 1 - d / RL;
          if (animar) { p.x += (dx / d) * f * 1.4; p.y += (dy / d) * f * 1.4; }
          alvo = 1 + f * 1.1;
          if (d < pd && p.z > 0.5 && !dentroDoTexto(p.x, p.y)) { pd = d; perto = p; }
        }
      }
      p.s += (alvo - p.s) * (animar ? 0.08 : 1);
      const alvoF = alvoFoco(p.d) * (dentroDoTexto(p.x, p.y) ? 0.12 : 1);
      p.f += (alvoF - p.f) * (animar ? 0.08 : 1);
      const m = 40;
      if (p.x < -m) p.x = W + m; if (p.x > W + m) p.x = -m;
      if (p.y < -m) p.y = H + m; if (p.y > H + m) p.y = -m;
      particula(p);
    }

    // vírion em destaque com o mosquito em órbita
    if (animar) { vir.ay += 0.004; vir.theta += 0.0075; }
    const mo = orbita();
    if (mo.z < 0) mosquito(mo.x, mo.y, mo.ang, mo.k);
    if (selecionado === 'dengue') virionDengue(); else virionChik();
    if (mo.z >= 0) mosquito(mo.x, mo.y, mo.ang, mo.k);

    // rótulo da partícula mais próxima
    if (perto) {
      const p = perto as Particula;
      const txt = rotulo[p.d ? 'dengue' : 'chik'];
      cx!.save();
      cx!.font = '600 13px "Bricolage Grotesque Variable", system-ui, sans-serif';
      const tw = cx!.measureText(txt).width;
      const lx = p.x + p.r * p.z * p.s * 1.6 + 10, ly = p.y - 6;
      cx!.fillStyle = col.bg; cx!.globalAlpha = 0.9; cx!.fillRect(lx - 6, ly - 15, tw + 12, 22);
      cx!.globalAlpha = 1; cx!.fillStyle = p.d ? col.dengue : col.chik; cx!.fillText(txt, lx, ly);
      cx!.restore();
    }

    if (visivel && animar) raf = requestAnimationFrame(quadro);
  }

  function reinicia() {
    leCores(); mede(); semeia();
    cancelAnimationFrame(raf);
    if (RM.matches) { T = 40; quadro(); } else raf = requestAnimationFrame(quadro);
  }
  const redesenhaSeParado = () => { if (RM.matches || !visivel) quadro(); };

  // seletor Dengue / Chikungunya
  const botoes = hero.querySelectorAll<HTMLButtonElement>('[data-virus]');
  const fichas = hero.querySelectorAll<HTMLElement>('[data-ficha]');
  botoes.forEach((b) =>
    b.addEventListener('click', () => {
      selecionado = b.dataset.virus as Virus;
      botoes.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      fichas.forEach((f) => (f.hidden = f.dataset.ficha !== selecionado));
      redesenhaSeParado();
    }),
  );

  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = cv.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true;
    if (RM.matches) quadro();
  });
  hero.addEventListener('pointerleave', () => { mouse.on = false; if (RM.matches) quadro(); });

  new IntersectionObserver((es) => {
    visivel = es[0].isIntersecting;
    if (visivel && !RM.matches) { cancelAnimationFrame(raf); raf = requestAnimationFrame(quadro); }
  }).observe(hero);

  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(reinicia, 150); });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { leCores(); redesenhaSeParado(); });
  RM.addEventListener('change', reinicia);

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(reinicia);
}
