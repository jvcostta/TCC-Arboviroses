# Resumo dos resultados do TCC: da coleta ao modelo atual

**Autor:** João Victor Costa Andrade. **Orientador:** Prof. Dr. Glauco Vitor Pedrosa. UnB, FGA, 2026.
**Tema:** triagem entre Dengue e Chikungunya a partir do SINAN, com camada de explicação em linguagem natural.

**Para que serve este arquivo.** É a fonte única de fatos para montar prompts e textos posteriores (aplicação web, site, apresentação, resumo). Tudo aqui foi extraído de `metodologia.tex`, `resultados.tex`, `apresentacao_final.md`, das saídas CSV/JSON em `auditoria/`, `eda/`, `experimento_abc/`, `ablacao_sensiveis/`, `confundimento_mes/`, `modelos_finais/`, `avaliacao_humana/` e dos scripts `01` a `15`. Nenhum valor foi estimado ou arredondado por conta própria. A seção 13 lista as divergências que encontrei entre as fontes; leia-a antes de reutilizar um número.

**Convenções.** Números no formato brasileiro (vírgula decimal, ponto de milhar) no texto corrido; nas tabelas também. Classe 0 = Chikungunya, classe 1 = Dengue (a classe positiva do modelo é Dengue).

---

## 0. Números canônicos (consulta rápida)

| O que | Valor |
|---|---|
| Fonte | SINAN, portal de Dados Abertos do Ministério da Saúde (grupo `arboviroses`) |
| Arquivos originais | 15 CSV: `DENGBR24-26`, `CHIKBR21-26`, `ZIKABR21-26` |
| Registros na união inicial | 9.822.671, em 124 colunas (esquemas unidos) |
| Base balanceada na camada de ETL | 3.511.662 registros, 121 colunas |
| Base `dataset_pronto_para_ML_v3.csv` | 3.511.644 registros, 27 colunas (26 variáveis + alvo) |
| Base de modelagem (sem Zika) | 3.351.895 registros, 26 colunas (25 variáveis + alvo) |
| Classes na base de modelagem | Dengue 1.992.947 (59,46%) · Chikungunya 1.358.948 (40,54%) |
| Partição | 80/20 estratificada, `random_state=42` |
| Treino | 2.681.516 (Dengue 1.594.358 · Chikungunya 1.087.158) |
| Teste reservado | 670.379 (Dengue 398.589 · Chikungunya 271.790) |
| Modelo | XGBoost, `n_estimators=100`, `tree_method='hist'`, `random_state=42` |
| Acurácia no teste (limiar 0,50) | 0,7392 |
| Macro-F1 no teste (limiar 0,50) | 0,7186 |
| Precisão / Revocação / F1, Chikungunya | 0,7227 / **0,5786** / 0,6427 |
| Precisão / Revocação / F1, Dengue | 0,7471 / 0,8486 / 0,7946 |
| Chikungunya classificada como Dengue | 114.529 casos, 42,1% da classe |
| Dengue classificada como Chikungunya | 60.339 casos, 15,1% da classe |
| Limiar de referência calibrado | 0,56 (acurácia 0,7353; Macro-F1 0,7229; rev. Chik. 0,6460; rev. Dengue 0,7962) |
| Faixa de incerteza | probabilidade da classe predita entre 0,45 e 0,55 |
| Participação clínica no modelo | 93,57% por ganho; 78,75% por SHAP |
| Variáveis do topo | artralgia, dor retro-orbital, artrite |
| Explicações geradas | 60; 56 aprovadas pelo verificador (93,3%); 58 após auditoria manual (2 falsos positivos) |
| Preferência humana pela explicação gerada | 16 de 20 casos (IC95% Wilson 58,4% a 91,9%; binomial exato p = 0,012) |
| Modelo de linguagem | `openai/gpt-oss-120b`, pesos abertos, GroqCloud, temperatura 0,2, execução em 12/11/2026 |

---

## 1. Linha do tempo do trabalho

1. **TCC-1.** União de três bases (Dengue, Chikungunya, Zika), seis classificadores, acurácia de 0,97 com kNN. Suspeita de vazamento.
2. **Detecção do primeiro vazamento.** `CLASSI_FIN` e outras variáveis de desfecho. Acurácia cai de 0,97 para ~0,73.
3. **Detecção do segundo vazamento.** 19 campos de exame confirmatório, cuja solicitação já revela a hipótese diagnóstica.
4. **Achado da Zika.** O bloco clínico não existe nos arquivos de Zika. O F1 de 0,62 da Zika era artefato. Escopo reduzido a Dengue × Chikungunya.
5. **Duas decisões medidas.** Remoção de `CS_RACA` (proxy de região) e teste de confundimento do mês.
6. **Seleção do modelo.** Seis algoritmos, validação cruzada k=5, XGBoost vence; teste reservado avaliado uma única vez.
7. **Calibração do limiar** sobre o treino (0,56).
8. **SHAP** sobre o modelo final, confrontado com a prevalência observada na análise exploratória.
9. **Camada de explicação** com LLM de pesos abertos, gerador determinístico de controle, verificador de cinco critérios, avaliação humana pareada.
10. **Exportação do modelo** para a aplicação (`scripts/15_exporta_modelo.py`).

---

## 2. Coleta dos dados

### 2.1 Origem

- Portal de Dados Abertos do Ministério da Saúde, mantido a partir do SINAN: `https://dadosabertos.saude.gov.br/dataset?groups=arboviroses`.
- Três bases, uma por agravo: Dengue, Chikungunya, Zika.
- **Janela inicial:** triênio 2024 a 2026, os três agravos. Resultou em **9.063.003 registros**, dominados pela Dengue (epidemia de 2024).
- **Ampliação:** para aumentar as classes minoritárias, Chikungunya e Zika foram estendidas para 2021 a 2026; a Dengue ficou em 2024 a 2026.

### 2.2 Base consolidada (união)

| Agravo | Vigência | Registros |
|---|---|---|
| Dengue | 2024 a 2026 | 8.303.960 |
| Chikungunya | 2021 a 2026 | 1.358.962 |
| Zika | 2021 a 2026 | 159.749 |
| **Total** | | **9.822.671** |

- **Ferramenta:** ETL com Power Query e Modelo de Dados (Power Pivot) do Microsoft 365. Necessário para superar o limite de 1.048.576 linhas por planilha do Excel.
- Contagens residuais de 2023 existem por latência de notificação e digitação.

### 2.3 Esquema dos arquivos-fonte (verificado nos 15 CSV originais)

| Arquivos | Vigência | Colunas | Bloco clínico (21 variáveis) | Estável entre anos |
|---|---|---|---|---|
| DENGBR24, 25, 26 | 2024 a 2026 | 121 | 21/21 presente | sim |
| CHIKBR21 a 26 | 2021 a 2026 | 122 | 21/21 presente | sim |
| ZIKABR21 a 26 | 2021 a 2026 | 38 | **0/21 ausente** | sim |
| **União dos três esquemas** | | **124** | | |

- 124 = 122 + 2. As duas colunas só da Zika são `IN_VINCULA` e `TPUNINOT`. Dengue está contida em Chikungunya; `NU_LOTE_I` é a única coluna da Chikungunya ausente na Dengue.
- Os 21 campos do bloco clínico: `FEBRE, MIALGIA, CEFALEIA, EXANTEMA, VOMITO, NAUSEA, DOR_COSTAS, DOR_RETRO, CONJUNTVIT, ARTRITE, ARTRALGIA, PETEQUIA_N, LEUCOPENIA, LACO, DIABETES, HIPERTENSA, RENAL, AUTO_IMUNE, HEMATOLOG, HEPATOPAT, ACIDO_PEPT`.
- Preenchimento do bloco clínico por arquivo (amostra, `verificacao_fonte.csv`): CHIKBR21 96,62% · 22 98,14% · 23 88,45% · 24 85,70% · 25 98,55% · 26 96,72%; DENGBR24 **25,32%** · 25 97,59% · 26 92,47%; todos os ZIKABR com bloco ausente do cabeçalho.

