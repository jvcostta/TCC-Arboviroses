API de triagem de arboviroses: como conectar um frontend
Base
Tecnologia: FastAPI, servido na porta 8000 (docker compose up). Local: http://localhost:8000.
Mesma origem: a própria API serve o frontend (/, /equipe, /testar, /css, /js, /assets). Por isso o fetch usa caminho relativo: fetch("/api/analisar", …).
Frontend em outra origem: defina CORS_ORIGIN no .env com a origem exata, por exemplo https://meusite.com. Não aceita *.
O CORS permite apenas os métodos GET e POST e apenas o header Content-Type. Não há cookies nem credenciais.
CSP: o connect-src é 'self'. Se o frontend ficar em outro domínio, esse cabeçalho precisa ser ajustado em api/main.py:59.
Documentação interativa: /docs e /openapi.json só existem com AMBIENTE diferente de producao.
Endpoints
GET /api/status
Resposta: {"modelo_disponivel": true}. Serve para health check.

POST /api/analisar
Este é o endpoint principal.

Requisição

O header Content-Type: application/json é obrigatório.
O corpo tem no máximo 4 KB e profundidade de JSON até 3.
O esquema é fechado. Qualquer chave extra gera erro 422, e todos os campos são obrigatórios, exceto turnstile_token.

{
  "sinais": {
    "FEBRE":1,"MIALGIA":0,"CEFALEIA":1,"EXANTEMA":0,"VOMITO":0,"NAUSEA":0,
    "DOR_COSTAS":0,"DOR_RETRO":0,"CONJUNTVIT":0,"ARTRITE":1,"ARTRALGIA":1,
    "PETEQUIA_N":0,"LEUCOPENIA":0,"LACO":0,
    "DIABETES":0,"HIPERTENSA":0,"RENAL":0,"AUTO_IMUNE":0,
    "HEMATOLOG":0,"HEPATOPAT":0,"ACIDO_PEPT":0
  },
  "idade": 42,
  "sexo": "F",
  "gestacao": 5,
  "mes_sintoma": 8,
  "turnstile_token": null
}
Campo	Tipo e valores
sinais.*	21 chaves, cada uma com 0 ou 1 (14 sinais clínicos e 7 comorbidades)
idade	inteiro de 0 a 120
sexo	"M", "F" ou "I"
gestacao	1, 2 e 3 (trimestres), 4 (IG ignorada), 5 (não), 6 (não se aplica), 9 (ignorado)
mes_sintoma	inteiro de 1 a 12
turnstile_token	string ou null. Só é exigido se TURNSTILE_SECRET_KEY estiver configurada no servidor (Cloudflare Turnstile)
Resposta 200


{
  "classe": "Dengue",
  "probabilidades": {"Dengue": 0.62, "Chikungunya": 0.38},
  "faixa_incerta": false,
  "atribuicoes": [
    {"rotulo":"Artralgia","valor":"ausente","empurra_para":"Dengue","peso":"alto","natureza":"clínica"}
  ],
  "explicacao": "texto em português…",
  "origem_explicacao": "modelo",
  "verificacao": {"aprovada": true, "criterios_falhos": []}
}
probabilidades vão de 0 a 1 (multiplique por 100 para exibir).
faixa_incerta é true quando P(dengue) está entre 0,45 e 0,55. Nesse caso, mostre um aviso de empate.
O limiar de decisão é 0,56, e não 0,5.
peso vem sem o prefixo "peso ": o valor é baixo, médio ou alto (conforme o código de normalização).
natureza indica se o fator é clínico ou não clínico.
origem_explicacao é "modelo" (texto gerado por LLM na Groq) ou "referencia" (gerador determinístico). A referência entra quando o teto diário é atingido ou quando a verificação reprova o texto.
Erros (todos em {"detail": "mensagem em pt-BR"})

Status	Causa
400	JSON inválido, profundidade excedida, ou Turnstile ausente/falho
413	corpo maior que 4 KB
415	Content-Type diferente de application/json
422	corpo fora do esquema (campo faltando, extra ou fora do domínio)
429	limite de taxa. Traz o header Retry-After quando o limite é por minuto
503	modelo ou explicador não carregado, ou Turnstile indisponível
504	tempo excedido (35 s)
500	erro interno genérico
O detail já vem pronto para exibir ao usuário.

Limites
5 análises por minuto por IP, 50 por dia por IP e 180 por dia no total (teto global).
O teto global não gera erro: a API passa a responder com origem_explicacao: "referencia".
Atrás de proxy, defina ATRAS_DE_PROXY_CONFIAVEL=true para que o IP seja lido do X-Forwarded-For.
Exemplo de chamada

const r = await fetch("/api/analisar", {
  method: "POST",
  headers: {"Content-Type": "application/json"},
  body: JSON.stringify(pedido)
});
const dados = await r.json();
if (!r.ok) throw new Error(dados.detail);
Variáveis do .env
GROQ_API_KEY, CORS_ORIGIN, ATRAS_DE_PROXY_CONFIAVEL, LIMITE_IP_POR_MINUTO, LIMITE_IP_POR_DIA, LIMITE_GLOBAL_POR_DIA, LIMIAR_DENGUE, TURNSTILE_SECRET_KEY e AMBIENTE.

Observação sobre o index.html que você colou
O render() do demo usa uma regra simulada no navegador. Para ligar à API:

Monte o objeto sinais com checked ? 1 : 0 para as 21 chaves.
Faça o POST e preencha a tela com a resposta.
Inclua conjuntivite (CONJUNTVIT) nos sinais. A lista SIG já tem esse campo.
Há também diferenças de valor entre a resposta da API e o que o render() mostra hoje:

A API devolve valor como texto ("presente" ou "ausente").
A API devolve peso como baixo, médio ou alto.
Não existe .w numérico na resposta.