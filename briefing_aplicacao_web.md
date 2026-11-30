# Briefing: aplicação web do protótipo de triagem de arboviroses

**Para:** o agente que vai construir a aplicação.
**De:** João Victor Costa Andrade, autor do TCC.
**Contexto:** este documento é autossuficiente. Leia inteiro antes de escrever código. Onde ele for omisso, pergunte em vez de inventar, em especial sobre números: **nenhum valor de desempenho pode ser fabricado**, todos estão listados na seção 3.

**Revisão de 2026-11-30:** a primeira versão construída (página única, ficha abrindo a página, zero ícone, zero gráfico) ficou densa demais e não comunicava que havia um trabalho de pesquisa por trás. A seção 4 foi reescrita para um site de três páginas, com ícones de uma biblioteca aberta (Lucide) e gráficos dos resultados do TCC. A paleta de cor, a tipografia, a voz da redação (seção 5), a arquitetura (seção 6) e a segurança (seção 7) **não mudaram** e continuam valendo como antes.

---

## 1. O que é, em uma frase

Um instrumento de pesquisa, publicado na web, que recebe os sinais e sintomas de um caso suspeito de arbovirose, devolve a classificação do modelo entre dengue e chikungunya, e explica em texto corrido por que o modelo chegou ali.

Três públicos, nesta ordem de prioridade:

1. **A banca de avaliação do TCC**, que vai abrir o endereço durante ou depois da defesa e quer ver o sistema funcionando, não um folheto sobre ele.
2. **Profissionais de saúde e pesquisadores** que o autor eventualmente mostre o trabalho.
3. **Visitantes casuais**, que precisam entender em dez segundos que isto não é um serviço de diagnóstico.

## 2. O que ela precisa ter

Três páginas, e nada além delas (ver seção 4.1):

- **Início.** O que o sistema é, de onde vêm os dados, como o modelo decide, os resultados medidos em gráfico, e, com igual destaque, o que ele não faz.
- **Testar o modelo.** O instrumento: formulário de sinais e sintomas, a predição com as probabilidades, e a explicação gerada.
- **Equipe.** Autor e orientador, com vínculo institucional.

Não construa: blog, newsletter, depoimentos, preços, "comece agora", contador de usuários, chat, login. A ausência dessas coisas é parte do que faz o site parecer um trabalho acadêmico sério e não um produto — ter três páginas com ícone e gráfico não é o mesmo que virar um produto comercial, desde que a seção 4.6 seja respeitada.

## 3. Números verdadeiros, para usar no site

Use estes, exatamente assim. Não arredonde para cima, não invente outros.

| O que | Valor |
|---|---|
| Base | SINAN, portal de Dados Abertos do Ministério da Saúde |
| Registros na união inicial | 9.822.671, em 124 colunas |
| Registros no conjunto final | 3.351.895, em 25 variáveis |
| Partição | 80/20 estratificada: 2.681.516 treino, 670.379 teste |
| Classes | Dengue 59,5% · Chikungunya 40,5% |
| Modelo | XGBoost, 100 estimadores |
| Acurácia no teste reservado | 0,7392 |
| Macro-F1 no teste reservado | 0,7186 |
| Revocação em Dengue | 0,8486 |
| **Revocação em Chikungunya** | **0,5786** |
| Limiar de referência calibrado | 0,56 (Macro-F1 0,7229; revocação em Chikungunya 0,6460) |
| Participação dos sinais clínicos | entre 78,75% e 93,57%, conforme a métrica |
| Explicações geradas e verificadas | 60, das quais 58 aprovadas após auditoria |
| Preferência humana pela explicação gerada | 16 de 20 casos |
| Modelo de linguagem | `openai/gpt-oss-120b`, pesos abertos, via GroqCloud |

**Exiba a revocação de 0,5786 em Chikungunya com o mesmo destaque da acurácia.** O modelo deixa passar 42% dos casos de chikungunya. Esconder isso contradiria o trabalho inteiro, que é sobre não maquiar número.

---

