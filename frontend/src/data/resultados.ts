// TODOS os números exibidos no site. Cada valor espelha docs/resumo_tcc.md
// (a seção está no comentário). Nada aqui é estimado ou arredondado para cima.
// Porcentagens ficam em pontos percentuais (59.46 = 59,46%); métricas, de 0 a 1.

/** Origem de cada gráfico: o site sempre diz de onde vem o dado. */
export const origem = {
  teste: 'Teste reservado, avaliado uma única vez (670.379 casos)',
  cv: 'Treino, validação cruzada estratificada com k = 5',
  treinoEda: 'Treino (2.681.516 registros), análise feita depois da partição',
  baseEtl: 'Base balanceada no ETL, antes da partição',
  uniao: 'Bases do SINAN, antes da partição',
  shapTeste: 'Teste reservado, amostra estratificada de 50.000 casos',
  modelo: 'Modelo final treinado, 25 variáveis',
  explicacoes: '60 explicações geradas com predições no limiar 0,50',
  humana: '20 casos pareados, com predições no limiar 0,50',
} as const;

/** §0 e §2.2 — registros. */
export const base = {
  uniao: 9_822_671, // §0
  uniaoColunas: 124, // §0
  uniaoDengue: 8_303_960, // §2.2
  uniaoChik: 1_358_962, // §2.2
  uniaoZika: 159_749, // §2.2
  etl: 3_511_662, // §0
  etlColunas: 121, // §0
  etlDengue: 1_992_951, // §2.4
  etlChik: 1_358_962, // §2.4
  etlZika: 159_749, // §2.4
  registros: 3_351_895, // §0, base de modelagem
  dengue: 1_992_947, // §0
  chik: 1_358_948, // §0
  pctDengue: 59.46, // §0
  pctChik: 40.54, // §0
  nulosRemovidos: 18, // §5
  treino: 2_681_516, // §0
  teste: 670_379, // §0
  variaveis: 25, // §4
  arquivos: 15, // §0
} as const;

/** §2.5 — registros por ano do primeiro sintoma, base balanceada. */
export const porAno = [
  { ano: 2021, chik: 130_581, dengue: 0 },
  { ano: 2022, chik: 271_494, dengue: 0 },
  { ano: 2023, chik: 267_280, dengue: 1_247 },
  { ano: 2024, chik: 427_553, dengue: 1_579_050 },
  { ano: 2025, chik: 250_135, dengue: 394_822 },
  { ano: 2026, chik: 11_127, dengue: 17_828 },
] as const;

/** §10 — prevalência dos sinais por doença (% da classe), treino. */
export const prevalencia = [
  { sinal: 'Febre', dengue: 82.25, chik: 78.08 },
  { sinal: 'Cefaleia', dengue: 77.0, chik: 69.1 },
  { sinal: 'Mialgia', dengue: 76.68, chik: 72.97 },
  { sinal: 'Artralgia', dengue: 16.39, chik: 50.31 },
  { sinal: 'Náusea', dengue: 42.42, chik: 32.52 },
  { sinal: 'Dor nas costas', dengue: 29.03, chik: 33.59 },
  { sinal: 'Dor retro-orbital', dengue: 30.75, chik: 21.36 },
  { sinal: 'Vômito', dengue: 26.23, chik: 19.55 },
  { sinal: 'Artrite', dengue: 9.11, chik: 21.62 },
  { sinal: 'Exantema', dengue: 9.09, chik: 16.39 },
] as const;

