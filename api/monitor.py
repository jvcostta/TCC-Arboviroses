# -*- coding: utf-8 -*-
"""Contadores do dia (UTC) para o responsável acompanhar o uso da Groq
pelo /api/status. Em memória: zeram a cada dia e a cada reinício.
Não guarda nada do caso nem de quem enviou."""

import threading
import time

# motivos de a explicação vir do gerador de referência (campo motivo_referencia)
LIMITE_DIARIO = "limite_diario"          # teto global de análises do dia atingido
SOBRECARGA = "sobrecarga"                # teto por minuto ou chamadas simultâneas
GROQ_INDISPONIVEL = "groq_indisponivel"  # erro, tempo esgotado ou disjuntor aberto
GROQ_LIMITE = "groq_limite"              # a própria Groq recusou por limite de uso (429)
TEXTO_REPROVADO = "texto_reprovado"      # a verificação reprovou o texto da Groq
REDACAO_DESATIVADA = "redacao_desativada"  # sem GROQ_API_KEY no servidor

_lock = threading.Lock()
_estado: dict = {}


def _hoje() -> str:
    return time.strftime("%Y-%m-%d", time.gmtime())


def _zera_se_novo_dia():
    if _estado.get("dia") != _hoje():
        _estado.clear()
        _estado.update({"dia": _hoje(), "analises": 0, "respostas_do_cache": 0,
                        "texto_da_groq": 0, "texto_de_referencia": {},
                        "ultima_falha_groq": None})


def registra_analise():
    with _lock:
        _zera_se_novo_dia()
        _estado["analises"] += 1


def registra_cache():
    with _lock:
        _zera_se_novo_dia()
        _estado["respostas_do_cache"] += 1


def registra_texto(origem: str, motivo: str | None):
    with _lock:
        _zera_se_novo_dia()
        if origem == "modelo":
            _estado["texto_da_groq"] += 1
        else:
            por_motivo = _estado["texto_de_referencia"]
            por_motivo[motivo or "outro"] = por_motivo.get(motivo or "outro", 0) + 1


def registra_falha_groq(tipo: str):
    with _lock:
        _zera_se_novo_dia()
        _estado["ultima_falha_groq"] = {
            "tipo": tipo, "em": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}


def resumo() -> dict:
    with _lock:
        _zera_se_novo_dia()
        return {k: (dict(v) if isinstance(v, dict) else v) for k, v in _estado.items()}
