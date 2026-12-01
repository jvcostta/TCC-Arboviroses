// Formatação pt-BR: vírgula decimal, ponto de milhar.
// Nunca arredonda "para cima" por conta própria: o número chega pronto de
// src/data/resultados.ts e aqui só muda a forma de escrever.

const cacheNum = new Map<number, Intl.NumberFormat>();
function fmt(casas: number): Intl.NumberFormat {
  let f = cacheNum.get(casas);
  if (!f) {
    f = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
    cacheNum.set(casas, f);
  }
  return f;
}

/** Inteiro com ponto de milhar: 3351895 → "3.351.895". */
export const inteiro = (n: number): string => fmt(0).format(n);

/** Decimal com casas fixas: (0.7392, 4) → "0,7392". */
export const decimal = (n: number, casas = 2): string => fmt(casas).format(n);

/** Porcentagem já em pontos percentuais: 59.46 → "59,46%". */
export const pct = (pontos: number, casas = 2): string => `${fmt(casas).format(pontos)}%`;

/** Fração de 0 a 1 como porcentagem: 0.5946 → "59,46%". Usa o arredondamento padrão. */
export const pctDeFracao = (fracao: number, casas = 2): string => pct(fracao * 100, casas);