### 2.4 Cabeçalho do arquivo consolidado exportado (121 colunas)

O arquivo `dataset_baseline_equilibrado.csv` tem a interseção dos esquemas de Dengue e Chikungunya. As três colunas não preservadas (`NU_LOTE_I`, `IN_VINCULA`, `TPUNINOT`) são campos de controle de fluxo, sem conteúdo clínico. Total na auditoria de cabeçalho: **3.511.662 registros** (Dengue 1.992.951 · Zika 159.749 · Chikungunya 1.358.962).

### 2.5 Balanceamento (random undersampling na camada de ETL)

- Somente a Dengue foi reduzida: de 8.303.960 para 1.992.951 registros. Chikungunya e Zika foram preservadas integralmente.
- Procedimento: amostra aleatória simples sem reposição (`random_state=42`), concatenada com as demais classes e embaralhada (`random_state=42`).
- Racional: registros reais de notificação compulsória; exemplos sintéticos (SMOTE) comprometeriam a integridade epidemiológica.
- O trecho de referência da monografia usa tamanho-alvo de 3.500.000; o total efetivo foi 3.511.662 (ver seção 13).
- Efeito: a Dengue passou de ~85% da união bruta para 56,75% da base preparada.

Contagem por ano do primeiro sintoma na base balanceada (`confundimento_mes/registros_por_ano.csv`):

| Ano | Chikungunya | Dengue |
|---|---|---|
| 2021 | 130.581 | 0 |
| 2022 | 271.494 | 0 |
| 2023 | 267.280 | 1.247 |
| 2024 | 427.553 | 1.579.050 |
| 2025 | 250.135 | 394.822 |
| 2026 | 11.127 | 17.828 |

Existem também registros de Chikungunya com ano de sintoma anterior a 2021 (erros de digitação na origem, de 1932 em diante, em contagens de 1 a 78 por ano).

---

## 3. Limpeza e seleção de variáveis: o funil de 124 para 27 colunas

A leitura foi feita em Google Colab com `usecols` do `pandas`. Uma auditoria de vacuidade (preenchimento por coluna) subsidiou o descarte. O funil tem **sete etapas sucessivas**, cada uma com critério próprio. O balanço fecha: 94 colunas descartadas nas etapas 2 a 7 + 27 mantidas = 121 colunas do arquivo consolidado.

| Etapa | Critério de descarte | Removidas | Restantes |
|---|---|---|---|
| (início) | União das três bases | | 124 |
| 1 | Colunas de controle de lote e vínculo não exportadas | 3 | 121 |
| 2 | Irrelevância clínica: geográficas, sociais/ocupacionais, datas de fluxo | 20 | 101 |
| 3 | Vazamento de desfecho e administrativas | 6 | 95 |
| 4 | Exames laboratoriais confirmatórios | 19 | 76 |
| 5 | Sinais de alarme, gravidade, hemorragia (pós-triagem) | 42 | 34 |
| 6 | Metadados de sistema e fluxo de retorno | 5 | 29 |
| 7 | Redundância com variável mantida | 2 | 27 |
| **Final** | **26 variáveis + alvo** | **97** | **27** |

### 3.1 Colunas removidas, por etapa

- **Etapa 1 (3):** `IN_VINCULA`, `NU_LOTE_I`, `TPUNINOT`.
- **Etapa 2 (20).**
  - Geográficas (11): `UF, SG_UF, SG_UF_NOT, MUNICIPIO, ID_MUNICIP, ID_MN_RESI, ID_PAIS, COPAISINF, COUFINF, COMUNINF, TPAUTOCTO`.
  - Sociais e ocupacionais (2): `ID_OCUPA_N, CS_ESCOL_N`.
  - Controle administrativo e datas (7): `ID_UNIDADE, ID_RG_RESI, ID_REGIONA, DT_NOTIFIC, DT_DIGITA, DT_INVEST, DT_ENCERRA`.
  - Justificativa: viés geográfico induz a memorizar regiões com epidemia; escolaridade e ocupação têm baixa relevância clínica; datas de fluxo não descrevem o estado clínico.
- **Etapa 3 (6):** `CLASSI_FIN, EVOLUCAO, HOSPITALIZ` (desfecho, consolidados só após a investigação), `NU_ANO` (contaminada pelo desenho temporal: Dengue só existe a partir de 2024), `SEM_NOT, TP_NOT` (administrativas). Preenchimento entre 68,68% e 100%.
- **Etapa 4 (19), exames confirmatórios:** `DT_CHIK_S1, DT_CHIK_S2, RES_CHIKS1, RES_CHIKS2, DT_PRNT, RESUL_PRNT, DT_SORO, RESUL_SORO, DT_NS1, RESUL_NS1, DT_VIRAL, RESUL_VI_N, DT_PCR, RESUL_PCR_, SOROTIPO, HISTOPA_N, IMUNOH_N, CRITERIO, CLINC_CHIK`. Preenchimento de 0,12% a 91,18%.
- **Etapa 5 (42), gravidade e evolução:** `ALRM_HIPOT, ALRM_PLAQ, ALRM_VOM, ALRM_SANG, ALRM_HEMAT, ALRM_ABDOM, ALRM_LETAR, ALRM_HEPAT, ALRM_LIQ, DT_ALRM, GRAV_PULSO, GRAV_CONV, GRAV_ENCH, GRAV_INSUF, GRAV_TAQUI, GRAV_EXTRE, GRAV_HIPOT, GRAV_HEMAT, GRAV_MELEN, GRAV_METRO, GRAV_SANG, GRAV_AST, GRAV_MIOC, GRAV_CONSC, GRAV_ORGAO, DT_GRAV, MANI_HEMOR, EPISTAXE, GENGIVO, METRO, PETEQUIAS, HEMATURA, SANGRAM, LACO_N, PLASMATICO, EVIDENCIA, PLAQ_MENOR, CON_FHD, COMPLICA, DT_INTERNA, DT_OBITO, DOENCA_TRA`. Preenchimento de 0,09% a 2,63%; preenchidas só quando o caso evolui mal e é reinvestigado, ou seja, depois da triagem.
- **Etapa 6 (5), metadados de sistema:** `TP_SISTEMA, NDUPLIC_N, CS_FLXRET, FLXRECEBI, MIGRADO_W`.
- **Etapa 7 (2), redundância:** `ANO_NASC` (redundante com `NU_IDADE_N`), `SEM_PRI` (redundante com `DT_SIN_PRI` e contaminada pelo mesmo desenho temporal de `NU_ANO`).

### 3.2 Etapa descartada pela auditoria

Uma "etapa 8" chegou a descartar `HEMATOLOG`, `HEPATOPAT` e `ACIDO_PEPT` por "prevalência residual". A auditoria desmentiu: `HEPATOPAT` (0,484%) é mais prevalente que `RENAL` (0,462%), que havia sido mantida, e as sete comorbidades têm o mesmo preenchimento (91,09%). A etapa foi suprimida e as sete comorbidades ficaram. No modelo final, as sete somam menos de 1,2% da importância. (Os CSV de `auditoria/` de 24/09 ainda mostram a versão de oito etapas; a monografia é a versão vigente.)

### 3.3 Conjunto resultante e histórico das duas passagens

