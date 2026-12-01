// Infraestrutura dos gráficos, sem estilo inline (a CSP bloqueia style="").
// 1. data-css="--w:57.86;--x:12" vira element.style.setProperty(...).
// 2. [data-anim] ganha .in ao entrar na tela: é o único movimento de entrada
//    (o dos gráficos). Com prefers-reduced-motion, entra direto no estado final.

export const reduzMovimento = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function aplicaCss(raiz: ParentNode = document): void {
  raiz.querySelectorAll<HTMLElement | SVGElement>('[data-css]').forEach((el) => {
    const decl = el.getAttribute('data-css') ?? '';
    for (const par of decl.split(';')) {
      const i = par.indexOf(':');
      if (i < 0) continue;
      const k = par.slice(0, i).trim();
      const v = par.slice(i + 1).trim();
      if (k.startsWith('--')) el.style.setProperty(k, v);
    }
  });
}

type AoEntrar = (el: HTMLElement) => void;
const ouvintes = new WeakMap<HTMLElement, AoEntrar[]>();

/** Registra uma ação extra para quando o gráfico entrar na tela. */
export function aoEntrar(el: HTMLElement, fn: AoEntrar): void {
  if (el.classList.contains('in')) { fn(el); return; }
  const l = ouvintes.get(el) ?? [];
  l.push(fn);
  ouvintes.set(el, l);
}

function entra(el: HTMLElement) {
  el.classList.add('in');
  (ouvintes.get(el) ?? []).forEach((fn) => fn(el));
  ouvintes.delete(el);
}

export function observaEntradas(): void {
  const alvos = document.querySelectorAll<HTMLElement>('[data-anim]');
  if (reduzMovimento() || !('IntersectionObserver' in window)) {
    alvos.forEach(entra);
    return;
  }
  const io = new IntersectionObserver(
    (es) => es.forEach((e) => {
      if (e.isIntersecting) { entra(e.target as HTMLElement); io.unobserve(e.target); }
    }),
    { threshold: 0.2 },
  );
  alvos.forEach((el) => io.observe(el));
}

/** Grupo de botões exclusivos com aria-pressed. */
export function seletor(grupo: Element | null, aoMudar: (valor: string) => void): void {
  if (!grupo) return;
  const bs = grupo.querySelectorAll<HTMLButtonElement>('button[data-valor]');
  bs.forEach((b) => b.addEventListener('click', () => {
    bs.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    aoMudar(b.dataset.valor ?? '');
  }));
}
