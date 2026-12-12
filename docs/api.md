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
Resposta: {"modelo_disponivel": true, "redacao_por_llm_configurada", "disjuntor_groq_aberto", "limites": {...}, "hoje": {...}}. Serve para health check e para acompanhar o uso do dia (UTC): análises, respostas do cache, textos da Groq, textos de referência por motivo e a última falha da Groq. Os contadores zeram a cada dia e a cada reinício.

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
    {"rotulo":"artralgia","valor":"ausente","empurra_para":"Dengue","peso":"maior","natureza":"clinica"}
  ],
  "explicacao": "texto em português…",
  "origem_explicacao": "modelo",
  "verificacao": {"aprovada": true, "criterios_falhos": []}
}
probabilidades vão de 0 a 1 (multiplique por 100 para exibir).
faixa_incerta é true quando P(dengue) está entre 0,45 e 0,55. Nesse caso, mostre um aviso de empate.
O limiar de decisão é 0,56, e não 0,5.
atribuicoes traz os 8 fatores de maior peso, do maior para o menor.
rotulo vem em minúsculas ("artralgia", "mês de início"). valor é "presente" ou "ausente" para sinais e comorbidades; para idade, sexo, gestação e mês, vem o valor por extenso ("42 anos", "feminino", "não gestante", "agosto").
peso vem sem o prefixo "peso " e sem acento, em quatro níveis pela posição no ordenamento: "maior" (o 1º fator), "alto", "medio" e "menor". Não há valor numérico de contribuição na resposta.
natureza vem sem acento: "clinica" (sinais e comorbidades) ou "nao clinica" (idade, sexo, gestação e mês).
origem_explicacao é "modelo" (texto gerado por LLM na Groq) ou "referencia" (gerador determinístico).
motivo_referencia é null quando o texto veio da Groq; senão diz por que veio a referência: "limite_diario" (teto global do dia), "sobrecarga" (mais de 20 chamadas à Groq por minuto, somando todos os IPs, ou mais de 3 simultâneas), "groq_limite" (a Groq recusou por limite de uso), "groq_indisponivel" (erro, tempo esgotado ou disjuntor aberto), "texto_reprovado" (a verificação reprovou o texto) ou "redacao_desativada" (sem GROQ_API_KEY).
A mesma ficha devolve a resposta guardada em cache por até 24 h, sem nova chamada à Groq (só respostas redigidas pela Groq e aprovadas).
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