- Primeira passagem (antes de achar o vazamento): `dataset_features_selecionadas.csv`, 27 colunas, ainda com as variáveis de desfecho e administrativas da etapa 3.
- Segunda passagem: removeu as seis colunas da etapa 3 e **reincorporou** três sinais clínicos: `CONJUNTVIT`, `ARTRITE`, `ARTRALGIA`. As três comorbidades revertidas completam o conjunto.
- Arquivo gerado: `dataset_pronto_para_ML_v3.csv`, 3.511.644 registros, 27 colunas totalmente numéricas.
- Duas reduções posteriores, ambas por evidência experimental: exclusão dos registros de Zika (linhas) e remoção de `CS_RACA` (coluna), chegando a 25 variáveis.

---

## 4. Variáveis do modelo (25 + alvo)

| Grupo | Variáveis | Tipo e domínio |
|---|---|---|
| Alvo | `ID_AGRAVO` | 0 = Chikungunya (A920/A92.0); 1 = Dengue (A90); 2 = Zika (A928, só nas etapas antigas) |
| Sinais clínicos (14) | `FEBRE, MIALGIA, CEFALEIA, EXANTEMA, VOMITO, NAUSEA, DOR_COSTAS, DOR_RETRO, CONJUNTVIT, ARTRALGIA, ARTRITE, PETEQUIA_N, LEUCOPENIA, LACO` | booleana {0,1}; 0 = ausente, ignorado ou nulo |
| Comorbidades (7) | `DIABETES, HIPERTENSA, RENAL, AUTO_IMUNE, HEMATOLOG, HEPATOPAT, ACIDO_PEPT` | booleana {0,1} |
| Sociodemográficas (3) | `NU_IDADE_N` | numérica contínua, idade em anos, 0 a 120 |
| | `CS_SEXO` | nominal: 0 = M, 1 = F, 9 = ignorado |
| | `CS_GESTANT` | nominal: 1, 2, 3 = trimestre; 4 = idade gestacional ignorada; 5 = não; 6 = não se aplica; 9 = ignorado (7 valores) |
| Temporal derivada (1) | `MES_SINTOMA` | ordinal cíclica 1 a 12, extraída de `DT_SIN_PRI` |

- Composição: 21 booleanas, 3 categóricas (2 nominais e 1 ordinal cíclica), 1 numérica.
- **Removida do conjunto final:** `CS_RACA` (4ª sociodemográfica; categórica, ausentes preenchidos com 9). Ver seção 8.
- Todas disponíveis no momento da triagem, que foi o critério de inclusão.

**Rótulos legíveis** (usados na interface e no prompt, de `15_exporta_modelo.py`): febre, mialgia, cefaleia, exantema, vômito, náusea, dor nas costas, dor retro-orbital, conjuntivite, artrite, artralgia, petéquias, leucopenia, prova do laço positiva, diabetes, hipertensão arterial, doença renal crônica, doença autoimune, doença hematológica, hepatopatia, doença ácido-péptica, idade, sexo, situação gestacional, mês de início.

**Agrupamento para a interface (`GRUPOS`):** `sinais_clinicos` (14), `comorbidades` (7), `dados_do_caso` (`NU_IDADE_N`, `CS_SEXO`, `CS_GESTANT`, `MES_SINTOMA`).

---

## 5. Pré-processamento (ordem do código)

1. **Nulos estruturantes.** Diagnóstico: `NU_IDADE_N` 0 nulos; `CS_SEXO` 11 (0,0003%); `DT_SIN_PRI` 6 (0,0002%). Os 17 nulos estão em 15 registros distintos; mais 3 registros com data não convertível. Total **18 registros removidos** (~0,0005%), por `dropna` (listwise deletion). Dengue 1.992.951 → 1.992.947; Chikungunya 1.358.962 → 1.358.948.
2. **Alvo.** CID-10 normalizado (sem espaços, maiúsculas) e mapeado para inteiro `int8` (tabela da seção 4).
3. **Sazonalidade.** `DT_SIN_PRI` convertida com `errors='coerce'`, novo `dropna`, extração do mês como `MES_SINTOMA` (`int8`), coluna de data descartada.
4. **Binarização** das 21 variáveis clínicas e de comorbidade: 1 = presente; 0 = ausente, ignorado ou nulo (`int8`). Decisão de imputação consciente: o bloco clínico tem 91,09% de preenchimento, e registros com bloco inteiro vazio viram "paciente sem nenhum sinal".
5. **Categóricas com ignorado.** `CS_GESTANT` e `CS_RACA` com ausentes preenchidos com 9, convenção do SINAN.
6. **Sexo e idade.** `CS_SEXO`: M → 0, F → 1, I → 9 (qualquer valor não previsto → 9). `NU_IDADE_N` forçada a numérica (`errors='coerce'`), terceiro `dropna`, e **decodificação do código composto do SINAN**: primeiro dígito = unidade (4 = anos, 3 = meses), três últimos = quantidade (exemplo: `4051` = 51 anos).
7. **Tipagem** em `int8`/`int16` para caber na RAM do Colab.

**Qualidade da idade.**

| Unidade | Significado | Tratamento | Registros | % |
|---|---|---|---|---|
| 0 | fora do padrão | 0,0 ano | 121 | 0,0034 |
| 1 | hora | 0,0 ano | 95 | 0,0027 |
| 2 | dia | 0,0 ano | 13.709 | 0,3904 |
| 3 | mês | quantidade / 12 anos | 21.682 | 0,6174 |
| 4 | ano | quantidade em anos | 3.476.055 | 98,986 |

As unidades 0, 1 e 2 viram idade zero: 13.925 registros (0,40%), recém-nascidos registrados como zero ano. Há códigos com quantidade fora de faixa (máximo observado 829 anos), erros de digitação não corrigidos; o percentil 99 da idade é 83 anos.

**Pré-processamento por família de algoritmo.**

| Tipo (qtd.) | Regressão Logística, Naive Bayes, kNN, SVM | Random Forest, XGBoost |
|---|---|---|
| Numérica contínua (1) | `StandardScaler` | nenhuma |
| Categórica nominal (2) e ordinal cíclica (1) | one-hot | nenhuma |
| Booleana (21) | passthrough | nenhuma |

`MES_SINTOMA` é cíclica (dezembro adjacente a janeiro), propriedade que o one-hot não preserva; seno/cosseno fica como trabalho futuro.

---

## 6. Primeiro vazamento: `CLASSI_FIN` e variáveis de desfecho

- **Indício:** a primeira rodada produziu métricas suspeitas (kNN com acurácia de **0,97**). Em diagnóstico diferencial com sintomas sobrepostos, desempenho quase perfeito indica vazamento.
- **Comprovação:** tabulação cruzada de cada variável com o alvo. `CLASSI_FIN` mapeia quase deterministicamente para o agravo, com cerca de 95% dos registros em associação unívoca:

| Código de `CLASSI_FIN` | Agravo associado |
|---|---|
| 10, 11, 12 | Dengue |
| 5, 13 | Chikungunya |
| 1, 2 | Zika |
| 9 (ignorado) | sem associação dominante |

- **Correção:** removidas `CLASSI_FIN, EVOLUCAO, HOSPITALIZ, NU_ANO, SEM_NOT, TP_NOT` e os campos de exame. A acurácia caiu de 0,97 para ~0,73, consistente entre os seis modelos.

## 7. Segundo vazamento: exames confirmatórios

A **solicitação** do exame é agravo-específica: NS1 só se pede sob suspeita de Dengue; sorologia S1/S2 sob suspeita de Chikungunya; neutralização (PRNT) sob suspeita de Zika. O campo preenchido já revela a hipótese de quem preencheu a ficha, independentemente do resultado. Dos 19 campos, 14 têm concentração acima de 90% e quatro acima de 99%. Nenhum é preenchido em registros de Zika.

