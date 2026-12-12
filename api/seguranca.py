# -*- coding: utf-8 -*-
"""Validação de entrada e limitação de taxa (briefing, seção 7).

Token bucket em memória, em três camadas: por IP por minuto, por IP por
dia, e um teto global diário que protege a cota da Groq. Para múltiplas
instâncias, troque o armazenamento em memória por Redis mantendo a
mesma interface (reservar/):contagem.
"""

import json
import logging
import threading
import time

import httpx
from fastapi import HTTPException, Request

from . import config


class LimitadorMemoria:
    """Janela deslizante simples por contador com expiração, por chave."""

    def __init__(self):
        self._contadores: dict[str, list[float]] = {}
        self._lock = threading.Lock()

    def permite(self, chave: str, limite: int, janela_segundos: float) -> tuple[bool, float]:
        agora = time.monotonic()
        with self._lock:
            eventos = self._contadores.setdefault(chave, [])
            corte = agora - janela_segundos
            eventos[:] = [t for t in eventos if t > corte]
            if len(eventos) >= limite:
                espera = janela_segundos - (agora - eventos[0])
                return False, max(espera, 0.0)
            eventos.append(agora)
            return True, 0.0


logger = logging.getLogger("arboviroses.seguranca")

_limitador = LimitadorMemoria()
_contador_global_lock = threading.Lock()
_contador_global = {"dia": None, "n": 0}


def ip_do_cliente(request: Request) -> str:
    """Lê X-Forwarded-For só quando a implantação está atrás de um
    proxy confiável e configurado assim (briefing 7.3); senão, usa o IP
    da conexão direta."""
    if config.ATRAS_DE_PROXY_CONFIAVEL:
        xff = request.headers.get("x-forwarded-for")
        if xff:
            return xff.split(",")[0].strip()
    return request.client.host if request.client else "desconhecido"


def verifica_limites_ip(ip: str):
    ok, espera = _limitador.permite(f"min:{ip}", config.LIMITE_IP_POR_MINUTO, 60)
    if not ok:
        raise HTTPException(
            status_code=429,
            detail="Você atingiu o limite de análises por minuto. "
                   f"Tente de novo em {int(espera) + 1} segundos.",
            headers={"Retry-After": str(int(espera) + 1)},
        )
    ok, _ = _limitador.permite(f"dia:{ip}", config.LIMITE_IP_POR_DIA, 86400)
    if not ok:
        raise HTTPException(
            status_code=429,
            detail="Você atingiu o limite de análises por dia. Tente novamente amanhã.",
        )


def teto_global_atingido() -> bool:
    """True quando o teto diário global de análises foi atingido. A
    chamada que serve de guarda para proteger a cota de tokens da Groq;
    ao retornar True, a API continua respondendo com o gerador de
    referência, não falha (briefing 7.5)."""
    hoje = time.strftime("%Y-%m-%d", time.gmtime())
    with _contador_global_lock:
        if _contador_global["dia"] != hoje:
            _contador_global["dia"] = hoje
            _contador_global["n"] = 0
        _contador_global["n"] += 1
        if _contador_global["n"] == config.LIMITE_GLOBAL_POR_DIA + 1:
            logger.error("teto diário de %d análises atingido: até a virada do dia (UTC), "
                         "as explicações vêm do gerador de referência", config.LIMITE_GLOBAL_POR_DIA)
        return _contador_global["n"] > config.LIMITE_GLOBAL_POR_DIA


async def valida_corpo_bruto(request: Request) -> bytes:
    content_type = request.headers.get("content-type", "")
    if "application/json" not in content_type:
        raise HTTPException(status_code=415, detail="Content-Type deve ser application/json.")

    corpo = await request.body()
    if len(corpo) > config.TAMANHO_MAX_CORPO_BYTES:
        raise HTTPException(status_code=413, detail="Corpo da requisição excede o limite permitido.")

    try:
        dados = json.loads(corpo)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="JSON inválido.")

    if _profundidade(dados) > config.PROFUNDIDADE_MAX_JSON:
        raise HTTPException(status_code=400, detail="Estrutura do corpo excede a profundidade permitida.")

    return corpo


def _profundidade(valor, atual: int = 0) -> int:
    if atual > config.PROFUNDIDADE_MAX_JSON + 1:
        return atual
    if isinstance(valor, dict):
        if not valor:
            return atual + 1
        return max(_profundidade(v, atual + 1) for v in valor.values())
    if isinstance(valor, list):
        if not valor:
            return atual + 1
        return max(_profundidade(v, atual + 1) for v in valor)
    return atual


async def verifica_turnstile(token: str | None, ip: str):
    """Valida o token invisível do Cloudflare Turnstile no servidor.
    Sem TURNSTILE_SECRET_KEY configurada, a verificação é pulada (útil
    em desenvolvimento local); documente isso antes de publicar."""
    if not config.TURNSTILE_ATIVO:
        return
    if not token:
        raise HTTPException(status_code=400, detail="Verificação de segurança ausente.")
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            r = await client.post(
                "https://challenges.cloudflare.com/turnstile/v0/siteverify",
                data={"secret": config.TURNSTILE_SECRET_KEY, "response": token, "remoteip": ip},
            )
            resultado = r.json()
        except Exception:
            raise HTTPException(status_code=503, detail="Verificação de segurança indisponível.")
    if not resultado.get("success"):
        raise HTTPException(status_code=400, detail="Verificação de segurança falhou.")
