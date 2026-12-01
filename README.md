# Triagem de arboviroses: dengue e chikungunya

Instrumento de pesquisa do TCC de João Victor Costa Andrade (UnB, FGA, 2026),
orientado pelo Prof. Dr. Glauco Vitor Pedrosa. Recebe os sinais e os dados de
um caso suspeito, devolve a classificação do modelo entre dengue e
chikungunya e explica, em texto corrido, os fatores que mais pesaram.

**Isto não é um serviço de diagnóstico.** É apoio à decisão, publicado para
fins de pesquisa e avaliação acadêmica. Não substitui avaliação médica.

## Estrutura

```
/frontend     site em Astro (saída estática) + TypeScript + CSS com tokens
  src/pages/      index.astro (/), testar.astro (/testar), equipe.astro (/equipe)
  src/components/ Hero (canvas), secoes/, charts/, testar/, Termo (glossário)
  src/data/       resultados.ts (todos os números), virus.ts, glossario.ts, sinais.ts
  src/lib/        api.ts (cliente de /api/analisar), formato.ts, graficos.ts
  src/styles/     tokens.css (cores claro/escuro, tipografia), global.css, graficos.css, resultado.css
  scripts/        verifica-csp.mjs (o build falha se houver script ou estilo inline)
/api          backend FastAPI: POST /api/analisar, GET /api/status e o build do frontend
/modelo       modelo_xgboost.json e FEATURES.json (fornecidos à parte; ver modelo/README.md)
/docs         prototipo.html (referência visual), resumo_tcc.md (números), api.md (contrato)
Dockerfile    estágio Node (build do frontend) + estágio Python (API)
```

A FastAPI serve as URLs limpas (`/`, `/testar`, `/equipe`) a partir de
`frontend/dist` e monta `/_astro` (CSS, JS e fontes com hash). Tudo fica na
mesma origem: sem CORS no navegador e sem servidor Node em produção.

## Pré-requisitos

A classificação **não funciona** sem `modelo/modelo_xgboost.json` e
`modelo/FEATURES.json`, que não são versionados. Veja `modelo/README.md`.
Sem eles a API sobe, mas `/api/analisar` responde `503`.

Sem `GROQ_API_KEY`, a classificação e os fatores continuam funcionando; a
explicação passa a vir do gerador de referência (`origem_explicacao:
"referencia"`), e o site avisa isso no resultado.

## Rodando localmente

API (porta 8000):

```bash
cp .env.example .env          # preencha GROQ_API_KEY e o resto
docker compose up --build
```

Frontend em desenvolvimento (porta 4321, com `/api` encaminhado para a 8000):

```bash
cd frontend
npm install
npm run dev
```

Build de produção do frontend (gera `frontend/dist/`, servido pela API):

```bash
cd frontend
npm run build                 # roda também scripts/verifica-csp.mjs
```

O `docker compose up --build` já faz esse build dentro da imagem.

## Regras do frontend

As regras completas estão em `CLAUDE.md` e `PRODUCT.md`. Em resumo:

- Todo número exibido vem de `frontend/src/data/resultados.ts`, que espelha
  `docs/resumo_tcc.md`. O limiar adotado é 0,56, sempre mostrado com o custo.
- A classe vem da API; o cliente nunca recalcula com o limiar.
- Texto vindo da API entra com `textContent`, nunca com `innerHTML`.
- A CSP não permite inline: nada de `<script>`/`<style>` inline nem atributo
  `style`. Valores dinâmicos entram por `element.style.setProperty`. As fontes
  são hospedadas localmente.
- Cor com significado: `--dengue` só Dengue, `--chik` só Chikungunya,
  `--incerto` só a faixa de 45% a 55%.
- Textos de virologia e definições clínicas que não vêm do resumo ficam
  marcados com `// CONFERIR COM REFERÊNCIA`.

Auditoria de design: `npx impeccable detect http://localhost:4321` com o
servidor de desenvolvimento no ar.

## Variáveis de ambiente

Ver `.env.example`. Para a camada generativa, `GROQ_API_KEY`. Em produção,
`CORS_ORIGIN` deve ser a origem exata do domínio publicado e
`AMBIENTE=producao` desliga `/docs`, `/redoc` e `/openapi.json`.
`ATRAS_DE_PROXY_CONFIAVEL=true` só atrás de um proxy que sete
`X-Forwarded-For` corretamente.

A imagem usa `xgboost-cpu` para ficar leve; o modelo é copiado para dentro
dela no build (`COPY modelo/ modelo/`).

## O que esta aplicação não faz, de propósito

Sem login, sem armazenamento das fichas, sem chat, sem banco de dados.
Nada do que o usuário marca é guardado, nem no navegador.

## Pendências conhecidas

- Conferir numa referência citável os textos marcados com
  `// CONFERIR COM REFERÊNCIA` em `frontend/src/data/virus.ts` e
  `frontend/src/data/glossario.ts`.
- `docs/api.md` diz que `peso` é `baixo|médio|alto` e `natureza` vem com
  acento; a API devolve `maior|alto|medio|menor` e `clinica|nao clinica`.
  O frontend normaliza os dois formatos.
- Turnstile: o cliente está preparado atrás de `PUBLIC_TURNSTILE_SITE_KEY`
  (build), mas ativá-lo exige liberar `https://challenges.cloudflare.com`
  em `script-src` e `frame-src` na CSP da API.