| Variável | Dengue (%) | Chikungunya (%) | Zika (%) | Concentração máx. (%) |
|---|---|---|---|---|
| `DT_NS1` | 34,33 | 0,03 | 0,00 | 99,95 |
| `DT_CHIK_S2` | 0,00 | 0,32 | 0,00 | 99,82 |
| `DT_CHIK_S1` | 0,05 | 24,68 | 0,00 | 99,71 |
| `DT_SORO` | 15,13 | 0,09 | 0,00 | 99,58 |
| `DT_PRNT` | 0,01 | 1,86 | 0,00 | 99,24 |
| `HISTOPA_N` | 37,89 | 0,53 | 0,00 | 99,06 |
| `IMUNOH_N` | 37,93 | 0,53 | 0,00 | 99,06 |
| `RESUL_NS1` | 65,12 | 1,21 | 0,00 | 98,75 |
| `RESUL_SORO` | 54,93 | 1,22 | 0,00 | 98,51 |
| `CLINC_CHIK` | 0,66 | 62,94 | 0,00 | 98,49 |
| `RES_CHIKS1` | 0,60 | 38,57 | 0,00 | 97,78 |
| `RESUL_PRNT` | 0,58 | 26,04 | 0,00 | 96,85 |
| `RES_CHIKS2` | 0,58 | 25,70 | 0,00 | 96,82 |
| `SOROTIPO` | 3,34 | 0,46 | 0,00 | 91,47 |
| `DT_PCR` | 3,72 | 15,30 | 0,00 | 73,73 |
| `DT_VIRAL` | 0,25 | 0,73 | 0,00 | 66,98 |
| `RESUL_PCR_` | 46,20 | 35,24 | 0,00 | 65,78 |
| `RESUL_VI_N` | 44,13 | 35,51 | 0,00 | 64,57 |
| `CRITERIO` | 91,22 | 91,25 | 90,08 | 56,78 |

Segunda razão para o descarte: indisponibilidade. Sorologia, PCR e neutralização levam dias; o classificador atua na triagem.

---

## 8. Achado da Zika e mudança de escopo

- Os **159.749 registros de Zika** têm as 21 variáveis clínicas **inteiramente nulas**. Prevalência 0,00% em todas, contra 82,25% de febre na Dengue e 50,31% de artralgia na Chikungunya.
- **Causa estrutural:** a Zika é notificada por outro instrumento (38 colunas, sem o bloco de sinais e sintomas). A união por nome de coluna atribui nulo onde a coluna não existe, sem erro nem aviso. Controle: `CRITERIO` está preenchido em 90,08% dos registros de Zika, ou seja, os campos que a Zika de fato possui estão íntegros.
- **Consequência:** a binarização converte nulo em zero, e todo registro de Zika vira "paciente sem sinal algum". Esse grupo reúne **312.866 registros**, dos quais a Zika é 51,06%. O modelo aprendeu o padrão de não preenchimento, e a Zika alcançou **F1 = 0,62** sem nenhum sinal clínico contribuindo.
- **Bloco clínico inteiramente vazio, por agravo** (base de 3.511.662): Dengue 79.193 (3,97%); Chikungunya 73.924 (5,44%); Zika 159.749 (100%). No treino de 3 classes: Dengue 99.488 (6,24%); Chikungunya 85.271 (7,84%); Zika 127.799 (100%).
- **Por que a verificação usual não pegou:** a completude foi medida *marginalmente*. `FEBRE` tem 91,09% de preenchimento na união, mas 96,03% na Dengue, 94,56% na Chikungunya e **0,00% na Zika**. Regra extraída: verificar completude **condicionada à classe**, não agregada.
- **Teste antes do descarte (experimento C):** com as 5 variáveis comuns aos três arquivos, o F1 da Zika é **0,0223**, com revocação de 1,15%: dos 127.799 registros de Zika no treino, o modelo identifica 1.465.
- **Decisão:** escopo restrito a **Dengue × Chikungunya**, o par clinicamente mais difícil de distinguir e para o qual os dados existem. A exclusão passou de limitação a resultado do trabalho.

### 8.1 Remoção de `CS_RACA`

- No modelo de 26 variáveis, `CS_RACA` era a 3ª em importância, com **7,71%** do ganho, acima de `ARTRITE`. Na análise exploratória aparece em 7º por V de Cramér (0,1794).
- Interpretação: proxy de **região**, dada a distribuição geográfica desigual das duas doenças. Manter contradiria o descarte das colunas geográficas (etapa 2) e faria a explicação se ancorar na raça declarada.
- **Custo medido antes da decisão:** Macro-F1 de 0,7350 para 0,7186, perda de **0,0164** (2,23% relativo).
- Efeito colateral favorável: a participação de `ARTRALGIA` no ganho sobe de 45,06% para 54,07%.
- Sem informação clínica (experimento B), `CS_RACA` sozinha responde por 55,64% do ganho; no experimento C, por 48,60%.

---

## 9. Experimentos de ablação (XGBoost, validação cruzada k=5 sobre o treino)

| Exp. | Configuração | Classes | Variáveis | Registros | Acurácia | Macro-F1 | F1 Chik. | Rev. Chik. | F1 Dengue | Rev. Dengue |
|---|---|---|---|---|---|---|---|---|---|---|
| A | Dengue × Chik., conjunto completo | 2 | 26 | 2.681.516 | 0,7527 | 0,7350 | 0,6665 | 0,6097 | 0,8034 | 0,8501 |
| **A2** | **A sem `CS_RACA` (configuração final)** | 2 | 25 | 2.681.516 | 0,7394 | **0,7186** | 0,6420 | 0,5763 | 0,7951 | 0,8506 |
| A3 | A2 sem `MES_SINTOMA` | 2 | 24 | 2.681.516 | 0,7237 | 0,6988 | 0,6124 | n/d | 0,7853 | n/d |
| B | Apenas 5 variáveis não clínicas | 2 | 5 | 2.681.516 | 0,6643 | 0,6284 | 0,5128 | 0,4357 | 0,7439 | 0,8202 |
| C | 3 classes, 5 variáveis comuns | 3 | 5 | 2.809.315 | 0,6341 | 0,4160 | 0,4952 | 0,4342 | 0,7306 | 0,8203 |
| C2 | C sem `CS_RACA` | 3 | 4 | 2.809.315 | 0,6155 | 0,3785 | 0,3944 | 0,3006 | 0,7316 | 0,8792 |

Experimento C, Zika: F1 0,0223, precisão 0,4121, revocação 0,0115. Experimento C2, Zika: F1 0,0096, precisão 0,4128, revocação 0,0049. As cinco variáveis não clínicas do experimento B são `NU_IDADE_N, CS_SEXO, CS_GESTANT, CS_RACA, MES_SINTOMA`.

**Valor do bloco clínico (A contra B):** 0,7350 − 0,6284 = **0,1066** de Macro-F1.
**Dependência de `CS_RACA` em C:** queda de 0,4160 para 0,3785 (9,0% relativo) ao removê-la.

### 9.1 `MES_SINTOMA`: sazonalidade ou artefato de amostragem?

Dengue cobre 2024 a 2026 e Chikungunya 2021 a 2026, então o mês poderia carregar resíduo do desenho. Teste: restringir à janela comum (2024 a 2026) e medir a contribuição do mês nas duas condições.

