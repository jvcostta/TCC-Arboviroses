// Ficha do /testar ligada a POST /api/analisar.
// Regras: a classe vem da API (nunca recalculada); todo texto da API entra com
// textContent; nada é armazenado; sem estilo inline (valores via setProperty).

import { analisar, validaPedido, tokenTurnstile, ErroAnalise, type Pedido, type Resposta, type Sexo, type Gestacao } from '../../lib/api';
import { todasAsChaves, exemplo } from '../../data/sinais';
import { pct } from '../../lib/formato';

const reduz = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, texto?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

const LIMIAR = 0.56; // só para posicionar a marca na barra e a nota; a classe vem da API
const ETAPAS = ['Classificando o caso', 'Calculando os fatores que mais pesaram (SHAP)', 'Redigindo a explicação'];

/** Normaliza o peso da API (maior, alto, medio, menor; ou baixo, médio, alto) em 1 a 3 marcas. */
function peso(p: string): { marcas: number; texto: string } {
  const k = p.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  if (k === 'maior') return { marcas: 3, texto: 'peso maior' };
  if (k === 'alto') return { marcas: 3, texto: 'peso alto' };
  if (k === 'medio') return { marcas: 2, texto: 'peso médio' };
  if (k === 'menor') return { marcas: 1, texto: 'peso menor' };
  if (k === 'baixo') return { marcas: 1, texto: 'peso baixo' };
  return { marcas: 1, texto: `peso ${p}` };
}
function natureza(n: string): string {
  const k = n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return k.includes('nao') ? 'não clínica' : 'clínica';
}
/** Critérios reprovados chegam como "prefixo: detalhe"; o prefixo vira uma frase simples. */
const CRITERIOS: [string, string][] = [
  ['cobertura', 'Não citou todos os fatores de maior peso'],
  ['direcao invertida', 'Inverteu o sentido de um fator'],
  ['sinal ausente citado como presente', 'Citou como presente um sinal que estava ausente'],
  ['cifras nao fornecidas', 'Citou números que não vieram do modelo'],
  ['jargao estatistico', 'Usou jargão estatístico'],
  ['sem ressalva de apoio a decisao', 'Faltou a ressalva de que é apoio à decisão'],
];
function criterio(c: string): string {
  const i = c.indexOf(':');
  const pre = (i >= 0 ? c.slice(0, i) : c).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const det = i >= 0 ? c.slice(i + 1).trim() : '';
  const achou = CRITERIOS.find(([k]) => pre === k);
  if (!achou) return c;
  return det ? `${achou[1]} (${det.replace(/^nao citou /, '')})` : achou[1];
}
/** Por que a explicação veio do gerador de referência (campo motivo_referencia da API). */
function motivoReferencia(m?: string | null): string {
  switch (m) {
    case 'limite_diario': return 'O limite diário de textos redigidos pelo modelo de linguagem foi atingido; ele volta no dia seguinte. ';
    case 'sobrecarga': return 'Muitas análises ao mesmo tempo; tente de novo em um minuto para receber o texto redigido. ';
    case 'groq_limite': return 'O serviço de redação atingiu o próprio limite de uso; tente de novo mais tarde. ';
    case 'groq_indisponivel': return 'O serviço de redação está fora do ar; tente de novo mais tarde. ';
    case 'texto_reprovado': return 'O texto redigido para este caso não passou na verificação automática e foi substituído. ';
    case 'redacao_desativada': return 'A redação por modelo de linguagem não está ativada neste servidor. ';
    default: return '';
  }
}
const maiuscula = (s: string) => s.charAt(0).toLocaleUpperCase('pt-BR') + s.slice(1);
const classeCss = (c: string) => (c === 'Dengue' ? 'dengue' : 'chik');