/** §1, §6–§9, §11, §12 — a linha do tempo de 10 etapas. */
export const linhaDoTempo = [
  { titulo: 'Primeira versão', valor: '97%', rotulo: 'de acurácia do kNN, com Dengue, Chikungunya e Zika', texto: 'A união das três bases e seis classificadores produziram números altos demais para separar doenças com sintomas tão parecidos. Um acerto assim costuma indicar vazamento de informação.' }, // §1, §6
  { titulo: 'Primeiro vazamento', valor: '~73%', rotulo: 'de acurácia depois da correção', texto: 'O campo de classificação final (CLASSI_FIN) já trazia a resposta: em cerca de 95% dos registros, ele apontava a doença diretamente. Sem ele e as outras variáveis de desfecho, a acurácia caiu para cerca de 73% nos seis modelos.' }, // §6
  { titulo: 'Segundo vazamento', valor: '19', rotulo: 'campos de exame confirmatório removidos', texto: 'Os 19 campos de exame também entregavam a resposta: pedir NS1 já revela a suspeita de Dengue; pedir sorologia de Chikungunya, a de Chikungunya. O campo preenchido denuncia a hipótese de quem preencheu a ficha, qualquer que seja o resultado.' }, // §7
  { titulo: 'Achado da Zika', valor: '0 de 21', rotulo: 'campos de sinais e sintomas na ficha da Zika', texto: 'A Zika usa outra ficha, sem nenhum dos 21 campos de sinais e sintomas. O modelo aprendia a reconhecer a ficha vazia: o F1 de 62% da Zika era artefato. O escopo passou a ser Dengue contra Chikungunya.' }, // §8
  { titulo: 'Duas decisões medidas', valor: '−1,64 p.p.', rotulo: 'de Macro-F1: o custo de tirar raça/cor', texto: 'Raça/cor (CS_RACA) funcionava como indicador da região e saiu, ao custo de 1,64 ponto percentual de Macro-F1, medido antes da decisão. O mês do sintoma ficou: na janela de anos comum às duas doenças, ele mantém 79,6% da sua contribuição, sinal de sazonalidade real.' }, // §8.1, §9.1
  { titulo: 'Seleção do modelo', valor: '71,86%', rotulo: 'de Macro-F1 do XGBoost, o melhor dos seis', texto: 'Seis algoritmos comparados por validação cruzada com k = 5. O XGBoost teve o melhor Macro-F1, e o teste reservado, avaliado uma única vez, deu o mesmo valor: 71,86%.' }, // §11.2, §11.3
  { titulo: 'Calibração do limiar', valor: '0,56', rotulo: 'limiar que maximiza o Macro-F1', texto: 'Escolhido no treino e aplicado uma vez no teste, ele muda qual erro o modelo comete: a revocação de Chikungunya sobe de 57,86% para 64,60%, e a de Dengue cai de 84,86% para 79,62%.' }, // §11.4
  { titulo: 'SHAP', valor: '13 de 13', rotulo: 'variáveis apontam para a doença esperada', texto: 'Das 13 variáveis de sim ou não com mais de 1% de peso no SHAP, todas empurram a classificação para a doença em que são mais frequentes nos dados.' }, // §12.2
  { titulo: 'Camada de explicação', valor: '16 de 20', rotulo: 'casos em que o texto gerado foi o preferido', texto: 'Um modelo de linguagem de pesos abertos redige a explicação, e um verificador de cinco critérios a confere. Comparado a um gerador de frases fixas, com a origem ocultada, o texto gerado foi o preferido em 16 de 20 casos.' }, // §12.3–§12.5
  { titulo: 'Exportação', valor: '25', rotulo: 'variáveis entregues à aplicação, na ordem do treino', texto: 'O modelo vai para este site com as 25 variáveis na mesma ordem usada no treino e com 20 casos de verificação, que impedem que colunas trocadas passem despercebidas.' }, // §14
] as const;