| Janela | n treino | Com o mês (Macro-F1) | Sem o mês | Contribuição |
|---|---|---|---|---|
| Completa (2021 a 2026) | 2.681.516 | 0,7185 | 0,6989 | +0,0196 |
| Restrita (2024 a 2026) | 2.144.412 | 0,6582 | 0,6426 | +0,0156 |

- Retenção: **79,6%** (~80%). Conclusão: sazonalidade epidemiológica real; variável mantida.
- A restrição elimina 49,3% dos registros de Chikungunya e altera o balanço de 40,5/59,5 para 25,7/74,3; por isso a acurácia sobe e o Macro-F1 cai. A comparação válida é a diferença interna a cada janela.
- Participação do mês no ganho: 4,53% (completo), 3,86% (restrito).

---

## 10. Análise exploratória (só sobre o treino, feita depois do particionamento)

- **Ordem das operações:** o particionamento 80/20 foi o primeiro passo após carregar a base pronta; nenhuma estatística foi calculada sobre os 20% reservados.
- **Instrumental:** V de Cramér com correção de viés, informação mútua e coeficiente φ entre binárias. Com n na casa dos milhões o qui-quadrado dá p-valores nulos; vale o tamanho de efeito.

**Prevalência de sinais por agravo** (% dos registros da classe, treino; Zika incluída por ser a análise de 3 classes):

| Variável | Dengue | Chikungunya | Zika |
|---|---|---|---|
| `FEBRE` | 82,25 | 78,08 | 0,00 |
| `CEFALEIA` | 77,00 | 69,10 | 0,00 |
| `MIALGIA` | 76,68 | 72,97 | 0,00 |
| `ARTRALGIA` | 16,39 | 50,31 | 0,00 |
| `NAUSEA` | 42,42 | 32,52 | 0,00 |
| `DOR_COSTAS` | 29,03 | 33,59 | 0,00 |
| `DOR_RETRO` | 30,75 | 21,36 | 0,00 |
| `VOMITO` | 26,23 | 19,55 | 0,00 |
| `ARTRITE` | 9,11 | 21,62 | 0,00 |
| `EXANTEMA` | 9,09 | 16,39 | 0,00 |

Leitura clínica: os sinais mais frequentes (febre, cefaleia, mialgia) são os menos informativos, separados por menos de 8 pontos entre as doenças. A discriminação repousa nos achados articulares (artralgia, artrite) e na dor retro-orbital.

**V de Cramér com o agravo (dez maiores):** 1 `FEBRE` 0,4011 · 2 `ARTRALGIA` 0,3852 · 3 `MIALGIA` 0,3502 · 4 `CEFALEIA` 0,3471 · 5 `ARTRITE` 0,1955 · 6 `NAUSEA` 0,1931 · 7 `CS_RACA` 0,1794 · 8 `MES_SINTOMA` 0,1776 · 9 `DOR_RETRO` 0,1647 · 10 `DOR_COSTAS` 0,1490. (Os valores de `FEBRE` e dos demais foram medidos com a Zika presente.)

**Idade:** mediana 35 anos; intervalo interquartil de 21 a 51; mediana 34 na Dengue e 37 na Chikungunya.
**Sazonalidade:** Dengue concentra ~65% dos casos em março e abril; Chikungunya predomina de julho a outubro.
**Associações entre explicativas:** `CS_SEXO` × `CS_GESTANT` 0,5790 (redundância trivial); mialgia × cefaleia 0,4472; febre × cefaleia 0,4203; `DIABETES` × `HIPERTENSA` 0,3857; `ARTRALGIA` × `ARTRITE` 0,1859 (complementares, não substitutas). Nenhum par clínico justificou exclusão.

---

## 11. Modelo: seleção, desempenho e limiar

### 11.1 Protocolo

- Partição 80/20 estratificada (`train_test_split`, `test_size=0,20`, `stratify=y`, `random_state=42`).
- Validação cruzada estratificada k=5 (`StratifiedKFold`, `shuffle=True`, `random_state=42`), predições out-of-fold com `cross_val_predict`. Cada iteração treina em ~2,15 milhões e valida em ~536 mil.
- Teste reservado avaliado **uma única vez**, depois da seleção.
- Métricas em ordem de prioridade: F1 por classe (com atenção à Chikungunya), Macro-F1, revocação por classe, precisão por classe, matriz de confusão, acurácia (só referência). Um classificador que respondesse sempre Dengue teria 59,5% de acurácia.

### 11.2 Comparação dos seis algoritmos (CV no treino)

| Algoritmo | Hiperparâmetros | Registros | Acurácia | Macro-F1 | F1 Chik. | F1 Dengue | Rev. Chik. | Rev. Dengue | Tempo |
|---|---|---|---|---|---|---|---|---|---|
| **XGBoost** | `tree_method='hist'`, `n_estimators=100` | 2.681.516 | **0,7394** | **0,7186** | **0,6420** | 0,7951 | 0,5763 | 0,8506 | 2,8 min |
| Random Forest | `n_estimators=50`, `max_depth=15` | 2.681.516 | 0,7380 | 0,7157 | 0,6362 | 0,7953 | 0,5650 | 0,8559 | 21,0 min |
| Regressão Logística | `max_iter=1000` | 2.681.516 | 0,7344 | 0,7136 | 0,6362 | 0,7909 | 0,5727 | 0,8447 | 1,6 min |
| SVM linear (`LinearSVC`) | `dual=False` | 268.151 (10%) | 0,7331 | 0,7115 | 0,6327 | 0,7904 | 0,5671 | 0,8463 | 0,2 min |
| kNN | `n_neighbors=5` | 268.151 (10%) | 0,6955 | 0,6766 | 0,5984 | 0,7547 | 0,5596 | 0,7881 | 9,0 min |
| Naive Bayes | padrão | 2.681.516 | 0,6715 | 0,6119 | 0,4597 | 0,7641 | 0,3446 | 0,8945 | 0,5 min |

Achados: (i) os quatro melhores ficam em um intervalo de 0,0071 de Macro-F1 (0,7115 a 0,7186), de famílias distintas, então o teto é dos dados e das variáveis, não do algoritmo; (ii) a Regressão Logística quase iguala o XGBoost, indicando sinal majoritariamente linear; (iii) a Chikungunya é sempre a classe difícil (F1 de 0,46 a 0,64, contra 0,75 a 0,80 da Dengue). XGBoost foi escolhido pelo melhor Macro-F1, pela robustez em dados tabulares, pelo custo (2,8 min contra 21 min do RF) e pela integração nativa com SHAP.

### 11.3 Teste reservado (limiar 0,50, avaliado uma vez, n = 670.379)

| Classe | Precisão | Revocação | F1 | Suporte |
|---|---|---|---|---|
| Chikungunya | 0,7227 | **0,5786** | 0,6427 | 271.790 |
| Dengue | 0,7471 | 0,8486 | 0,7946 | 398.589 |
| Macro | 0,7349 | 0,7136 | **0,7186** | 670.379 |
| Acurácia | | | **0,7392** | |

Média ponderada: precisão 0,7372; revocação 0,7392; F1 0,7330.

**Matriz de confusão** (linhas = real, colunas = predito):

| Real \ Predito | Chikungunya | Dengue |
|---|---|---|
| Chikungunya | 157.261 (57,9%) | 114.529 (42,1%) |
| Dengue | 60.339 (15,1%) | 338.250 (84,9%) |

**Convergência:** a CV estimou acurácia 0,7394 e Macro-F1 0,7186; o teste deu 0,7392 e 0,7186. Sem sinal de sobreajuste. O erro dominante é Chikungunya classificada como Dengue, coerente com a sobreposição dos sinais inespecíficos.

### 11.4 Calibração do limiar (escolhido no treino, aplicado uma vez no teste)