export function iniciaTestar(): void {
  const form = document.getElementById('ficha') as HTMLFormElement | null;
  const painel = document.querySelector<HTMLElement>('[data-resultado]');
  if (!form || !painel) return;
  const enviar = form.querySelector<HTMLButtonElement>('[data-enviar]')!;
  const contagem = form.querySelector<HTMLElement>('[data-contagem]')!;
  const caixaErros = form.querySelector<HTMLElement>('[data-erros]')!;
  const vazioOriginal = [...painel.childNodes].map((n) => n.cloneNode(true)); // markup estático do build
  let ocupado = false;
  let bloqueadoAte = 0;
  let relogio = 0;

  const campo = <T extends HTMLElement>(n: string) => form.querySelector<T>(`[name="${n}"]`)!;
  const sinal = (k: string) => campo<HTMLInputElement>(k);

  function atualizaContagem() {
    const n = form!.querySelectorAll('input[data-sinal="sinais"]:checked').length;
    const c = form!.querySelectorAll('input[data-sinal="comorb"]:checked').length;
    const partes = [n ? `${n} ${n > 1 ? 'sinais marcados' : 'sinal marcado'}` : 'Nenhum sinal marcado'];
    if (c) partes.push(`${c} ${c > 1 ? 'comorbidades' : 'comorbidade'}`);
    contagem.textContent = partes.join(', ');
  }
  form.addEventListener('change', atualizaContagem);

  // caso real carregado: a comparação só vale enquanto a ficha não for alterada
  type DadoCaso = { id: string; classe_real: string; pedido: { sinais: Record<string, number>; idade: number; sexo: string; gestacao: number; mes_sintoma: number } };
  let casoAtual: { id: string; classe_real: string } | null = null;
  const botoesCaso = [...document.querySelectorAll<HTMLButtonElement>('button[data-caso]')];
  const seletorCaso = form.querySelector<HTMLSelectElement>('[data-carregar-caso]');
  const soltaCaso = () => {
    casoAtual = null;
    botoesCaso.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    if (seletorCaso) seletorCaso.value = '';
  };
  // mexer na ficha solta o caso; mexer na lista suspensa, não
  const aoEditar = (e: Event) => { if (e.target !== seletorCaso) soltaCaso(); };
  form.addEventListener('change', aoEditar);
  form.addEventListener('input', aoEditar);
  const carregaCaso = (c: DadoCaso, rolar: boolean) => {
    form.reset();
    limpaErros();
    todasAsChaves.forEach((k) => (sinal(k).checked = c.pedido.sinais[k] === 1));
    campo<HTMLInputElement>('idade').value = String(c.pedido.idade);
    campo<HTMLSelectElement>('sexo').value = c.pedido.sexo;
    campo<HTMLSelectElement>('gestacao').value = String(c.pedido.gestacao);
    campo<HTMLSelectElement>('mes').value = String(c.pedido.mes_sintoma);
    atualizaContagem();
    casoAtual = { id: c.id, classe_real: c.classe_real };
    botoesCaso.forEach((b) => b.setAttribute('aria-pressed', String((JSON.parse(b.dataset.caso ?? '{}') as DadoCaso).id === c.id)));
    if (seletorCaso) seletorCaso.value = c.id;
    if (rolar) form.scrollIntoView({ behavior: reduz() ? 'auto' : 'smooth', block: 'start' });
  };
  botoesCaso.forEach((b) => b.addEventListener('click', () => carregaCaso(JSON.parse(b.dataset.caso ?? '{}') as DadoCaso, true)));
  seletorCaso?.addEventListener('change', () => {
    const op = seletorCaso.selectedOptions[0];
    if (op?.dataset.caso) carregaCaso(JSON.parse(op.dataset.caso) as DadoCaso, false);
    else soltaCaso();
  });

  // sexo masculino: a situação gestacional mais provável é "não se aplica"
  campo<HTMLSelectElement>('sexo').addEventListener('change', (e) => {
    const g = campo<HTMLSelectElement>('gestacao');
    if ((e.target as HTMLSelectElement).value === 'M' && !g.value) g.value = '6';
  });

  function limpaErros() {
    caixaErros.hidden = true;
    caixaErros.replaceChildren();
    form!.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
  }

  function mostraErrosLocais(lista: string[]) {
    const ul = el('ul');
    lista.forEach((m) => ul.append(el('li', undefined, m)));
    caixaErros.replaceChildren(el('p', 'erros-tit', 'Revise a ficha antes de enviar:'), ul);
    caixaErros.hidden = false;
    const marca = (n: string, ruim: boolean) => { if (ruim) campo(n).setAttribute('aria-invalid', 'true'); };
    const p = monta();
    marca('idade', !Number.isInteger(p.idade) || p.idade < 0 || p.idade > 120);
    marca('sexo', !campo<HTMLSelectElement>('sexo').value);
    marca('gestacao', !campo<HTMLSelectElement>('gestacao').value);
    marca('mes', !campo<HTMLSelectElement>('mes').value);
    (form!.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus();
  }

  function monta(): Pedido {
    const sinais: Record<string, 0 | 1> = {};
    todasAsChaves.forEach((k) => (sinais[k] = sinal(k).checked ? 1 : 0));
    const idadeTxt = campo<HTMLInputElement>('idade').value.trim();
    return {
      sinais,
      idade: idadeTxt === '' ? NaN : Number(idadeTxt),
      sexo: campo<HTMLSelectElement>('sexo').value as Sexo,
      gestacao: Number(campo<HTMLSelectElement>('gestacao').value) as Gestacao,
      mes_sintoma: Number(campo<HTMLSelectElement>('mes').value),
      turnstile_token: null,
    };
  }

  // ---------- estados do painel ----------
  function estadoCarregando(): () => void {
    painel!.setAttribute('aria-busy', 'true');
    const h = el('h2', 'res-tit', 'Analisando o caso');
    const ul = el('ul', 'etapas');
    const lis = ETAPAS.map((t) => { const li = el('li', undefined, t); li.prepend(el('span', 'giro')); ul.append(li); return li; });
    painel!.replaceChildren(h, ul);
    // as etapas avançam só enquanto a resposta não chega; nada atrasa o resultado
    let i = 0;
    lis[0].classList.add('ativa');
    const t = window.setInterval(() => {
      if (i >= lis.length - 1) return;
      lis[i].classList.replace('ativa', 'feita');
      i++;
      lis[i].classList.add('ativa');
    }, 900);
    return () => window.clearInterval(t);
  }

  function estadoErro(e: ErroAnalise) {
    painel!.setAttribute('aria-busy', 'false');
    const box = el('div', 'res-erro');
    box.append(el('h2', 'res-tit', e.tipo === 'limite' ? 'Limite de análises atingido' : 'A análise não foi concluída'));
    box.append(el('p', undefined, e.message)); // detail da API, já em pt-BR, como texto
    if (e.tipo === 'limite' && e.esperar) {
      const p = el('p', 'res-espera num');
      box.append(p);
      iniciaEspera(e.esperar, p);
    } else if (e.tipo === 'rede' || e.tipo === 'tempo' || e.tipo === 'servidor') {
      const b = el('button', 'btn', 'Tentar de novo');
      b.type = 'button';
      b.addEventListener('click', () => form!.requestSubmit());
      box.append(b);
    }
    painel!.replaceChildren(box);
  }

  function iniciaEspera(segundos: number, saida: HTMLElement) {
    bloqueadoAte = Date.now() + segundos * 1000;
    const tique = () => {
      const resta = Math.ceil((bloqueadoAte - Date.now()) / 1000);
      if (resta <= 0) {
        window.clearInterval(relogio);
        bloqueadoAte = 0;
        saida.textContent = 'Pode tentar de novo.';
        enviar.disabled = false;
        enviar.textContent = 'Analisar o caso';
        return;
      }
      saida.textContent = `Nova análise liberada em ${resta} s.`;
      enviar.disabled = true;
      enviar.textContent = `Aguarde ${resta} s`;
    };
    window.clearInterval(relogio);
    tique();
    relogio = window.setInterval(tique, 1000);
  }

  function estadoResultado(r: Resposta) {
    painel!.setAttribute('aria-busy', 'false');
    const pD = r.probabilidades.Dengue;
    const pC = r.probabilidades.Chikungunya;
    const raiz = el('div', 'revela');

    // caso real: a doença confirmada no SINAN ao lado da classificação da API
    if (casoAtual) {
      const comp = el('div', 'comparacao');
      const conf = el('p', 'comp-linha');
      conf.append(document.createTextNode('Doença confirmada no SINAN: '), el('b', classeCss(casoAtual.classe_real), casoAtual.classe_real));
      const acertou = casoAtual.classe_real === r.classe;
      comp.append(conf, el('p', `comp-veredito ${acertou ? 'acerto' : 'erro'}`, acertou
        ? 'A classificação do modelo coincide com a doença confirmada.'
        : 'A classificação do modelo não coincide com a doença confirmada. Erros assim fazem parte do desempenho medido no teste.'));
      raiz.append(comp);
    }

    // classe e as duas probabilidades, sempre juntas
    const cab = el('div', 'res-cab');
    cab.append(el('p', 'res-rot', r.faixa_incerta ? 'Classificação do modelo, em empate técnico' : 'Classificação do modelo'));
    cab.append(el('h2', `res-classe ${classeCss(r.classe)}${r.faixa_incerta ? ' incerta' : ''}`, r.classe));
    const probs = el('p', 'res-probs num');
    const sd = el('span', 'dengue', `Dengue ${pct(pD * 100)}`);
    const sc = el('span', 'chik', `Chikungunya ${pct(pC * 100)}`);
    probs.append(sd, sc);
    cab.append(probs);
    raiz.append(cab);

    // um único aviso, logo abaixo da classe: empate e, quando couber, a nota do limiar
    const notaLimiar = r.classe === 'Chikungunya' && pD >= 0.5 && pD < LIMIAR
      ? 'A probabilidade de Dengue passa de 50%, mas o limiar de decisão adotado é 0,56: abaixo dele, o caso é classificado como Chikungunya.'
      : null;
    if (r.faixa_incerta) {
      const av = el('div', 'aviso-empate');
      av.append(el('p', undefined, 'As duas doenças estão praticamente empatadas neste caso. A classificação não deve orientar conduta sozinha.'));
      if (notaLimiar) av.append(el('p', 'aviso-sub', notaLimiar));
      raiz.append(av);
    } else if (notaLimiar) {
      raiz.append(el('p', 'nota-limiar', notaLimiar));
    }

    // barra: P(Dengue) da esquerda; faixa de 45% a 55% e marca do limiar de 0,56
    const barra = el('div', 'pbar');
    barra.setAttribute('role', 'img');
    barra.setAttribute('aria-label', `Probabilidade de Dengue ${pct(pD * 100)}. Faixa de incerteza de 45% a 55%. Limiar de decisão em 56%.`);
    const fill = el('i', 'pbar-d');
    barra.append(fill, el('i', 'pbar-faixa'), el('i', 'pbar-limiar'));
    barra.style.setProperty('--p', reduz() ? String(pD * 100) : '0');
    const eixo = el('div', 'pbar-eixo num');
    eixo.setAttribute('aria-hidden', 'true');
    ['0%', '45%', '55%', '56%', '100%'].forEach((t, i) => { const s = el('span', `e${i}`, t); eixo.append(s); });
    raiz.append(barra, eixo);
    const leg = el('p', 'pbar-leg');
    leg.append(el('span', 'k-d', 'Barra: probabilidade de Dengue, de 0% a 100%. '), el('span', 'k-f', 'Faixa âmbar: 45% a 55%, as duas doenças praticamente empatadas. '), el('span', 'k-l', 'Traço: limiar de decisão de 0,56.'));
    raiz.append(leg);


    // atribuições
    const secA = el('div', 'res-bloco');
    secA.append(el('h3', undefined, 'O que mais pesou'));
    const ul = el('ul', 'attr');
    r.atribuicoes.forEach((a) => {
      const li = el('li');
      const nome = el('span', 'attr-nome');
      nome.append(el('b', undefined, maiuscula(a.rotulo)), document.createTextNode(` ${a.valor}`));
      nome.append(el('small', undefined, natureza(a.natureza)));
      const dir = el('span', `attr-dir ${classeCss(a.empurra_para)}`, `favorece ${a.empurra_para}`);
      const pw = peso(a.peso);
      const pe = el('span', `attr-peso ${classeCss(a.empurra_para)}`);
      const marcas = el('span', 'marcas');
      marcas.setAttribute('aria-hidden', 'true');
      for (let j = 1; j <= 3; j++) marcas.append(el('i', j <= pw.marcas ? 'on' : undefined));
      pe.append(marcas, el('span', 'attr-peso-txt', pw.texto));
      li.append(nome, dir, pe);
      ul.append(li);
    });
    secA.append(ul);
    raiz.append(secA);

    // explicação: texto gerado por LLM, sempre como texto
    // com ressalva (texto de referência ou verificação reprovada), a ressalva vem antes do texto
    const doModelo = r.origem_explicacao === 'modelo';
    const ressalva = !doModelo || !r.verificacao.aprovada;
    const secE = el('div', 'res-bloco');
    secE.append(el('h3', undefined, 'Explicação'));
    const origem = doModelo
      ? 'Redigida pelo modelo de linguagem.'
      : `A redação em linguagem natural está indisponível no momento. ${motivoReferencia(r.motivo_referencia)}A classificação e os fatores continuam válidos. O texto abaixo é o de referência, montado por regras fixas a partir dos mesmos fatores.`;
    const ver = el('div', `verif ${r.verificacao.aprovada ? 'ok' : 'falhou'}`);
    ver.append(el('p', undefined, r.verificacao.aprovada
      ? 'Verificação automática: aprovada nos cinco critérios.'
      : 'Verificação automática: reprovada. Leia o texto com cautela.'));
    if (r.verificacao.criterios_falhos.length) {
      const lf = el('ul');
      r.verificacao.criterios_falhos.forEach((c) => lf.append(el('li', undefined, criterio(c))));
      ver.append(el('p', 'verif-sub', 'O que a verificação apontou:'), lf);
    }
    const pOrigem = el('p', 'origem', origem);
    const pExpl = el('p', `expl${ressalva ? ' ressalva' : ''}`, r.explicacao);
    if (ressalva) secE.append(pOrigem, ver, pExpl);
    else secE.append(pExpl, pOrigem, ver);
    raiz.append(secE);
    raiz.append(el('p', 'res-aviso', 'Apoio à decisão. Não substitui avaliação médica.'));

    painel!.replaceChildren(raiz);
    // revelação: a barra cresce até a probabilidade
    requestAnimationFrame(() => {
      raiz.classList.add('in');
      if (!reduz()) requestAnimationFrame(() => barra.style.setProperty('--p', String(pD * 100)));
    });
  }

  // ---------- ações ----------
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (ocupado || Date.now() < bloqueadoAte) return;
    limpaErros();
    const pedido = monta();
    const problemas = validaPedido(pedido, todasAsChaves);
    if (problemas.length) { mostraErrosLocais(problemas); return; }
    pedido.turnstile_token = await tokenTurnstile();

    ocupado = true;
    enviar.disabled = true;
    enviar.textContent = 'Analisando';
    const paraEtapas = estadoCarregando();
    if (window.innerWidth < 980) painel.scrollIntoView({ behavior: reduz() ? 'auto' : 'smooth', block: 'start' });
    try {
      const r = await analisar(pedido);
      paraEtapas();
      estadoResultado(r);
      painel.focus({ preventScroll: true });
    } catch (e) {
      paraEtapas();
      estadoErro(e instanceof ErroAnalise ? e : new ErroAnalise('servidor', 'Erro inesperado. Tente novamente.'));
    } finally {
      ocupado = false;
      if (Date.now() >= bloqueadoAte) { enviar.disabled = false; enviar.textContent = 'Analisar o caso'; }
    }
    if (window.innerWidth < 980) painel.scrollIntoView({ behavior: reduz() ? 'auto' : 'smooth', block: 'start' });
  });

  form.querySelector('[data-exemplo]')?.addEventListener('click', () => {
    form.reset();
    soltaCaso();
    limpaErros();
    exemplo.sinais.forEach((k) => (sinal(k).checked = true));
    campo<HTMLInputElement>('idade').value = String(exemplo.idade);
    campo<HTMLSelectElement>('sexo').value = exemplo.sexo;
    campo<HTMLSelectElement>('gestacao').value = String(exemplo.gestacao);
    campo<HTMLSelectElement>('mes').value = String(exemplo.mes);
    atualizaContagem();
  });

  form.querySelector('[data-limpar]')?.addEventListener('click', () => {
    form.reset();
    soltaCaso();
    limpaErros();
    atualizaContagem();
    if (!ocupado) { painel.replaceChildren(...vazioOriginal.map((n) => n.cloneNode(true))); painel.setAttribute('aria-busy', 'false'); }
  });
}