/** §3 e §3.1 — funil de colunas em sete etapas. */
export const funilColunas = [
  { etapa: 'União das três bases', removidas: 0, restantes: 124, motivo: 'Dengue, Chikungunya e Zika, com esquemas diferentes unidos pelo nome da coluna.', exemplos: [] },
  { etapa: 'Controle de lote e vínculo', removidas: 3, restantes: 121, motivo: 'Campos de fluxo, sem conteúdo clínico, não exportados.', exemplos: ['IN_VINCULA', 'NU_LOTE_I', 'TPUNINOT'] },
  { etapa: 'Irrelevância clínica', removidas: 20, restantes: 101, motivo: 'Geografia faria o modelo memorizar regiões em epidemia; escolaridade, ocupação e datas de fluxo não descrevem o quadro.', exemplos: ['UF', 'ID_MUNICIP', 'CS_ESCOL_N', 'DT_NOTIFIC'] },
  { etapa: 'Vazamento de desfecho', removidas: 6, restantes: 95, motivo: 'Classificação final, evolução e hospitalização só existem depois da investigação.', exemplos: ['CLASSI_FIN', 'EVOLUCAO', 'HOSPITALIZ', 'NU_ANO'] },
  { etapa: 'Exames confirmatórios', removidas: 19, restantes: 76, motivo: 'A solicitação do exame já revela a suspeita de quem preencheu a ficha.', exemplos: ['DT_NS1', 'RES_CHIKS1', 'RESUL_PCR_', 'SOROTIPO'] },
  { etapa: 'Gravidade e alarme', removidas: 42, restantes: 34, motivo: 'Preenchidos em 0,09% a 2,63% dos registros, só quando o caso evolui mal: depois da triagem.', exemplos: ['ALRM_PLAQ', 'GRAV_PULSO', 'EPISTAXE'] },
  { etapa: 'Metadados de sistema', removidas: 5, restantes: 29, motivo: 'Controle de duplicidade, migração e fluxo de retorno.', exemplos: ['TP_SISTEMA', 'NDUPLIC_N', 'MIGRADO_W'] },
  { etapa: 'Redundância', removidas: 2, restantes: 27, motivo: 'Já representadas pela idade e pela data do primeiro sintoma.', exemplos: ['ANO_NASC', 'SEM_PRI'] },
] as const;

/** §8 — Zika. */
export const zika = {
  registros: 159_749,
  colunasFicha: 38,
  f1SemSintoma: '62%',
  f1Comuns: '2,23%',
} as const;

/** §11.2 — seis algoritmos, CV no treino. */
export const algoritmos = [
  { nome: 'XGBoost', nota: 'escolhido', acc: 0.7394, mf1: 0.7186, f1c: 0.642, revc: 0.5763 },
  { nome: 'Random Forest', nota: '', acc: 0.738, mf1: 0.7157, f1c: 0.6362, revc: 0.565 },
  { nome: 'Regressão Logística', nota: '', acc: 0.7344, mf1: 0.7136, f1c: 0.6362, revc: 0.5727 },
  { nome: 'SVM linear', nota: '10% do treino', acc: 0.7331, mf1: 0.7115, f1c: 0.6327, revc: 0.5671 },
  { nome: 'kNN', nota: '10% do treino', acc: 0.6955, mf1: 0.6766, f1c: 0.5984, revc: 0.5596 },
  { nome: 'Naive Bayes', nota: '', acc: 0.6715, mf1: 0.6119, f1c: 0.4597, revc: 0.3446 },
] as const;
export const algoritmosFaixaTopo = '0,71 ponto percentual'; // §11.2, Macro-F1 entre os quatro melhores
export const algoritmosAmostra = 268_151; // §11.2, 10% do treino

/** §11.3 — teste reservado, limiar 0,50. */
export const teste050 = {
  acuracia: 0.7392,
  macroF1: 0.7186,
  revChik: 0.5786,
  revDengue: 0.8486,
  // matriz de confusão: linhas = real
  chikComoChik: 157_261,
  chikComoDengue: 114_529,
  dengueComoChik: 60_339,
  dengueComoDengue: 338_250,
  suporteChik: 271_790,
  suporteDengue: 398_589,
  cvAcuracia: 0.7394, // §11.3, convergência
  cvMacroF1: 0.7186,
} as const;