- Probabilidades fora da amostra por `cross_val_predict` (k=5); varredura de 0,05 a 0,95 em passos de 0,01. Classe positiva = Dengue; elevar o limiar aumenta a revocação de Chikungunya.
- O padrão 0,50 não é o ótimo nem sob custos iguais; o ótimo de Macro-F1 é **0,56**. Na CV o Macro-F1 em 0,56 foi 0,7234; no teste, 0,7229.

| Critério | Limiar | Acurácia | Macro-F1 | Rev. Chik. | Rev. Dengue |
|---|---|---|---|---|---|
| Padrão | 0,50 | 0,7392 | 0,7186 | 0,5786 | 0,8486 |
| Melhor Macro-F1 | **0,56** | 0,7353 | **0,7229** | **0,6460** | 0,7962 |
| Rev. Chik. ≥ 85% | 0,76 | 0,6505 | 0,6499 | 0,8506 | 0,5140 |

- Troca de 0,50 para 0,56: revocação de Chikungunya +6,74 pontos, Dengue −5,24 pontos; em números absolutos, ~18.300 Chikungunyas recuperadas ao custo de ~20.900 Dengues perdidas (troca quase de um para um); acurácia cai 0,0039.
- O limiar **não cria capacidade discriminativa**: exigir 85% de revocação de Chikungunya derruba a Dengue a 0,5140, pouco acima do acaso.

**Limiar ótimo por razão de custo r** (r = custo de deixar passar uma Chikungunya ÷ custo de deixar passar uma Dengue; estimado no treino; r não foi arbitrado, é decisão de protocolo assistencial):

| r | Limiar | Rev. Chik. | Rev. Dengue | Macro-F1 |
|---|---|---|---|---|
| 1,0 | 0,50 | 0,5763 | 0,8506 | 0,7186 |
| 1,5 | 0,60 | 0,6858 | 0,7592 | 0,7211 |
| 2,0 | 0,67 | 0,7595 | 0,6724 | 0,7052 |
| 2,5 | 0,72 | 0,8077 | 0,5985 | 0,6831 |
| 3,0 | 0,75 | 0,8391 | 0,5392 | 0,6606 |
| 4,0 | 0,80 | 0,9072 | 0,3778 | 0,5839 |
| 5,0 | 0,83 | 0,9429 | 0,2694 | 0,5187 |

**Ressalva de escopo:** a camada de explicação e a avaliação humana foram construídas com predições no limiar 0,50. A explicação recebe classe e probabilidade; o SHAP incide sobre a probabilidade, não sobre o corte. Os casos de "erro do classificador" na avaliação humana referem-se, portanto, a 0,50. O pacote exportado para a aplicação usa 0,56.

---

## 12. Explicabilidade e camada de linguagem

### 12.1 Importância por ganho (modelo final, 25 variáveis)

| # | Variável | Ganho (%) | # | Variável | Ganho (%) |
|---|---|---|---|---|---|
| 1 | `ARTRALGIA` | 54,07 | 14 | `MIALGIA` | 1,04 |
| 2 | `DOR_RETRO` | 10,43 | 15 | `CS_SEXO` | 0,98 |
| 3 | `ARTRITE` | 7,40 | 16 | `CS_GESTANT` | 0,67 |
| 4 | `MES_SINTOMA` | 4,53 | 17 | `HIPERTENSA` | 0,46 |
| 5 | `NAUSEA` | 3,88 | 18 | `CONJUNTVIT` | 0,37 |
| 6 | `CEFALEIA` | 3,10 | 19 | `NU_IDADE_N` | 0,26 |
| 7 | `EXANTEMA` | 3,01 | 20 | `DIABETES` | 0,16 |
| 8 | `LACO` | 1,99 | 21 | `ACIDO_PEPT` | 0,12 |
| 9 | `LEUCOPENIA` | 1,79 | 22 | `AUTO_IMUNE` | 0,11 |
| 10 | `FEBRE` | 1,76 | 23 | `HEMATOLOG` | 0,10 |
| 11 | `PETEQUIA_N` | 1,42 | 24 | `HEPATOPAT` | 0,10 |
| 12 | `VOMITO` | 1,09 | 25 | `RENAL` | 0,09 |
| 13 | `DOR_COSTAS` | 1,08 | | | |

Os três primeiros somam 71,90%. Por natureza (ganho): sinais clínicos 92,43%; não clínicas 6,44%; comorbidades 1,14%. As sete comorbidades somadas pesam menos que a 4ª variável isolada.

### 12.2 SHAP

- Método: `shap.TreeExplainer` (algoritmo exato para árvores) sobre o modelo final, em **amostra estratificada de 50.000 registros do teste**. Valor base: **0,3829**. Contribuições em log-odds; **positivo empurra para Dengue, negativo para Chikungunya**.
- A terceira coluna abaixo responde "para onde o achado empurra *quando está presente*". A média simples sobre todos os registros inverteria a leitura clínica: 71% dos pacientes não têm artralgia e a ausência empurra para Dengue.

| # SHAP | Variável | Contrib. (%) | Quando presente, indica | # ganho |
|---|---|---|---|---|
| 1 | `ARTRALGIA` | 27,92 | Chikungunya | 1 |
| 2 | `MES_SINTOMA` | 12,96 | varia com o valor | 4 |
| 3 | `DOR_RETRO` | 9,92 | Dengue | 2 |
| 4 | `ARTRITE` | 8,52 | Chikungunya | 3 |
| 5 | `NAUSEA` | 7,64 | Dengue | 5 |
| 6 | `CEFALEIA` | 4,40 | Dengue | 6 |
| 7 | `EXANTEMA` | 4,05 | Chikungunya | 7 |
| 8 | `CS_SEXO` | 3,72 | varia com o valor | 15 |
| 9 | `DOR_COSTAS` | 3,00 | Chikungunya | 13 |
| 10 | `VOMITO` | 2,57 | Dengue | 12 |
| 11 | `CS_GESTANT` | 2,45 | varia com o valor | 16 |
| 12 | `FEBRE` | 2,43 | Dengue | 10 |
| 13 | `MIALGIA` | 2,35 | Dengue | 14 |
| 14 | `NU_IDADE_N` | 2,12 | varia com o valor | 19 |
| 15 | `PETEQUIA_N` | 1,77 | Chikungunya | 11 |
| 16 | `LEUCOPENIA` | 1,60 | Dengue | 9 |
| 17 | `LACO` | 1,32 | Dengue | 8 |

As oito restantes somam 1,26%: `HIPERTENSA, CONJUNTVIT, DIABETES, AUTO_IMUNE, HEMATOLOG, HEPATOPAT, ACIDO_PEPT, RENAL`.

**Consistência com a análise exploratória:** das 13 variáveis binárias com contribuição acima de 1%, as **13 direções coincidem** com a prevalência observada. Para Chikungunya: artralgia, artrite, exantema, dor nas costas, petéquias. Para Dengue: dor retro-orbital, náusea, cefaleia, vômito, febre, mialgia, leucopenia, prova do laço. Exceção, sem interpretação clínica: `HIPERTENSA` e `DIABETES` (contribuição abaixo de 1%) têm sentido oposto à prevalência, que difere menos de 0,6 ponto entre as doenças.

**Ganho e SHAP discordam** (oito variáveis com diferença de 3 ou mais posições): prova do laço (17ª no SHAP, 8ª no ganho), leucopenia (16ª, 9ª) e petéquias (15ª, 11ª) sobem no ganho (raras, muito informativas quando ocorrem); sexo (15ª no ganho, 8ª no SHAP), situação gestacional (16ª, 11ª) e idade (19ª, 14ª) sobem no SHAP (cobertura total, efeito pequeno).

