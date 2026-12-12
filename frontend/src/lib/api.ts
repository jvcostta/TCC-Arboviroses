// Cliente de POST /api/analisar (contrato em docs/api.md).
// Caminho relativo, mesma origem. A classe vem pronta da API: o cliente
// nunca recalcula nada com o limiar.

export type Classe = 'Dengue' | 'Chikungunya';
export type Sexo = 'M' | 'F' | 'I';
export type Gestacao = 1 | 2 | 3 | 4 | 5 | 6 | 9;

export interface Pedido {
  sinais: Record<string, 0 | 1>;
  idade: number;
  sexo: Sexo;
  gestacao: Gestacao;
  mes_sintoma: number;
  turnstile_token: string | null;
}

export interface Atribuicao {
  rotulo: string;
  valor: string;
  empurra_para: Classe;
  peso: string;
  natureza: string;
}

export interface Resposta {
  classe: Classe;
  probabilidades: { Dengue: number; Chikungunya: number };
  faixa_incerta: boolean;
  atribuicoes: Atribuicao[];
  explicacao: string;
  origem_explicacao: 'modelo' | 'referencia' | string;
  /** por que a explicação veio do gerador de referência; null quando veio da Groq */
  motivo_referencia?: string | null;
  verificacao: { aprovada: boolean; criterios_falhos: string[] };
}

export type TipoErro = 'validacao' | 'limite' | 'rede' | 'tempo' | 'servidor';

export class ErroAnalise extends Error {
  constructor(
    public readonly tipo: TipoErro,
    mensagem: string,
    public readonly status?: number,
    /** segundos até poder tentar de novo (429 por minuto) */
    public readonly esperar?: number,
  ) {
    super(mensagem);
  }
}

const GESTACOES: readonly number[] = [1, 2, 3, 4, 5, 6, 9];

/** Validação no cliente. A do servidor é a que vale. Devolve a lista de problemas. */
export function validaPedido(p: Pedido, chaves: readonly string[]): string[] {
  const erros: string[] = [];
  const ks = Object.keys(p.sinais);
  if (ks.length !== chaves.length || !chaves.every((k) => p.sinais[k] === 0 || p.sinais[k] === 1)) {
    erros.push('A ficha de sinais está incompleta.');
  }
  if (!Number.isInteger(p.idade) || p.idade < 0 || p.idade > 120) erros.push('Informe a idade em anos inteiros, de 0 a 120.');
  if (!['M', 'F', 'I'].includes(p.sexo)) erros.push('Escolha o sexo.');
  if (!GESTACOES.includes(p.gestacao)) erros.push('Escolha a situação gestacional.');
  if (!Number.isInteger(p.mes_sintoma) || p.mes_sintoma < 1 || p.mes_sintoma > 12) erros.push('Escolha o mês do primeiro sintoma.');
  return erros;
}

async function lerDetalhe(r: Response): Promise<string | null> {
  try {
    const d = (await r.json()) as { detail?: unknown };
    return typeof d.detail === 'string' ? d.detail : null;
  } catch {
    return null;
  }
}

export async function analisar(p: Pedido, sinal?: AbortSignal): Promise<Resposta> {
  let r: Response;
  try {
    r = await fetch('/api/analisar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
      signal: sinal,
      credentials: 'same-origin',
    });
  } catch {
    throw new ErroAnalise('rede', 'Não foi possível falar com o servidor. Confira a conexão e tente de novo.');
  }

  if (r.ok) {
    try {
      return (await r.json()) as Resposta;
    } catch {
      throw new ErroAnalise('servidor', 'A resposta do servidor veio incompleta. Tente de novo.', r.status);
    }
  }

  const detalhe = await lerDetalhe(r);
  if (r.status === 429) {
    const ra = Number(r.headers.get('Retry-After'));
    const esperar = Number.isFinite(ra) && ra > 0 ? Math.ceil(ra) : undefined;
    throw new ErroAnalise('limite', detalhe ?? 'Limite de análises atingido. Tente mais tarde.', 429, esperar);
  }
  if (r.status === 504) {
    throw new ErroAnalise('tempo', detalhe ?? 'Tempo de resposta excedido. Tente novamente.', 504);
  }
  if (r.status === 422 || r.status === 400 || r.status === 413 || r.status === 415) {
    throw new ErroAnalise('validacao', detalhe ?? 'Os dados enviados não foram aceitos.', r.status);
  }
  throw new ErroAnalise('servidor', detalhe ?? 'Erro interno. Tente novamente.', r.status);
}

/**
 * Token do Cloudflare Turnstile. Sem PUBLIC_TURNSTILE_SITE_KEY no build, devolve null
 * (a API só exige o token quando TURNSTILE_SECRET_KEY está configurada).
 * Para ativar: definir PUBLIC_TURNSTILE_SITE_KEY no build E liberar
 * https://challenges.cloudflare.com em script-src e frame-src na CSP da API,
 * o que é uma mudança na API e precisa de aprovação.
 */
export async function tokenTurnstile(): Promise<string | null> {
  const chave = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY as string | undefined;
  if (!chave) return null;
  const w = window as unknown as {
    turnstile?: { execute: (el: string | HTMLElement, o: { sitekey: string }) => Promise<string> | void; getResponse: (el?: string) => string | undefined };
  };
  if (!w.turnstile) return null;
  return w.turnstile.getResponse() ?? null;
}