/** §11.4 e decisão do autor — os dois pontos de operação, no teste. */
export const limiares = [
  { limiar: 0.5, rotulo: 'Limiar 0,50 (padrão)', acuracia: 0.7392, macroF1: 0.7186, revChik: 0.5786, revDengue: 0.8486, adotado: false },
  { limiar: 0.56, rotulo: 'Limiar 0,56 (adotado)', acuracia: 0.7353, macroF1: 0.7229, revChik: 0.646, revDengue: 0.7962, adotado: true },
] as const;
export const limiarExtremo = { limiar: '0,76', revChik: '85,06%', revDengue: '51,40%' }; // §11.4
export const trocaLimiar = { chikRecuperadas: '~18.300', denguePerdidas: '~20.900' }; // §11.4
/** Chikungunyas perdidas: textos canônicos (CLAUDE.md), sempre com o limiar. */
export const chikPerdidas = { em050: '42,1%', em056: '35,4%' }; // §12.6 item 6
/** Aviso curto do /testar (decisão do autor: duas casas). */
export const avisoTestar = { acuracia056: '73,53%', chikPerdidas056: '35,4%' };

/** §11.4 — limiar ótimo por razão de custo r, CV no treino. */
export const porCusto = [
  { r: 1.0, limiar: 0.5, revChik: 0.5763, revDengue: 0.8506, macroF1: 0.7186 },
  { r: 1.5, limiar: 0.6, revChik: 0.6858, revDengue: 0.7592, macroF1: 0.7211 },
  { r: 2.0, limiar: 0.67, revChik: 0.7595, revDengue: 0.6724, macroF1: 0.7052 },
  { r: 2.5, limiar: 0.72, revChik: 0.8077, revDengue: 0.5985, macroF1: 0.6831 },
  { r: 3.0, limiar: 0.75, revChik: 0.8391, revDengue: 0.5392, macroF1: 0.6606 },
  { r: 4.0, limiar: 0.8, revChik: 0.9072, revDengue: 0.3778, macroF1: 0.5839 },
  { r: 5.0, limiar: 0.83, revChik: 0.9429, revDengue: 0.2694, macroF1: 0.5187 },
] as const;

/** Posições do controle da figura de custo. A do 0,56 adotado (onde o controle
 *  começa, decisão do autor) usa os valores do TESTE, porque a varredura da CV
 *  em 0,56 não foi exportada; r ≈ 0,56/0,44 vem da regra limiar = r/(1+r). */
export type PontoCusto = { r: number; limiar: number; revChik: number; revDengue: number; macroF1: number; teste: boolean };
export const pontosCusto: PontoCusto[] = [
  { ...porCusto[0], teste: false },
  { r: 0.56 / 0.44, limiar: limiares[1].limiar, revChik: limiares[1].revChik, revDengue: limiares[1].revDengue, macroF1: limiares[1].macroF1, teste: true },
  ...porCusto.slice(1).map((p) => ({ ...p, teste: false })),
];
export const custoInicial = 1;