## 4. Direção visual

### 4.1 O conceito

**Três páginas, não uma ficha isolada.**

A primeira versão deste briefing pedia uma página única em que o formulário clínico abria o site, sem herói, sem ícone, sem gráfico. Na prática isso ficou denso demais e não comunicava, antes do envio, que existe um trabalho de pesquisa inteiro por trás do formulário: os dados, o modelo, os resultados medidos. A revisão de 2026-11-30 corrige isso com três páginas:

1. **Início** (`/`) — explica o projeto: o que é, de onde vêm os dados, como o modelo decide, os resultados medidos (com gráficos) e o que o sistema não faz. Termina com uma chamada para a página de teste.
2. **Equipe** (`/equipe`) — autor e orientador, com vínculo institucional.
3. **Testar o modelo** (`/testar`) — o instrumento: a ficha de sinais e sintomas, a tela de carregamento e a tela de resultado. É o que era a página única inteira na primeira versão deste briefing.

O que **não muda**: nenhum número novo, nenhuma cor nova, nenhuma fonte nova. O site ganha estrutura de navegação e elementos gráficos (ícones, gráficos de resultado), mas continua sendo reconhecível como o instrumento de pesquisa que é, não um produto. A seção 4.6 lista o que continua proibido.

### 4.1.1 Ícones