| Natureza | Por ganho (%) | Por SHAP (%) |
|---|---|---|
| Sinais clínicos (14) | 92,43 | 77,86 |
| Comorbidades (7) | 1,14 | 0,89 |
| Não clínicas (4) | 6,44 | 21,25 |
| **Clínicas no total** | **93,57** | **78,75** |

Em casos individuais, atribuições não clínicas podem figurar entre as de maior peso; um campo preenchido como "ignorado" chegou a ocupar a primeira posição. Por isso cada atribuição é marcada como clínica ou não clínica.

### 12.3 Camada de explicação

- **Fluxo:** caso → XGBoost → classe e probabilidades → SHAP → **8 atribuições de maior peso** (`TOP_K = 8`) → prompt → texto.
- Cada atribuição enviada leva: rótulo legível, valor assumido (presente/ausente, ou o valor para idade, sexo, gestação e mês), a doença que favorece, um **rótulo verbal de intensidade** (por exemplo "alto") e a natureza (clínica ou não clínica).
- **Modelo:** `openai/gpt-oss-120b`, pesos abertos, via GroqCloud, execução em **12 de novembro de 2026**, **temperatura 0,2**, `MAX_TOKENS = 1600` (modelo de raciocínio: parte dos tokens vai para o raciocínio interno). Pesos abertos por decisão de projeto: no SUS, enviar dado de paciente a serviço externo é restrição real, e pesos abertos admitem hospedagem local. No protótipo, inferência por API, limitação declarada.
- **Consumo:** ~950 tokens por caso; teto diário observado de 200.000 tokens; 209 chamadas consumiram 199.355 (informação do briefing).
- **Decisão 1:** o prompt **não recebe os valores numéricos** das contribuições. A versão inicial os enviava e o modelo escrevia "contribuiu com +0,9910 nos log-odds". Proibir por instrução funcionou mal; **parar de enviar** resolveu.
- **Decisão 2:** marcar cada atribuição como clínica ou não clínica; variáveis não clínicas são mencionadas em uma única frase, sem interpretação clínica. Sem a marcação, "situação gestacional ignorada" era tratada como achado do paciente.
- **Segunda versão do prompt:** acrescentou acentuação completa e registro linguístico fixo. Aprovação integral automática foi 95,0% na v1 e 93,3% na v2 (uma explicação em sessenta, dentro da flutuação).
- **Regra posterior à avaliação** (não medida): o texto pode generalizar a partir dos padrões da própria base, desde que declare o estatuto de inferência estatística (admissível: "nesta base, a dor retro-orbital aparece com mais frequência em casos de Dengue"; inadmissível: "a dor retro-orbital indica Dengue").
- **Regra de incerteza:** quando a probabilidade da classe predita fica entre 45% e 55%, o texto é obrigado a declarar que a distinção é incerta.
- **Condição de controle:** gerador determinístico de molde fixo de frases, sem LLM, sobre as mesmas atribuições. Serve para (i) responder se a camada generativa acrescenta algo e (ii) aferir o verificador (fiel por construção, qualquer reprovação seria defeito do instrumento). Extensão média: 54 palavras (LLM: 105; faixa estipulada para o LLM: 90 a 150, atingida em 56 de 60).
- **Amostra:** 60 casos, estratificada por desfecho, incluindo erros do classificador. Cinco cenários: acerto em Dengue com alta confiança; acerto em Chikungunya com alta confiança; Chikungunya classificada como Dengue; Dengue classificada como Chikungunya; casos próximos do limiar.

### 12.4 Verificação automática (cinco critérios, sobre 60 casos)

| Critério | O que verifica | Referência | LLM |
|---|---|---|---|
| Cobertura | cita as três atribuições de maior contribuição | 100,0% | 95,0% |
| Direção | sentido coincide com o sinal SHAP (só achados presentes; 147 atribuições) | 100,0% | 100,0% |
| Alucinação de sinal | sinal citado como presente consta da entrada | 100,0% | 98,3% |
| Fidelidade numérica | probabilidades citadas batem (tolerância de 1 ponto percentual) e nenhum número não fornecido | 100,0% | 100,0% |
| Elementos obrigatórios | alerta de apoio à decisão e referência à conduta das diretrizes | 100,0% | 100,0% |
| **Aprovação integral** | | **100,0%** | **93,3%** |

Nenhuma das 60 explicações apresentou cifra inventada, e nenhuma inverteu o sentido de uma atribuição.

**Auditoria das quatro reprovações** (inspeção manual de cada uma, em vez de refinar o verificador):

| Caso | Acusação | Veredito |
|---|---|---|
| 213692 | omitiu `MES_SINTOMA` | falso positivo: o texto diz "começaram em agosto"; o verificador procurava as palavras do rótulo |
| 260515 | citou `ARTRITE` como presente | falso positivo: "a falta de artrite"; a heurística colou o "presente" da cefaleia |
| 171004 | omitiu `ARTRALGIA` | **falha real** |
| 516323 | omitiu `ARTRALGIA` | **falha real** |

Duas falhas reais em 60 (3,3%), ambas com o mesmo padrão: o achado omitido pesava **por estar ausente**. A verificação de direção não cobre achados ausentes (a redação correta posiciona o sinal junto da doença oposta, "a ausência de artralgia, típica da Chikungunya, favorece dengue"); o verificador não foi calibrado contra as próprias reprovações para evitar ajuste ao resultado desejado.

### 12.5 Avaliação humana (pareada, origem ocultada)

- **Delineamento:** 40 casos sorteados por cenário; dois textos (A e B, ordem sorteada caso a caso, gabarito em arquivo separado aberto só na análise). Preferência e notas respondidas em **20 casos**, dos quais **7 são erros do classificador** e 13 acertos.
- **Preferência pela camada generativa:** **16 de 20 (80,0%)**; IC95% de Wilson 58,4% a 91,9%; binomial exato p = 0,012. Entre os 13 acertos, 10; entre os 7 erros, 6.
- **Notas (escala 1 a 5, Wilcoxon pareado por enumeração exata):**

| Critério | LLM (dp) | Referência (dp) | Diferença | p |
|---|---|---|---|---|
| Clareza | 5,00 (0,00) | 4,95 (0,22) | +0,05 | 1,000 |
| Rastreabilidade | 5,00 (0,00) | 3,80 (0,52) | +1,20 | < 0,001 |
| Calibração da confiança | 4,50 (0,95) | 3,15 (0,75) | +1,35 | < 0,001 |

- Nos 7 casos de erro do classificador: rastreabilidade 5,00 contra 3,71; calibração 4,43 contra 3,29.
- **Clareza saturou** (39 das 40 notas foram 5): limitação do instrumento, não achado.
- Calibração: o molde fixo abre igual com 99,4% e com 50,0%; nos casos de limiar indeciso recebeu nota 2.
- **Defeitos vistos na leitura:** posicional (o LLM às vezes só chega ao número no fim do parágrafo; 4 casos); de língua (a forma inexistente "predicação" em 6 explicações; um texto com diacríticos corrompidos); calibração inversa (num caso de 90,7%, o texto disse que "a distinção entre as duas infecções ainda não é clara"; única nota 2 do LLM em calibração).
- **Critérios retirados:** utilidade e **adequação clínica**, por exigirem avaliador com formação em saúde. A rastreabilidade substituiu a utilidade.
- **A primeira rodada de avaliação foi descartada:** o gerador de referência produzia texto sem acentuação (herança do código), contaminando a comparação.

### 12.6 Limitações declaradas

