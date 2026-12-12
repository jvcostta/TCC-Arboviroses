// Explicações em linguagem simples para termos técnicos e sinais clínicos.
// Os números citados aqui vêm de docs/resumo_tcc.md.
// As definições clínicas (sinais e comorbidades) NÃO vêm do resumo:
// // CONFERIR COM REFERÊNCIA — o autor deve conferir cada uma numa fonte citável.

export interface Verbete {
  termo: string;
  texto: string;
}

/** Termos de aprendizado de máquina e de estatística usados no site. */
export const termosTecnicos = {
  acuracia: { termo: 'Acurácia', texto: 'A fração dos casos que o modelo classificou certo, somando as duas doenças. É a medida mais intuitiva, mas pode esconder o erro na doença menos frequente.' },
  revocacao: { termo: 'Revocação', texto: 'Dos casos que de fato são de uma doença, a fração que o modelo reconhece. Revocação de 64,60% em Chikungunya quer dizer que o modelo reconhece 64,60% das Chikungunyas e deixa passar o resto.' },
  f1: { termo: 'F1', texto: 'Uma nota única, de 0% a 100%, que combina duas perguntas sobre uma doença: quantos casos dela o modelo reconhece e quantas vezes acerta quando a aponta.' },
  macroF1: { termo: 'Macro-F1', texto: 'A média do F1 das duas doenças, com o mesmo peso para cada uma. Assim, a doença mais frequente na base não esconde o erro na outra.' },
  limiar: { termo: 'Limiar', texto: 'A probabilidade de Dengue a partir da qual o caso é classificado como Dengue. O padrão das bibliotecas é 0,50; este site usa 0,56. Abaixo do limiar, o caso é classificado como Chikungunya.' },
  validacaoCruzada: { termo: 'Validação cruzada', texto: 'O treino é dividido em 5 partes. O modelo aprende com 4 e é avaliado na quinta, e isso se repete 5 vezes, trocando a parte de avaliação. Os números resultantes são do treino.' },
  testeReservado: { termo: 'Teste reservado', texto: 'Os 20% dos dados separados no início e usados uma única vez, no fim, para medir o desempenho em casos que o modelo nunca viu.' },
  shap: { termo: 'SHAP', texto: 'Um método que reparte a decisão do modelo entre as variáveis do caso e mostra quanto cada uma empurrou a classificação para Dengue ou para Chikungunya.' },
  ganho: { termo: 'Ganho', texto: 'Uma medida interna do XGBoost: quanto cada variável ajudou a separar as duas doenças durante o treino. Variáveis raras e muito informativas costumam subir nessa medida.' },
  vazamento: { termo: 'Vazamento de informação', texto: 'Quando uma variável traz a resposta disfarçada. Um campo que só é preenchido depois do resultado, ou um exame que só se pede sob uma suspeita, faz o modelo parecer melhor do que é.' },
  xgboost: { termo: 'XGBoost', texto: 'O algoritmo do modelo: combina muitas árvores de decisão pequenas, cada uma corrigindo parte do erro das anteriores.' },
  faixaIncerta: { termo: 'Faixa de incerteza', texto: 'Probabilidades entre 45% e 55%, em que as duas doenças estão praticamente empatadas. Nessa faixa a classificação não deve orientar conduta sozinha.' },
  wilson: { termo: 'Intervalo de Wilson', texto: 'A faixa em que a proporção verdadeira provavelmente está, com 95% de confiança. Com só 20 casos, a faixa é larga: de 58,4% a 91,9%.' },
  matriz: { termo: 'Matriz de confusão', texto: 'Uma tabela que cruza a doença real com a doença apontada pelo modelo. A diagonal são os acertos; as outras células, os dois tipos de erro.' },
} satisfies Record<string, Verbete>;

export type ChaveTecnica = keyof typeof termosTecnicos;

/** Sinais clínicos e comorbidades da ficha do SINAN. */
// CONFERIR COM REFERÊNCIA (todas as definições abaixo)
export const termosClinicos = {
  FEBRE: { termo: 'Febre', texto: 'Temperatura do corpo acima do normal.' },
  MIALGIA: { termo: 'Mialgia', texto: 'Dor nos músculos, a "dor no corpo".' },
  CEFALEIA: { termo: 'Cefaleia', texto: 'Dor de cabeça.' },
  EXANTEMA: { termo: 'Exantema', texto: 'Manchas avermelhadas espalhadas pela pele.' },
  VOMITO: { termo: 'Vômito', texto: 'Expulsão do conteúdo do estômago pela boca.' },
  NAUSEA: { termo: 'Náusea', texto: 'Enjoo, a sensação de que se vai vomitar.' },
  DOR_COSTAS: { termo: 'Dor nas costas', texto: 'Dor na região das costas, em geral na lombar.' },
  DOR_RETRO: { termo: 'Dor retro-orbital', texto: 'Dor atrás dos olhos, que costuma piorar ao movê-los.' },
  CONJUNTVIT: { termo: 'Conjuntivite', texto: 'Olhos vermelhos e irritados, pela inflamação da membrana que recobre o olho.' },
  ARTRITE: { termo: 'Artrite', texto: 'Inflamação da articulação: além da dor, há inchaço, calor ou vermelhidão.' },
  ARTRALGIA: { termo: 'Artralgia', texto: 'Dor nas articulações (punhos, tornozelos, joelhos, dedos), sem necessariamente haver inchaço.' },
  PETEQUIA_N: { termo: 'Petéquias', texto: 'Pontinhos vermelhos na pele, do tamanho de uma cabeça de alfinete, causados por pequenos sangramentos sob a pele.' },
  LEUCOPENIA: { termo: 'Leucopenia', texto: 'Contagem baixa de glóbulos brancos, vista no hemograma.' },
  LACO: { termo: 'Prova do laço positiva', texto: 'Teste feito com o aparelho de pressão apertando o braço por alguns minutos. É positiva quando aparecem muitas petéquias na área, sinal de fragilidade dos vasos.' },
  DIABETES: { termo: 'Diabetes', texto: 'Doença em que o açúcar no sangue fica alto por tempo prolongado.' },
  HIPERTENSA: { termo: 'Hipertensão arterial', texto: 'Pressão alta.' },
  RENAL: { termo: 'Doença renal crônica', texto: 'Perda lenta e duradoura da função dos rins.' },
  AUTO_IMUNE: { termo: 'Doença autoimune', texto: 'Doença em que o sistema de defesa ataca o próprio corpo, como lúpus ou artrite reumatoide.' },
  HEMATOLOG: { termo: 'Doença hematológica', texto: 'Doença do sangue ou da medula óssea, como anemias e distúrbios da coagulação.' },
  HEPATOPAT: { termo: 'Hepatopatia', texto: 'Doença do fígado.' },
  ACIDO_PEPT: { termo: 'Doença ácido-péptica', texto: 'Gastrite e úlcera ligadas ao ácido do estômago.' },
} satisfies Record<string, Verbete>;

export type ChaveClinica = keyof typeof termosClinicos;
