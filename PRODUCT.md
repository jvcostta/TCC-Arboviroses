# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro (saída estática) + TypeScript + CSS puro com tokens, em `frontend/`. O build (`frontend/dist/`) é servido pela FastAPI existente, na mesma origem. Sem framework de UI, sem Tailwind, sem biblioteca de gráficos.

## Users

Principal: banca avaliadora do TCC e comunidade acadêmica (pesquisadores em saúde e em aprendizado de máquina). Eles leem a narrativa da pesquisa e testam o instrumento com casos. Secundário: profissionais de saúde curiosos sobre triagem entre dengue e chikungunya. O site fica publicado como material do trabalho, sem um evento específico de uso.

## Product Purpose

Instrumento de pesquisa acadêmica (UnB, FGA, 2026). Um modelo XGBoost classifica um caso suspeito entre dengue e chikungunya a partir da ficha do SINAN; o SHAP e uma camada de linguagem explicam a decisão. O site conta como o resultado foi obtido (inclusive os vazamentos descobertos e corrigidos) e deixa testar o modelo. Não é produto nem serviço de diagnóstico.

## Positioning

Honestidade sobre os limites: o site mostra o erro assimétrico, o custo do limiar adotado e a verificação automática das explicações, em vez de vender desempenho.

## Operating Context

- Rotas: `/` (narrativa), `/testar` (ficha ligada a `POST /api/analisar`), `/equipe`.
- A API tem limites: 5 análises/min e 50/dia por IP, 180/dia no total; acima do teto, a explicação vem do gerador determinístico.
- A CSP não permite inline: sem `<script>`/`<style>` inline nem atributo `style`; fontes locais.

## Capabilities and Constraints

- A classe vem da API; o cliente nunca recalcula com o limiar.
- Limiar de decisão oficial 0,56 (escolhido no treino, aplicado uma vez no teste). Sempre mostrado com o custo: acurácia 0,7392 → 0,7353; Macro-F1 0,7186 → 0,7229; revocação Chikungunya 0,5786 → 0,6460; revocação Dengue 0,8486 → 0,7962.
- Faixa de incerteza 0,45–0,55 não coincide com o corte 0,56; o resultado mostra sempre as duas probabilidades.
- A avaliação humana e a verificação automática das explicações usaram predições no limiar 0,50.
- Nada do que o usuário marca é armazenado.
- Vocabulário: "caso", "classificação", "apoio à decisão"; nunca "diagnóstico" nem "paciente" para quem usa o site. "Não substitui avaliação médica" na Início, em `/testar` e no rodapé.

## Brand Commitments

- Identidade visual do protótipo aprovado (`docs/prototipo.html`); mudanças de paleta, fontes ou conceito exigem aprovação.
- Cor com significado: `--dengue` só Dengue, `--chik` só Chikungunya, `--incerto` só a faixa 45–55%; o resto é neutro.
- Voz direta, sem adjetivos de venda; o sistema nunca se elogia.

## Evidence on Hand

- `docs/resumo_tcc.md`: fonte única de números (seção 13 resolve divergências).
- `docs/api.md`: contrato da API.
- Não há depoimentos, clientes nem validação prospectiva; nada disso pode ser inventado.
- Textos de virologia não estão no resumo e ficam marcados `// CONFERIR COM REFERÊNCIA`.

## Product Principles

1. Todo número vem do resumo, escrito e com a origem (treino por validação cruzada ou teste reservado).
2. Mostrar o erro com o mesmo destaque que o acerto.
3. A classificação é apoio à decisão, nunca conduta.
4. Texto gerado por LLM é dado, não marcação: entra sempre como texto.

## Accessibility & Inclusion

Funciona a partir de 360px; foco visível; grade de sinais navegável por teclado; contraste 4,5:1 em texto e 3:1 em interface nos temas claro e escuro; `lang="pt-BR"`; respeita `prefers-reduced-motion`.