1. **A adequação clínica das explicações não foi avaliada.** O trabalho afirma fidelidade ao modelo, não correção clínica.
2. Avaliador único (o autor), sem coeficiente kappa.
3. Cegamento imperfeito: os textos diferem em extensão (~55 contra ~105 palavras), o que revela a origem e favorece o LLM.
4. N pequeno (20 casos pareados).
5. Dados retrospectivos de notificação, sem validação prospectiva em serviço. Desempenho de 0,7392 (limiar 0,50) e 0,7353 (0,56) não autoriza uso autônomo.
6. O modelo deixa passar 42,1% das Chikungunyas no limiar 0,50 (35,4% em 0,56).
7. A avaliação mede qualidade da explicação, não efeito sobre a decisão do profissional.
8. Inferência por API de terceiro no protótipo.
9. A verificação automática de direção não cobre achados ausentes.

---

## 13. Divergências entre as fontes (situação em 06/12/2026)

| # | Divergência | Onde | Situação |
|---|---|---|---|
| 1 | Participação clínica por SHAP: **78,75%** (tabela da monografia, 77,86 + 0,89) contra **78,86%** (slide 10 de `apresentacao_final.md`) | monografia × apresentação | **Resolvida:** monografia e site usam 78,75% |
| 2 | Pergunta de preferência: o método diz "subamostra de 40 para a preferência e 20 para as notas"; os resultados e a apresentação reportam preferência em **20** casos (16 de 20) | `metodologia.tex` × `resultados.tex` | **Resolvida:** método diz 40 sorteados e 20 avaliados; 16 de 20 |
| 3 | A monografia ora fala em "26 variáveis" (antes de tirar `CS_RACA`), ora em 25; o diagrama de arquitetura diz "23 features"; o fluxo fala em "oito etapas" e a tabela em sete | `metodologia.tex`, `resultados.tex` | **Resolvida:** 25 variáveis (26 antes de CS_RACA), diagrama e fluxo corrigidos, sete etapas |
| 4 | Etapa 2: 11 colunas geográficas na tabela, mas o texto da seção de raça cita "doze colunas geográficas" | `metodologia.tex` | **Resolvida:** texto corrigido para onze |
| 5 | Snippet de undersampling usa alvo de 3.500.000 registros; o total real foi 3.511.662 (Dengue 1.992.951) | `metodologia.tex` | descrever como "~3,5 milhões", sem afirmar o alvo exato |
| 6 | O funil de `auditoria/auditoria_funil.csv` (24/09) ainda tem oito etapas (24 variáveis mantidas); a monografia (07/10) suprimiu a oitava | `auditoria/` × `metodologia.tex` | a monografia vale |
| 7 | `CS_SEXO` tem o código 9 (ignorado) no treino (M → 0, F → 1, I → 9), mas `DOMINIOS` em `15_exporta_modelo.py` só lista 0 e 1; o briefing da aplicação aceita `"M"|"F"|"I"` | script 15 × briefing | **Resolvida na API:** "I" é mapeado para 9 (`api/modelo.py`) |
| 8 | Contagens da Dengue na base balanceada: 1.992.951 (auditoria, 121 col.) e 1.992.947 (após os 4 nulos removidos); Chikungunya 1.358.962 e 1.358.948 | auditoria × tabela de distribuição | os dois estão certos, em etapas diferentes |
| 9 | Em `apresentacao_final.md` (Apoio F) a revocação de Chikungunya em r = 1,0 é 0,5763 (CV no treino), enquanto o slide 8 mostra 0,5786 (teste) | apresentação | não são conflito: 0,5763 é CV, 0,5786 é teste |
| 10 | `10_explicacoes_llm.py` comenta "gerar os 215 casos", enquanto `09_shap_explicabilidade.py` define `N_CASOS_PROTOCOLO = 200` | scripts | irrelevante para os resultados; só 60 foram gerados |
| 11 | A coluna "Rev. Chik." do experimento A3 não existe em `ablacao_sensiveis/comparacao_ablacao.csv` | ablação | marquei "n/d" na tabela 9 |

**Ponto de operação (decidido):** o site e a aplicação operam no limiar **0,56** (revocação de Chikungunya 0,6460, 35,4% perdidas; acurácia 0,7353) e sempre mostram ao lado o valor em 0,50 (0,5786, 42,1%; acurácia 0,7392). Avaliação humana descrita como "origem ocultada", não "cega".

---

## 14. Estado atual do modelo entregue à aplicação

- `scripts/15_exporta_modelo.py` produz `export_app/` com: `modelo_xgboost.json`, `features.json` (ordem obrigatória das 25 colunas, tipo, domínio, rótulo legível, agrupamento), `metadados.json` (limiar, mapeamento de classes, faixa de incerteza, métricas, limitações), `casos_de_verificacao.json` (20 casos com a probabilidade esperada) e `camada_de_texto.py` (prompt e gerador determinístico de reserva).
- Parâmetros fixados: `RANDOM_STATE = 42`, `REMOVER = ['CS_RACA']`, `N_ESTIMATORS = 100` (idênticos aos do script 09), `LIMIAR = 0,56`, `FAIXA_INCERTA = (0,45, 0,55)`, `N_CASOS_VERIFICACAO = 20`.
- A pasta `export_app/` ainda **não existe** em `TCC/`; ela é produzida rodando o script 15.
- **Ordem das 25 colunas do modelo** (de `conclusoes.json`): `NU_IDADE_N, CS_SEXO, CS_GESTANT, MES_SINTOMA, FEBRE, MIALGIA, CEFALEIA, EXANTEMA, VOMITO, NAUSEA, DOR_COSTAS, DOR_RETRO, CONJUNTVIT, ARTRITE, ARTRALGIA, PETEQUIA_N, LEUCOPENIA, LACO, DIABETES, HIPERTENSA, RENAL, AUTO_IMUNE, HEMATOLOG, HEPATOPAT, ACIDO_PEPT`. Trocar duas colunas produz predição errada em silêncio; por isso o briefing exige validar contra `casos_de_verificacao.json` na partida.
- Classe predita no limiar adotado: Dengue se P(Dengue) ≥ 0,56, senão Chikungunya. `faixa_incerta` verdadeira quando a probabilidade da classe predita está entre 0,45 e 0,55.

---

## 15. Mensagens que o trabalho sustenta (e as que não sustenta)

**Sustenta:**
- Um classificador de Dengue contra Chikungunya sobre o SINAN, sem vazamento, chega a acurácia 0,7392 e Macro-F1 0,7186 em dados nunca vistos, com validação cruzada coincidente.
- O erro é assimétrico: 42,1% das Chikungunyas são classificadas como Dengue (0,50). O limiar 0,56 reduz a assimetria (35,4%), mas não cria discriminação.
- O modelo se apoia majoritariamente em sinais clínicos (artralgia, dor retro-orbital, artrite), e as direções do SHAP coincidem em 13 de 13 variáveis com a prevalência observada.
- A fidelidade de uma explicação textual ao modelo é verificável por programa (nenhuma cifra inventada, nenhuma direção invertida em 60 explicações; 2 falhas reais, 3,3%).
- A verificação de completude precisa ser condicional à classe (caso Zika).
- A comparação contra um gerador determinístico responde à objeção do molde e afere o verificador.

**Não sustenta:**
- Que o sistema diagnostica, ou que as explicações estejam clinicamente corretas (adequação clínica não foi avaliada).
- Que o desempenho valha em serviço (dados retrospectivos, sem validação prospectiva).
- Que o mês seja puramente clínico (retém ~80% da contribuição na janela comum, mas é sazonalidade, não achado do paciente).
- Que a Zika possa entrar em um classificador de base clínica com os dados atuais do SINAN.
