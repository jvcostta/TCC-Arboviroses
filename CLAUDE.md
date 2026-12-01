# Site do TCC: triagem de dengue e chikungunya

Instrumento de pesquisa acadêmica (UnB, FGA, 2026). Um modelo XGBoost classifica o caso suspeito entre dengue e chikungunya a partir da ficha do SINAN, e o SHAP, com uma camada de linguagem, explica a decisão. **Não é um produto nem um serviço de diagnóstico.**

## Limites do código

- `api/`, `export_app/` e o `.env` são a API existente. **Não altere a lógica deles.** A única mudança permitida é a forma como a API serve os arquivos estáticos do frontend. Para qualquer outra, pergunte antes.
- `frontend/` é o site novo, em Astro (saída estática) + TypeScript + CSS com tokens.
- O frontend antigo não é base nem fonte de trechos. Não apague sem perguntar.
- `docs/` guarda as referências: `prototipo.html` (visual), `resumo_tcc.md` (números) e `api.md` (contrato).

## Números

- Todo número exibido vem de `frontend/src/data/resultados.ts`, que espelha `docs/resumo_tcc.md`. Nunca invente, estime ou arredonde para cima.
- Porcentagens com duas casas decimais e formato pt-BR (vírgula decimal, ponto de milhar).
- Use a acurácia como 0,7392 ou 73,92%, nunca "0,74".
- A revocação de Chikungunya tem sempre o mesmo destaque da acurácia.
- Diga sempre o limiar: 42,1% de chikungunyas perdidas no limiar 0,50 e 35,4% no limiar 0,56 adotado.
- Cada gráfico informa se o dado vem do treino (validação cruzada) ou do teste reservado.

## Linguagem

- Nunca use "diagnóstico" ou "paciente" para quem usa o site. Use "caso", "classificação" e "apoio à decisão".
- "Não substitui avaliação médica" aparece na Início, em `/testar` e no rodapé.
- A voz é direta e sem adjetivos de venda; o sistema nunca se elogia.
- Textos sobre os vírus que não vêm do resumo ficam marcados com `// CONFERIR COM REFERÊNCIA`.

## Design

- Antes de mexer em interface, consulte `/frontend-design:frontend-design` e o Impeccable (`PRODUCT.md` e `DESIGN.md`).
- A identidade é a do protótipo. O Impeccable refina e audita; mudanças de paleta, fontes ou conceito precisam de aprovação.
- A cor tem significado:
  - `--dengue` é só Dengue;
  - `--chik` é só Chikungunya;
  - `--incerto` é só a faixa de 45% a 55%.
  - Todo o resto é neutro.
- Fontes: Bricolage Grotesque na interface e nos títulos; Newsreader no texto corrido e na explicação gerada.
- Gráficos: número sempre escrito, eixos de porcentagem a partir de 0, sem biblioteca de gráficos.
- Movimento só no hero, na entrada dos gráficos e na revelação do resultado. Respeite `prefers-reduced-motion`.
- Qualidade mínima:
  - funciona a partir de 360px de largura;
  - foco visível;
  - contraste de 4,5:1 em texto e 3:1 em elementos de interface, no claro e no escuro;
  - `lang="pt-BR"`.

## API e segurança

- A chamada é `POST /api/analisar`, com caminho relativo e mesma origem. O contrato está em `docs/api.md`.
- A classe vem da API: nunca recalcule com o limiar no cliente.
- `explicacao` e qualquer texto da API entram com `textContent`, nunca com `innerHTML`.
- Nada do que o usuário marca é armazenado; nem `localStorage` para os casos.
- A CSP da API não permite inline:
  - não use `<script>` nem `<style>` inline;
  - não use atributos `style="..."`;
  - valores dinâmicos entram via `element.style.setProperty`;
  - as fontes são hospedadas localmente.
- Depois de cada build, confira o console servido pela FastAPI sem violações de CSP.

## Comandos

- API: `docker compose up` (porta 8000).
- Frontend em dev: `cd frontend && npm run dev` (porta 4321, com proxy de `/api` para a 8000).
- Build: `cd frontend && npm run build`, que gera `frontend/dist/`, servido pela FastAPI.
- Auditoria de design: `npx impeccable detect http://localhost:4321`.
