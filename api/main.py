# -*- coding: utf-8 -*-
"""FastAPI: endpoint único POST /api/analisar + arquivos estáticos do
frontend. Ver briefing_aplicacao_web.md para o contrato completo."""

import asyncio
import copy
import hashlib
import json
import logging
import mimetypes
import os
import threading
import time
from collections import OrderedDict

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from . import config
from .explicacao import (ExplicadorIndisponivel, monta_atribuicoes,
                          shap_vetor, sinais_presentes)
from . import monitor
from .linguagem import gerar_explicacao
from .modelo import ModeloIndisponivel, servico_modelo
from .schemas import PedidoAnalise
from .seguranca import (ip_do_cliente, teto_global_atingido,
                         valida_corpo_bruto, verifica_limites_ip,
                         verifica_turnstile)
from .verificacao import verifica

logging.basicConfig(level=logging.INFO)

# a imagem python:slim não conhece .webp; sem isto, as fotos saem como text/plain
mimetypes.add_type("image/webp", ".webp")
logger = logging.getLogger("arboviroses.main")

MODO_DEV = config.AMBIENTE != "producao"

app = FastAPI(
    title="Triagem de arboviroses",
    docs_url="/docs" if MODO_DEV else None,
    redoc_url="/redoc" if MODO_DEV else None,
    openapi_url="/openapi.json" if MODO_DEV else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[config.CORS_ORIGIN],
    allow_credentials=False,
    allow_methods=["POST", "GET"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def cabecalhos_seguranca(request: Request, call_next):
    resposta = await call_next(request)
    # o navegador sempre revalida HTML/CSS/JS: evita combinar uma página
    # nova com um script antigo em cache (que quebra a ficha)
    if not request.url.path.startswith("/api/"):
        resposta.headers["Cache-Control"] = "no-cache"
    resposta.headers["X-Content-Type-Options"] = "nosniff"
    resposta.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    resposta.headers["Permissions-Policy"] = (
        "camera=(), microphone=(), geolocation=()"
    )
    resposta.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains"
    resposta.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "style-src 'self' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        "script-src 'self'; "
        "connect-src 'self'; "
        "frame-ancestors 'none'"
    )
    return resposta


@app.exception_handler(Exception)
async def excecao_generica(request: Request, exc: Exception):
    # nunca devolve rastreamento de pilha, caminho de arquivo ou nome de
    # biblioteca para fora (briefing 7.9); o detalhe fica só no log
    logger.exception("erro não tratado em %s", request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Erro interno. Tente novamente."})


@app.get("/api/status")
async def status():
    """Usado por monitoramento simples; não expõe detalhe de implementação.
    "hoje" traz os contadores do dia (UTC) para o responsável acompanhar a
    cota da Groq: zeram a cada dia e a cada reinício do servidor."""
    from .linguagem import disjuntor
    return {
        "modelo_disponivel": servico_modelo.disponivel,
        "redacao_por_llm_configurada": bool(config.GROQ_API_KEY),
        "disjuntor_groq_aberto": disjuntor.aberto(),
        "limites": {
            "analises_por_dia": config.LIMITE_GLOBAL_POR_DIA,
            "chamadas_groq_por_minuto": config.LIMITE_LLM_POR_MINUTO,
            "chamadas_groq_simultaneas": config.LIMITE_LLM_SIMULTANEAS,
        },
        "hoje": monitor.resumo(),
    }


@app.post("/api/analisar")
async def analisar(request: Request):
    ip = ip_do_cliente(request)
    verifica_limites_ip(ip)

    corpo = await valida_corpo_bruto(request)
    try:
        pedido = PedidoAnalise.model_validate_json(corpo)
    except Exception:
        raise HTTPException(status_code=422, detail="Corpo não corresponde ao esquema esperado.")

    await verifica_turnstile(pedido.turnstile_token, ip)

    # mesma ficha => mesma resposta, sem nova chamada à Groq (o modelo é determinístico)
    chave = _chave_cache(pedido)
    guardado = _cache_respostas.obtem(chave)
    if guardado is not None:
        monitor.registra_cache()
        return guardado

    try:
        resposta = await asyncio.wait_for(
            _processa(pedido), timeout=config.TIMEOUT_REQUISICAO_SEGUNDOS
        )
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Tempo de resposta excedido. Tente novamente.")
    # só guarda texto redigido pela Groq e aprovado: uma degradação momentânea
    # para a referência não fica presa no cache
    if resposta["origem_explicacao"] == "modelo" and resposta["verificacao"]["aprovada"]:
        _cache_respostas.guarda(chave, resposta)
    return resposta


class _CacheRespostas:
    """Cache em memória com validade e tamanho máximo (descarta o mais antigo).
    A chave é um hash da ficha; nada identifica quem enviou."""

    def __init__(self, ttl: int, maximo: int):
        self._ttl, self._maximo = ttl, maximo
        self._itens: "OrderedDict[str, tuple[float, dict]]" = OrderedDict()
        self._lock = threading.Lock()

    def obtem(self, chave: str):
        with self._lock:
            item = self._itens.get(chave)
            if item is None:
                return None
            criado, resposta = item
            if time.monotonic() - criado > self._ttl:
                del self._itens[chave]
                return None
            self._itens.move_to_end(chave)
            return copy.deepcopy(resposta)

    def guarda(self, chave: str, resposta: dict):
        with self._lock:
            self._itens[chave] = (time.monotonic(), copy.deepcopy(resposta))
            self._itens.move_to_end(chave)
            while len(self._itens) > self._maximo:
                self._itens.popitem(last=False)


_cache_respostas = _CacheRespostas(config.CACHE_TTL_SEGUNDOS, config.CACHE_MAX_ENTRADAS)


def _chave_cache(pedido: PedidoAnalise) -> str:
    dados = pedido.model_dump(exclude={"turnstile_token"})
    bruto = json.dumps(dados, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(bruto.encode()).hexdigest()


async def _processa(pedido: PedidoAnalise) -> dict:
    if not servico_modelo.disponivel:
        raise HTTPException(
            status_code=503,
            detail="A classificação está indisponível no momento. "
                   "O modelo ainda não foi carregado no servidor.",
        )

    try:
        x = servico_modelo.vetor_entrada(pedido)
        proba_dengue = float(servico_modelo.modelo.predict_proba(x)[:, 1][0])
        contrib = await asyncio.to_thread(shap_vetor, x)
    except ModeloIndisponivel as e:
        raise HTTPException(status_code=503, detail=str(e))
    except ExplicadorIndisponivel as e:
        raise HTTPException(status_code=503, detail=str(e))

    classe = "Dengue" if proba_dengue >= config.LIMIAR_DENGUE else "Chikungunya"
    p_dengue = round(proba_dengue * 100, 1)
    p_chik = round(100 - p_dengue, 1)
    faixa_incerta = config.FAIXA_INCERTA_MIN <= proba_dengue <= config.FAIXA_INCERTA_MAX

    atribuicoes = monta_atribuicoes(x, contrib)
    caso = {
        "classe_predita": classe,
        "probabilidades": {"Dengue": p_dengue, "Chikungunya": p_chik},
        "sinais_presentes": sinais_presentes(x),
        "atribuicoes": atribuicoes,
    }

    monitor.registra_analise()
    if teto_global_atingido():
        from .linguagem import explicacao_referencia
        texto, origem, motivo = explicacao_referencia(caso), "referencia", monitor.LIMITE_DIARIO
    else:
        texto, origem, motivo = await asyncio.to_thread(gerar_explicacao, caso)

    resultado_verificacao = verifica(texto, caso)
    if origem == "modelo" and resultado_verificacao["reprovacao_grave"]:
        # só as regras que falharam; o texto e os dados do caso não vão para o log
        logger.warning("texto da Groq reprovado: %s",
                       "; ".join(resultado_verificacao["falhas"]))
        from .linguagem import explicacao_referencia
        texto = explicacao_referencia(caso)
        origem, motivo = "referencia", monitor.TEXTO_REPROVADO
        resultado_verificacao = verifica(texto, caso)
    monitor.registra_texto(origem, motivo)

    atribuicoes_resposta = [
        {
            "rotulo": a["rotulo"], "valor": a["valor"],
            "empurra_para": a["empurra_para"],
            "peso": a["peso"].replace("peso ", ""),
            "natureza": a["natureza"],
        }
        for a in atribuicoes
    ]

    return {
        "classe": classe,
        "probabilidades": {"Dengue": p_dengue / 100, "Chikungunya": p_chik / 100},
        "faixa_incerta": faixa_incerta,
        "atribuicoes": atribuicoes_resposta,
        "explicacao": texto,
        "origem_explicacao": origem,
        "motivo_referencia": motivo,
        "verificacao": {
            "aprovada": resultado_verificacao["aprovado"],
            "criterios_falhos": resultado_verificacao["falhas"],
        },
    }


# frontend: build estático do Astro (frontend/dist). Três páginas em URLs
# limpas, mais /_astro (CSS, JS e fontes com hash). Estas rotas só servem
# o arquivo certo, sem template nem estado no servidor.
_DIR_FRONTEND = os.path.join(config.BASE_DIR, "frontend", "dist")


@app.get("/", include_in_schema=False)
async def pagina_inicio():
    return FileResponse(os.path.join(_DIR_FRONTEND, "index.html"))


@app.get("/equipe", include_in_schema=False)
async def pagina_equipe():
    return FileResponse(os.path.join(_DIR_FRONTEND, "equipe", "index.html"))


@app.get("/testar", include_in_schema=False)
async def pagina_testar():
    return FileResponse(os.path.join(_DIR_FRONTEND, "testar", "index.html"))


@app.get("/favicon.svg", include_in_schema=False)
async def favicon():
    return FileResponse(os.path.join(_DIR_FRONTEND, "favicon.svg"))


app.mount("/_astro", StaticFiles(directory=os.path.join(_DIR_FRONTEND, "_astro")), name="astro")