Use a biblioteca **Lucide** (ISC, código aberto, https://lucide.dev), self-hosted como *sprite* SVG (símbolos com `<symbol id="icon-NOME">`, referenciados com `<use href="#icon-NOME">`), nunca via CDN de terceiro em tempo de execução. Não existe ícone literal de mosquito na biblioteca: use `bug` como substituto semântico na página Início, em tamanho grande, na cor `--tinta` ou `--dengue`/`--chik` conforme o contexto — ele é um elemento gráfico de apoio, não uma ilustração realista, e isso é aceitável.

Ícones são permitidos ao lado de:
- cada sinal/sintoma e comorbidade na ficha (um ícone por rótulo, ver mapeamento no README do frontend);
- os itens de navegação e os cartões de estatística da página Início;
- os passos da tela de carregamento e os indicadores de resultado (faixa incerta, verificação aprovada).

Ícones **nunca** substituem o rótulo em texto: são decoração ao lado do texto, nunca no lugar dele (requisito de acessibilidade, ver seção 8). Use sempre `aria-hidden="true"` no SVG do ícone.

### 4.1.2 Gráficos

A página Início precisa mostrar, em gráfico (não só em tabela), os números da seção 3: distribuição de classes, acurácia/Macro-F1, precisão/revocação/F1 por classe (com a revocação de Chikungunya tão visível quanto a acurácia, conforme a seção 3 exige), e a faixa de participação dos sinais clínicos. Construa os gráficos com SVG ou `<canvas>` desenhado à mão a partir dos números de `modelo/metadados.json`, sem biblioteca de gráficos nem CDN: são poucos gráficos, simples (barra e faixa), e não justificam a dependência. Todo gráfico leva o número escrito ao lado ou dentro da barra — nunca comunique só por cor ou só por altura de barra.

### 4.2 Cor

Seis valores, e **uma regra que vale mais que eles**: cor só significa classe ou incerteza. Nunca decora. Se um elemento não representa dengue, chikungunya ou a faixa de indecisão, ele é neutro.

```
--papel      #EDEFEA   fundo, cinza-esverdeado frio (NÃO é creme)
--tinta      #15211F   texto, verde-preto profundo
--grade      #C9CEC6   réguas, divisórias, contorno de campo
--dengue     #B5342C   tijolo denso. Só para a classe Dengue.
--chik       #1F5E6B   azul-petróleo. Só para a classe Chikungunya.
--incerto    #C8862A   âmbar. Só para a faixa de 45% a 55%.
```

Por que essas e não outras: as duas classes precisam de cores que nunca se confundam entre si nem com estado de interface, porque elas aparecem na barra de probabilidade, na lista de atribuições e no texto. Tijolo e petróleo são distinguíveis também em deuteranopia, que o azul-contra-verde usual não garante. O âmbar fica reservado à faixa de indecisão porque, no trabalho, essa faixa tem regra própria: quando a probabilidade cai entre 45% e 55%, a explicação é obrigada a declarar que a distinção é incerta. A interface deve mostrar isso, não escondê-lo atrás de uma barra bonita.

Modo escuro: inverta `--papel` para `#121917` e `--tinta` para `#E3E7E0`, e **clareie as duas cores de classe** para `#D45B50` e `#3E8C9C`, mantendo o contraste. Não troque as matizes.

### 4.3 Tipografia

Duas famílias, com papéis que carregam o argumento do trabalho:

- **Archivo** (Google Fonts) para toda a interface, rótulos de campo, números e tabelas. Grotesca, de desenho fechado e econômico, com bom comportamento em corpo pequeno e em português acentuado. Ative `font-variant-numeric: tabular-nums` em tudo que for número, porque probabilidades em colunas precisam alinhar.
- **Source Serif 4** (Google Fonts) **exclusivamente para a explicação gerada**, em corpo 18px, entrelinha 1,65, medida de no máximo 68 caracteres.

A troca de sans para serif é o único momento em que a página muda de voz, e marca exatamente a transição de que o trabalho trata: até ali havia dados e números; dali em diante há um texto escrito para uma pessoa ler. Não use a serifa em nenhum outro lugar. Se usar, o efeito se perde.

Escala: 13 / 15 / 18 / 22 / 30 / 44. Pesos: 400 e 600 na Archivo, 400 e 600 na Source Serif. Nada de 300, que fica ilegível no cinza do fundo.

### 4.4 Estrutura e alinhamento

Tudo alinhado à esquerda. Nada centralizado, exceto números dentro de células de tabela (à direita) e, na página Início, o ícone e o título dentro do bloco de abertura. Centralizar um formulário clínico o faz parecer anúncio — isso continua valendo para a ficha em `/testar`.

Cabeçalho (as três páginas compartilham o mesmo): marca à esquerda (ícone `bug` + "Triagem de Arboviroses"), navegação à direita com três itens — Início, Equipe, Testar o modelo —, o item da página atual marcado por sublinhado ou peso 600, nunca por cor isolada.

```
┌──────────────────────────────────────────────────────────────────────┐
│  🦟 Triagem de Arboviroses            Início   Equipe  [Testar ►]    │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│   🦟  Triagem entre dengue e chikungunya                             │
│       Instrumento de pesquisa de apoio à decisão. Não substitui      │
│       avaliação médica.                        [ Testar o modelo ]  │
│                                                                      │
│  O QUE É                                                             │
│  três parágrafos: o que é, a base de dados, o modelo e a explicação  │
│                                                                      │
│  OS DADOS                              ┌──────┐┌──────┐┌──────┐     │
│  cartões com ícone: base, registros,   │ 🗂️   ││ 🧪   ││ 📊   │     │
│  partição, distribuição de classes     │ ...  ││ ...  ││ ...  │     │
│                                         └──────┘└──────┘└──────┘     │
│                                                                      │
│  RESULTADOS MEDIDOS                                                  │
│  Acurácia  [▓▓▓▓▓▓▓▓░░] 73,9%      Macro-F1  [▓▓▓▓▓▓▓░░░] 71,9%     │
│  Revocação Dengue       [▓▓▓▓▓▓▓▓░░] 84,9%                           │
│  Revocação Chikungunya  [▓▓▓▓▓░░░░░] 57,9%   ← mesmo destaque        │
│  Sinais clínicos respondem por 78,8%–93,6% da importância do modelo │
│                                                                      │
│  O QUE O SISTEMA NÃO FAZ                                             │
│  lista honesta de limitações, 4 itens no mínimo                      │
│                                                                      │
│                        [ Testar o modelo com um caso ]               │
└──────────────────────────────────────────────────────────────────────┘
```

Página `/testar`, duas colunas assimétricas como antes: a ficha ocupa a coluna maior à esquerda, o resultado fica à direita, e **a coluna do resultado começa visível e vazia**, com uma instrução, em vez de só aparecer depois do envio.

```
┌──────────────────────────────────────────────────────────────────────┐
│  🦟 Triagem de Arboviroses            Início   Equipe  [Testar ►]    │
├──────────────────────────────────────────────────────────────────────┤
│  Marque os sinais e sintomas do caso. O modelo devolve a             │
│  classificação e explica em que se apoiou.                           │
│                                                                      │
│ ┌────────────────────────────────────┐ ┌───────────────────────────┐ │
│ │ SINAIS E SINTOMAS                  │ │ RESULTADO                 │ │
│ │ 🌡️┌──┐febre    🦴┌──┐mialgia        │ │                           │ │
│ │ 🧠┌──┐cefaleia 〜┌──┐exantema       │ │ Preencha a ficha ao lado  │ │
│ │ 💧┌──┐vômito   🙁┌──┐náusea         │ │ e analise o caso. Nada    │ │
│ │ 🦴┌──┐dor costas👁┌──┐dor retro-orb.│ │ do que você digitar é     │ │
│ │ 👁┌──┐conjuntiv. 🦴┌──┐artralgia    │ │ armazenado.               │ │
│ │ 🦴┌──┐artrite  💧┌──┐petéquias      │ │                           │ │
│ │ 🧪┌──┐leucopenia ⚡┌──┐prova laço    │ │  (estado vazio, inicial) │ │
│ │                                    │ │                           │ │
│ │ COMORBIDADES                       │ │  ── depois do envio: ──  │ │
│ │ (ícone)┌──┐diabetes  ┌──┐hiperten. │ │  Dengue   [▓▓▓▓▓▓▓░░░]74%│ │
│ │ (ícone)┌──┐renal     ┌──┐autoimune │ │  Chikung. [▓▓▓░░░░░░░]26%│ │
│ │ (ícone)┌──┐hematológ.┌──┐hepatopat.│ │                           │ │
│ │ (ícone)┌──┐ácido-pépt.             │ │  O que pesou              │ │
│ │                                    │ │   artralgia ausente  →D   │ │
│ │ DADOS DO CASO                      │ │   dor retro-orbital  →D   │ │
│ │ idade [__] sexo [___] gestação[__] │ │   febre presente     →D   │ │
│ │ mês do 1º sintoma [________]       │ │   cefaleia ausente   →C   │ │
│ │                                    │ │                           │ │
│ │          [ Analisar o caso ]       │ │  ╌╌╌ serifa a partir daqui│ │
│ └────────────────────────────────────┘ │  A classificação apontou  │ │
│                                        │  dengue, com 74% ...      │ │
│                                        └───────────────────────────┘ │
├──────────────────────────────────────────────────────────────────────┤
│  AVISO  Apoio à decisão. Não é diagnóstico e não substitui a         │
│  avaliação médica. Acerta 74% dos casos e deixa passar 42% das       │
│  chikungunyas.                                                       │
└──────────────────────────────────────────────────────────────────────┘
```

Em telas estreitas as colunas empilham, a ficha primeiro, e o resultado rola para a vista quando chega. Gutter lateral de 16px, sem rolagem horizontal.

A grade de caixas de seleção continua o elemento característico da ficha: caixas quadradas de 20px, contorno de 1,5px em `--grade`, preenchimento sólido na cor da tinta quando marcada, com o ícone do sinal à esquerda do rótulo. Nada de interruptores deslizantes, que pertencem a configurações de aplicativo, não a ficha clínica. Cartões (estatística, resultado, limitação) usam borda de 1,5px em `--grade` e cantos retos ou com raio mínimo (até 4px) — nunca sombra, nunca gradiente, nunca o mesmo raio arredondado "de componente de design system" citado na seção 4.6.

### 4.5 Movimento

Dois momentos orquestrados, não um só:

1. **Tela de carregamento**, em `/testar`, entre o envio e a resposta: substitui a coluna de resultado por uma sequência curta de frases de progresso (abaixo), cada uma visível por ~700ms antes de ceder à próxima, com um ícone `loader-circle` girando via CSS (`@keyframes`, não GIF). Se a resposta do servidor chegar antes da sequência terminar, corte direto para o resultado — a sequência nunca atrasa a resposta real, só preenche a espera de forma honesta sobre o que está acontecendo:
   1. "Classificando o caso…"
   2. "Calculando os fatores que mais pesaram (SHAP)…"
   3. "Redigindo a explicação…"
2. **Revelação do resultado**: a coluna da direita se resolve de cima para baixo, barra de probabilidade primeiro, atribuições depois, texto por último, em cerca de 600ms no total. É a sequência do raciocínio do sistema, e ver essa ordem ensina como ele funciona.

Nada mais se move. Sem entrada com deslizamento em cada seção ao rolar, sem transição de sombra ao passar o mouse nos cartões. Respeite `prefers-reduced-motion`: a tela de carregamento mostra uma única frase estática ("Classificando e redigindo a explicação") e a revelação do resultado exibe tudo de uma vez.

### 4.6 O que não fazer, explicitamente

Estes são os sinais que denunciam página gerada por IA, e o cliente recusa todos — a revisão de 2026-11-30 liberou ícones e gráficos (seção 4.1.1 e 4.1.2), mas não liberou nada desta lista:

- Fundo creme perto de `#F4F1EA` com serifa de alto contraste e acento terracota perto de `#D97757`.
- Fundo quase preto com um único acento verde-ácido ou vermelhão.
- Cartões com o mesmo raio de borda arredondado em tudo **e** sombra cinza suave debaixo de cada um **e** lavagem de gradiente como decoração — as três juntas são a assinatura do problema. Cartões com borda reta ou raio pequeno (até 4px) e sem sombra, como pede a seção 4.4, não caem nesta proibição.
- Rótulo sobrescrito em CAIXA ALTA espaçada acima de cada título.
- Cadeias de metadados unidas por ponto do meio, no padrão "A · B · C" (a marca do cabeçalho, "Triagem de Arboviroses", não é uma cadeia de metadados e pode ficar como está).
- Construções do tipo "PALAVRA — fragmento" com travessão espaçado.
- Preto amaciado (`#0B0B0B`, `#111`) no lugar de preto.
- Monoespaçada para rótulos pequenos de dado.
- Seta "→" colada ao texto de botão e de link.
- Marcadores numerados 01 / 02 / 03 em conteúdo que não é sequência.
- Destacar uma palavra do título em itálico ou em outra cor.
- Ícone decorativo sem rótulo em texto ao lado (todo ícone desta revisão acompanha uma palavra, nunca substitui uma).
- Gráfico que comunica só por cor ou só por altura/comprimento de barra, sem o número escrito.
- Foto de banco de imagem, ilustração realista de mosquito ou de profissional de saúde, mascote fofo. O ícone `bug` da seção 4.1.1 é um símbolo esquemático, não uma ilustração.

Observação sobre a seta: a flecha **é permitida** na lista de atribuições, onde `artralgia ausente → Dengue` significa literalmente "empurra para", que é informação. Proibida em botão e em link.

---

## 5. Redação da interface

Voz: direta, em português do Brasil, frase afirmativa, sem adjetivo de venda. O sistema nunca se elogia.

| Onde | Escreva | Não escreva |
|---|---|---|
| Botão principal | Analisar o caso | Enviar · Começar agora |
| Estado vazio | Preencha a ficha ao lado e analise o caso. | Nenhum resultado ainda |
| Carregando | Classificando e redigindo a explicação | Processando com IA… |
| Erro de limite | Você atingiu o limite de análises por minuto. Tente de novo em N segundos. | Ops! Algo deu errado |
| Erro do serviço | A explicação em linguagem natural está indisponível. A classificação e os fatores abaixo continuam válidos. | Erro 500 |
| Faixa incerta | As duas doenças estão praticamente empatadas neste caso. A classificação não deve orientar conduta sozinha. | Confiança baixa |

Nunca use as palavras **diagnóstico**, **diagnosticar** ou **paciente** referindo-se a quem usa o site. Use **caso**, **classificação**, **apoio à decisão**.

A seção "o que o sistema não faz" é obrigatória e deve conter, no mínimo: que não é diagnóstico; que a adequação clínica das explicações não foi avaliada por profissional de saúde; que o modelo deixa passar 42% das chikungunyas; que os dados são retrospectivos de notificação, sem validação em serviço.

---

## 6. Arquitetura

```
navegador (estático)  ──POST /api/analisar──▶  backend (FastAPI)
                                                 │
                                                 ├─ XGBoost (modelo.json)
                                                 ├─ SHAP TreeExplainer
                                                 ├─ gerador determinístico  ← reserva
                                                 └─ GroqCloud (chave no servidor)
```

**O frontend nunca fala com a Groq.** A chave vive só no servidor, em variável de ambiente, e nunca aparece no pacote enviado ao navegador nem em repositório.

### 6.1 O pacote que o autor fornece

O autor entrega uma pasta `export_app/`, produzida pelo roteiro
`scripts/15_exporta_modelo.py`. Ela contém cinco arquivos:

| Arquivo | O que é |
|---|---|
| `modelo_xgboost.json` | o classificador treinado, formato nativo do XGBoost |
| `features.json` | **a ordem obrigatória** das 25 colunas, com tipo, domínio e rótulo legível de cada uma, além do agrupamento para a interface |
| `metadados.json` | limiar adotado, mapeamento de classes, faixa de incerteza, métricas medidas e as limitações que devem ser exibidas |
| `casos_de_verificacao.json` | 20 casos com a probabilidade esperada |
| `camada_de_texto.py` | o *prompt* e o gerador determinístico de reserva, em módulo importável sem efeito colateral |

Além da pasta, uma variável de ambiente: `GROQ_API_KEY`. Se algo faltar, pare e peça. Não treine um modelo substituto, não invente pesos, não reescreva o *prompt*.

**Na partida da aplicação, valide contra `casos_de_verificacao.json`.** Para cada caso, monte o vetor percorrendo `features.json["ordem"]`, chame `predict_proba` e compare com `probabilidade_dengue`, com tolerância de 1e-5. Se divergir, **não suba**: a ordem das colunas está errada ou o modelo é outro. Esse teste existe porque trocar duas colunas produz predição errada em silêncio, sem nenhum erro, e é a falha mais provável ao servir o modelo em outro processo.

Monte o vetor **percorrendo a lista `ordem`**, nunca iterando um dicionário.

### 6.2 Endpoint único

`POST /api/analisar`

Corpo, esquema fechado e rígido:

```json
{
  "sinais": { "FEBRE": 0|1, "MIALGIA": 0|1, ...21 chaves booleanas },
  "idade": 0..120,
  "sexo": "M"|"F"|"I",
  "gestacao": 1|2|3|4|5|6|9,
  "mes_sintoma": 1..12
}
```

Resposta:

```json
{
  "classe": "Dengue"|"Chikungunya",
  "probabilidades": { "Dengue": 0.0..1.0, "Chikungunya": 0.0..1.0 },
  "faixa_incerta": true|false,
  "atribuicoes": [ { "rotulo": "artralgia", "valor": "ausente",
                     "empurra_para": "Dengue", "peso": "alto",
                     "natureza": "clinica"|"nao clinica" } ],
  "explicacao": "texto",
  "origem_explicacao": "modelo"|"referencia",
  "verificacao": { "aprovada": true|false, "criterios_falhos": [] }
}
```

`faixa_incerta` é verdadeiro quando a probabilidade da classe predita fica entre 0,45 e 0,55. A interface muda de cor para `--incerto` e exibe o aviso correspondente.

Use o limiar **0,56**, não 0,5, e diga isso na seção sobre o trabalho.

### 6.3 Reaproveite o que já existe

Boa parte do que o backend precisa já vem pronta no pacote ou nos scripts:

| De onde | O que | Para quê |
|---|---|---|
| `export_app/camada_de_texto.py` | `SISTEMA` (o *prompt*) e `explicacao_referencia()` | geração e reserva. Importável, sem efeito colateral. |
| `export_app/features.json` | rótulos legíveis, domínios, agrupamento | montar a ficha e descrever as atribuições |
| `scripts/11_verifica_explicacoes.py` | `normaliza()`, `posicao()`, os cinco critérios | verificação antes de devolver |

**Não reescreva o *prompt*.** Ele passou por duas revisões documentadas na monografia, e a redação atual é resultado de achado experimental: enviar os valores numéricos das contribuições fazia o modelo reproduzi-los no texto, e proibir por instrução funcionou mal. A solução foi parar de enviar o número. O módulo traz o hash do *prompt*; registre-o no log de partida, para que se saiba qual versão gerou cada texto.

Atenção a um detalhe: os scripts `09`, `10` e `14` **não são importáveis**. Eles montam o Google Drive e executam a análise inteira ao serem carregados. Por isso o `camada_de_texto.py` existe, com os trechos extraídos. Do script `11` você pode copiar as funções, que são puras.

---

## 7. Segurança

Esta seção não é opcional. O endpoint chama um serviço pago por cota e devolve texto gerado, que são os dois alvos preferidos de abuso.

### 7.1 A defesa mais forte é estrutural

**Nenhum texto livre do usuário chega ao modelo de linguagem, nunca.** A entrada é um esquema fechado de 21 booleanos mais quatro campos enumerados. O servidor monta o *prompt* a partir de valores validados, nunca por concatenação do que veio da rede.

Isso elimina injeção de *prompt* por construção, e não por filtro. É o mesmo princípio que resolveu, no trabalho, o problema do modelo reproduzir números: não adianta proibir, tem que não enviar. Se em algum momento surgir a ideia de aceitar um campo "observações" em texto livre, recuse: ela destrói esta garantia.

### 7.2 Validação de entrada

- Rejeite qualquer chave não prevista, em vez de ignorá-la.
- Rejeite valores fora do domínio. Idade fora de 0 a 120, mês fora de 1 a 12, booleano que não seja 0 ou 1.
- Exija `Content-Type: application/json` e limite o corpo a 4 KB.
- Rejeite corpo com profundidade de aninhamento acima de 3.

### 7.3 Limitação de taxa, em três camadas

| Camada | Limite | Resposta |
|---|---|---|
| Por IP, curto | 5 análises por minuto | 429 com `Retry-After` |
| Por IP, diário | 50 análises por dia | 429 |
| Global diário | teto configurável, abaixo da cota da Groq | 503, e cai para o gerador de reserva |

O teto global existe porque a camada gratuita da Groq limita **tokens por dia**: na execução de novembro de 2026 o teto observado foi de 200.000 tokens para o `gpt-oss-120b`, e 209 chamadas consumiram 199.355. Cerca de 950 tokens por caso. Dimensione o teto global por isso e **nunca deixe o site derrubar a cota em uma tarde**.

Implemente como *token bucket* em memória se houver uma só instância, ou em Redis se houver mais. Chaveie por IP tratado com cuidado atrás de proxy: leia `X-Forwarded-For` apenas se o proxy for de confiança e configurado, senão use o IP da conexão.

### 7.4 Verificação humana leve

Adicione Cloudflare Turnstile em modo invisível no botão de análise, validando o *token* no servidor. É gratuito, não exige que ninguém clique em semáforo e barra a maior parte do abuso roteirizado. Se não quiser dependência de terceiro, use prova de trabalho no cliente, com dificuldade ajustável, o que é menos eficaz mas não envia nada para fora.

### 7.5 Degradação, não falha

Se a Groq falhar, estourar o tempo ou atingir a cota, **devolva a explicação do gerador determinístico**, com `origem_explicacao: "referencia"`, e diga na interface que a redação em linguagem natural está indisponível no momento. O gerador de reserva já existe no script 10, é instantâneo e não depende de rede.

Isso é mais do que robustez: o gerador determinístico é a condição de controle do experimento da monografia, e vê-lo em produção como reserva é coerente com o trabalho.

Disjuntor: após 5 falhas seguidas da Groq, pare de chamá-la por 5 minutos.

### 7.6 Verificar antes de devolver

Antes de mandar ao navegador, rode sobre o texto gerado os cinco critérios do script 11. Se reprovar em alucinação de sinal ou em fidelidade numérica, **descarte o texto e devolva o do gerador de reserva**. São as duas falhas que importam: inventar sintoma e inventar número. Reprovação nos outros três critérios pode passar, registrada em `verificacao.criterios_falhos`.

### 7.7 Cabeçalhos e transporte

- HTTPS obrigatório, com HSTS.
- `Content-Security-Policy` restritiva: `default-src 'self'`, sem `unsafe-inline`. Fontes do Google Fonts precisam de entrada explícita em `font-src` e `style-src`; se incomodar, hospede as fontes localmente, que é melhor.
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` negando câmera, microfone e geolocalização.
- CORS restrito à origem do próprio site. Não use `*`.
- Tempo limite de 30 segundos na chamada à Groq, e de 35 na requisição inteira.

### 7.8 Dados e LGPD

- **Não armazene submissões.** Nada de banco de dados de casos.
- Se registrar log, registre contagens agregadas e código de erro. Nunca o conjunto de sintomas, nunca o IP junto do conteúdo.
- Declare isso na interface, no estado vazio, em uma linha: nada do que for digitado é armazenado.
- Como não há dado pessoal armazenado nem identificável, não há tratamento de dado sensível de saúde a declarar. Mantenha assim: é a razão de não haver banco.

### 7.9 Erros

Mensagem genérica para fora, detalhe só no log do servidor. Nunca devolva rastreamento de pilha, caminho de arquivo, nome de biblioteca ou versão. Desligue a documentação automática da API em produção, ou proteja-a.

---

## 8. Qualidade mínima

- Responsivo até 360px de largura, sem rolagem horizontal.
- Foco de teclado visível em todo controle. A grade de caixas de seleção precisa ser navegável por Tab e marcável por Espaço.
- Contraste mínimo 4,5:1 em texto, 3:1 em elemento de interface. Verifique as duas cores de classe sobre o fundo nos dois modos.
- A barra de probabilidade não pode comunicar só por cor: traga o número ao lado, sempre.
- `<html lang="pt-BR">`.
- Teste com leitor de tela ao menos o fluxo principal: marcar sintomas, analisar, ler o resultado.
- Sem dependência de CDN para o que for essencial. Se usar CDN, fixe versão exata e use SRI.

## 9. Entrega

Um repositório com:

```text
/app          frontend estático: index.html (Início), equipe.html, testar.html,
              /app/assets/icons-sprite.svg (ícones Lucide self-hosted)
/api          backend FastAPI
/export_app   o pacote do autor, versionado como está, sem editar
Dockerfile
README.md     como rodar local, variáveis de ambiente, como publicar
```

Sem chave, sem `.env` versionado, com `.env.example` listando as variáveis.

## 10. Como saber se ficou bom

Quatro perguntas. Se alguma responder não, refaça antes de entregar.

1. Alguém que abra o endereço entende em dez segundos que isto classifica dengue contra chikungunya e **não** dá diagnóstico?
2. A limitação de 42% de chikungunya perdida aparece sem precisar procurar?
3. Trocando o conteúdo por outro assunto qualquer, o desenho ainda funcionaria? **Se sim, está genérico demais.** Ele deveria depender da ficha clínica, das duas classes e da faixa de incerteza.
4. Dá para esgotar a cota diária da Groq com um laço de dez linhas? Se der, a limitação de taxa não está pronta.
