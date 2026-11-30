# Triagem de arboviroses — dengue e chikungunya

Instrumento de pesquisa do TCC de João Victor Costa Andrade: recebe os
sinais e sintomas de um caso suspeito, devolve a classificação do
modelo entre dengue e chikungunya, e explica em texto corrido por que
o modelo chegou ali. Ver `briefing_aplicacao_web.md` na raiz do projeto
de origem para o documento completo de especificação.

**Isto não é um serviço de diagnóstico.** É apoio à decisão, publicado
para fins de pesquisa e avaliação acadêmica.

## Estrutura

```
/app          frontend estático (HTML/CSS/JS, sem framework), três páginas:
                index.html   Início   (/)       — o projeto, os dados, os resultados em gráfico
                testar.html  Testar   (/testar) — o instrumento: ficha, carregamento, resultado
                equipe.html  Equipe   (/equipe) — autor e orientador
              /app/assets/icons-sprite.svg — ícones Lucide (ISC), self-hosted
/api          backend FastAPI
/modelo       modelo_xgboost.json, FEATURES.json  (fornecidos à parte — ver modelo/README.md)
Dockerfile
```

As URLs limpas (`/`, `/equipe`, `/testar`) são servidas pelo próprio
FastAPI (`api/main.py`); `css/`, `js/` e `assets/` são montados como
arquivos estáticos.

## Pré-requisitos que faltam neste repositório

A aplicação **não funciona** sem dois arquivos que não podem ser
inventados: `modelo/modelo_xgboost.json` e `modelo/FEATURES.json`.
Veja `modelo/README.md` para como gerá-los a partir dos scripts do TCC.
Sem eles, a API sobe normalmente (para revisar frontend e segurança),
mas `/api/analisar` responde `503`.

## Rodando localmente

```bash
cd api
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt

cd ..
cp .env.example .env            # preencha GROQ_API_KEY e o resto
# copie modelo_xgboost.json e FEATURES.json para modelo/

export $(cat .env | xargs)      # ou defina as variáveis manualmente
uvicorn api.main:app --reload --app-dir .
```

Abra `http://localhost:8000`.

## Variáveis de ambiente

Ver `.env.example`. As obrigatórias para a camada generativa funcionar
são `GROQ_API_KEY` e `CORS_ORIGIN`; as demais têm valores padrão
seguros para desenvolvimento.

## Rodando com Docker

Os artefatos do modelo (`modelo/modelo_xgboost.json` e `modelo/FEATURES.json`)
precisam existir localmente **antes** do build: eles são copiados para
dentro da imagem (`COPY modelo/ modelo/` no Dockerfile), não montados
em tempo de execução.

```bash
cp .env.example .env     # preencha GROQ_API_KEY e o resto
docker compose up --build
```

Ou sem compose:

```bash
docker build -t triagem-arboviroses .
docker run --rm -p 8000:8000 --env-file .env triagem-arboviroses
```

A imagem usa `xgboost-cpu` (sem dependências de CUDA) para ficar leve;
validado localmente em ~760 MB, com `/api/status` respondendo e o
modelo real reproduzindo os 20 casos de `modelo/casos_de_verificacao.json`.

## Publicando

- Sirva atrás de HTTPS com HSTS; o `CORS_ORIGIN` deve ser a origem
  exata do domínio publicado.
- Configure `ATRAS_DE_PROXY_CONFIAVEL=true` apenas se houver um proxy
  confiável na frente setando `X-Forwarded-For` corretamente.
- Opcional, recomendado: configure `TURNSTILE_SECRET_KEY` (Cloudflare
  Turnstile, modo invisível) e adicione o widget correspondente no
  frontend antes de publicar para o público.
- `AMBIENTE=producao` desliga `/docs`, `/redoc` e `/openapi.json`.

## O que esta aplicação não faz, de propósito

Sem login, sem armazenamento de submissões, sem chat, sem contador de
usuários. O endpoint único é `POST /api/analisar`; não há banco de
dados. Ver seção 2 e 7.8 do briefing.

## Pendências conhecidas antes da defesa

- `app/equipe.html`: o nome do orientador e a instituição estão como
  placeholder — preencha antes de publicar.
- Adicione o widget do Cloudflare Turnstile no frontend se for ativar
  `TURNSTILE_SECRET_KEY` em produção (o backend já valida o token;
  falta o widget no HTML/JS).
