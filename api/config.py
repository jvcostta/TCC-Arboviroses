# -*- coding: utf-8 -*-
"""Configuração central do backend. Lê tudo de variáveis de ambiente."""

import os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELO_DIR = os.path.join(BASE_DIR, "modelo")

CAMINHO_MODELO = os.environ.get(
    "CAMINHO_MODELO", os.path.join(MODELO_DIR, "modelo_xgboost.json")
)
CAMINHO_FEATURES = os.environ.get(
    "CAMINHO_FEATURES", os.path.join(MODELO_DIR, "FEATURES.json")
)

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")

# mesmo limiar calibrado no script 14, não 0,5 (ver briefing, seção 6.2)
LIMIAR_DENGUE = float(os.environ.get("LIMIAR_DENGUE", "0.56"))
FAIXA_INCERTA_MIN = 0.45
FAIXA_INCERTA_MAX = 0.55

CORS_ORIGIN = os.environ.get("CORS_ORIGIN", "http://localhost:8000")

# confie em X-Forwarded-For só se estiver atrás de um proxy configurado assim
ATRAS_DE_PROXY_CONFIAVEL = os.environ.get("ATRAS_DE_PROXY_CONFIAVEL", "false").lower() == "true"

# limitação de taxa, três camadas (briefing 7.3)
LIMITE_IP_POR_MINUTO = int(os.environ.get("LIMITE_IP_POR_MINUTO", "5"))
LIMITE_IP_POR_DIA = int(os.environ.get("LIMITE_IP_POR_DIA", "50"))
# teto global diário: a camada gratuita da Groq observou 200.000 tokens/dia
# e ~950 tokens por caso em novembro de 2026. Fique com folga.
LIMITE_GLOBAL_POR_DIA = int(os.environ.get("LIMITE_GLOBAL_POR_DIA", "180"))

# proteções da cota da Groq contra rajadas e repetição. Ao estourar, a API
# não falha: a explicação vem do gerador de referência.
LIMITE_LLM_SIMULTANEAS = int(os.environ.get("LIMITE_LLM_SIMULTANEAS", "3"))
LIMITE_LLM_POR_MINUTO = int(os.environ.get("LIMITE_LLM_POR_MINUTO", "20"))
# mesma ficha => mesma resposta, sem nova chamada à Groq. Guarda só a resposta,
# indexada por um hash da ficha, em memória do servidor.
CACHE_TTL_SEGUNDOS = int(os.environ.get("CACHE_TTL_SEGUNDOS", str(24 * 3600)))
CACHE_MAX_ENTRADAS = int(os.environ.get("CACHE_MAX_ENTRADAS", "1000"))

TURNSTILE_SECRET_KEY = os.environ.get("TURNSTILE_SECRET_KEY", "")
TURNSTILE_ATIVO = bool(TURNSTILE_SECRET_KEY)

TIMEOUT_GROQ_SEGUNDOS = 30
TIMEOUT_REQUISICAO_SEGUNDOS = 35

TAMANHO_MAX_CORPO_BYTES = 4 * 1024
PROFUNDIDADE_MAX_JSON = 3

TEMPERATURA_LLM = 0.2
MAX_TOKENS_LLM = 1600
PREFERENCIA_MODELOS_LLM = [
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.8-27b",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
]

# disjuntor: após N falhas seguidas da Groq, pausa por M segundos
DISJUNTOR_FALHAS_SEGUIDAS = 5
DISJUNTOR_PAUSA_SEGUNDOS = 5 * 60

AMBIENTE = os.environ.get("AMBIENTE", "producao")