/** §12.2 (SHAP, teste) e §12.1 (ganho, modelo). dir: C = Chikungunya, D = Dengue, V = varia com o valor. */
export const importancia = [
  { nome: 'Artralgia', dir: 'C', shap: 27.92, ganho: 54.07 },
  { nome: 'Mês de início', dir: 'V', shap: 12.96, ganho: 4.53 },
  { nome: 'Dor retro-orbital', dir: 'D', shap: 9.92, ganho: 10.43 },
  { nome: 'Artrite', dir: 'C', shap: 8.52, ganho: 7.4 },
  { nome: 'Náusea', dir: 'D', shap: 7.64, ganho: 3.88 },
  { nome: 'Cefaleia', dir: 'D', shap: 4.4, ganho: 3.1 },
  { nome: 'Exantema', dir: 'C', shap: 4.05, ganho: 3.01 },
  { nome: 'Sexo', dir: 'V', shap: 3.72, ganho: 0.98 },
  { nome: 'Dor nas costas', dir: 'C', shap: 3.0, ganho: 1.08 },
  { nome: 'Vômito', dir: 'D', shap: 2.57, ganho: 1.09 },
  { nome: 'Situação gestacional', dir: 'V', shap: 2.45, ganho: 0.67 },
  { nome: 'Febre', dir: 'D', shap: 2.43, ganho: 1.76 },
  { nome: 'Mialgia', dir: 'D', shap: 2.35, ganho: 1.04 },
  { nome: 'Idade', dir: 'V', shap: 2.12, ganho: 0.26 },
  { nome: 'Petéquias', dir: 'C', shap: 1.77, ganho: 1.42 },
  { nome: 'Leucopenia', dir: 'D', shap: 1.6, ganho: 1.79 },
  { nome: 'Prova do laço', dir: 'D', shap: 1.32, ganho: 1.99 },
] as const;
export const shapRestantes = { n: 8, soma: 1.26 }; // §12.2
export const shapDirecoes = '13 de 13'; // §12.2

/** §12.2 — participação por natureza. */
export const natureza = {
  ganho: { clinicos: 92.43, comorbidades: 1.14, naoClinicas: 6.44, clinicasTotal: 93.57 },
  shap: { clinicos: 77.86, comorbidades: 0.89, naoClinicas: 21.25, clinicasTotal: 78.75 },
} as const;

/** §12.3 — pipeline da explicação. */
export const pipeline = [
  { titulo: 'Caso', texto: '25 valores da ficha' },
  { titulo: 'XGBoost', texto: '100 estimadores, probabilidade por classe' },
  { titulo: 'SHAP', texto: '8 fatores de maior peso, sem números' },
  { titulo: 'Redação', texto: 'gpt-oss-120b, pesos abertos, temperatura 0,2' },
  { titulo: 'Verificação', texto: '5 critérios automáticos' },
  { titulo: 'Explicação', texto: 'ou texto de referência, se reprovar' },
] as const;

/** §12.4 — verificação automática, 60 casos (% aprovado). 95,0% = 57/60, 98,3% = 59/60, 93,3% = 56/60 (§0: 56 aprovadas); a fração exata dá as duas casas. */
export const verificacao = [
  { criterio: 'Cobertura', detalhe: 'cita as três atribuições de maior peso', ref: 100.0, llm: (57 / 60) * 100 },
  { criterio: 'Direção', detalhe: 'sentido igual ao do SHAP', ref: 100.0, llm: 100.0 },
  { criterio: 'Alucinação de sinal', detalhe: 'sinal citado consta da entrada', ref: 100.0, llm: (59 / 60) * 100 },
  { criterio: 'Fidelidade numérica', detalhe: 'nenhum número inventado', ref: 100.0, llm: 100.0 },
  { criterio: 'Elementos obrigatórios', detalhe: 'alerta de apoio à decisão', ref: 100.0, llm: 100.0 },
  { criterio: 'Aprovação integral', detalhe: 'os cinco critérios', ref: 100.0, llm: (56 / 60) * 100 },
] as const;
export const verificacaoResumo = { total: 60, aprovadas: 56, aposAuditoria: 58, falsosPositivos: 2, falhasReais: 2, pctFalhas: '3,33%' }; // §0, §12.4; 3,33% = 2/60 (o resumo arredonda para 3,3%)

/** §12.5 — avaliação humana. */
export const humana = {
  preferencias: 16,
  casos: 20,
  pct: 80.0,
  wilsonMin: 58.4,
  wilsonMax: 91.9,
  p: '0,012',
} as const;
export const notas = [
  { criterio: 'Clareza', llm: 5.0, ref: 4.95, p: 'p = 1,000' },
  { criterio: 'Rastreabilidade', llm: 5.0, ref: 3.8, p: 'p < 0,001' },
  { criterio: 'Calibração da confiança', llm: 4.5, ref: 3.15, p: 'p < 0,001' },
] as const;
