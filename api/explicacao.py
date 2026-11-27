# -*- coding: utf-8 -*-
"""Camada de explicabilidade (SHAP), para um único caso.

Reaproveita, tal como o briefing pede (seção 6.3), os dicionários e a
lógica de scripts/09_shap_explicabilidade.py: LEGIVEL, MESES, descreve()
e a convenção de sinal (SHAP positivo empurra para Dengue).
"""

import logging

import numpy as np
import shap

from .modelo import servico_modelo

logger = logging.getLogger("arboviroses.explicacao")

TOP_K = 8

ROTULO_CLASSE = {0: "Chikungunya", 1: "Dengue"}

# idêntico ao script 09
LEGIVEL = {
    "FEBRE": "febre", "MIALGIA": "mialgia", "CEFALEIA": "cefaleia",
    "EXANTEMA": "exantema", "VOMITO": "vômito", "NAUSEA": "náusea",
    "DOR_COSTAS": "dor nas costas", "DOR_RETRO": "dor retro-orbital",
    "CONJUNTVIT": "conjuntivite", "ARTRITE": "artrite",
    "ARTRALGIA": "artralgia", "PETEQUIA_N": "petéquias",
    "LEUCOPENIA": "leucopenia", "LACO": "prova do laço positiva",
    "DIABETES": "diabetes", "HIPERTENSA": "hipertensão arterial",
    "RENAL": "doença renal crônica", "AUTO_IMUNE": "doença autoimune",
    "HEMATOLOG": "doença hematológica", "HEPATOPAT": "hepatopatia",
    "ACIDO_PEPT": "doença ácido-péptica",
    "NU_IDADE_N": "idade", "CS_SEXO": "sexo",
    "CS_GESTANT": "situação gestacional", "MES_SINTOMA": "mês de início",
}
BINARIAS_SET = {
    k for k in LEGIVEL
    if k not in ("NU_IDADE_N", "CS_SEXO", "CS_GESTANT", "MES_SINTOMA")
}
MESES = {1: "janeiro", 2: "fevereiro", 3: "março", 4: "abril", 5: "maio",
          6: "junho", 7: "julho", 8: "agosto", 9: "setembro",
          10: "outubro", 11: "novembro", 12: "dezembro"}


def descreve(col: str, valor) -> str:
    if col in BINARIAS_SET:
        return "presente" if valor == 1 else "ausente"
    if col == "NU_IDADE_N":
        n = int(round(valor))
        return f"{n} ano" if n == 1 else f"{n} anos"
    if col == "CS_SEXO":
        return {0: "masculino", 1: "feminino"}.get(int(valor), "ignorado")
    if col == "CS_GESTANT":
        return {1: "1º trimestre", 2: "2º trimestre", 3: "3º trimestre",
                4: "idade gestacional ignorada", 5: "não gestante",
                6: "não se aplica"}.get(int(valor), "ignorado")
    if col == "MES_SINTOMA":
        return MESES.get(int(valor), f"mês {int(valor)}")
    return str(valor)


def peso_qualitativo(posicao: int, total: int) -> str:
    """Mesma função do script 10: converte posição no ordenamento em
    rótulo verbal, sem expor o valor numérico de contribuição."""
    if posicao == 0:
        return "peso maior"
    if posicao < max(2, total // 3):
        return "peso alto"
    if posicao < max(4, 2 * total // 3):
        return "peso medio"
    return "peso menor"


class ExplicadorIndisponivel(Exception):
    pass


_explainer = None


def _get_explainer():
    global _explainer
    if _explainer is None:
        if not servico_modelo.disponivel:
            raise ExplicadorIndisponivel("modelo indisponível")
        _explainer = shap.TreeExplainer(servico_modelo.modelo)
    return _explainer


def shap_vetor(x_linha: np.ndarray) -> np.ndarray:
    """Vetor SHAP (classe Dengue) para uma única linha."""
    explainer = _get_explainer()
    sv = explainer.shap_values(x_linha)
    if isinstance(sv, list):
        sv = sv[-1]
    sv = np.asarray(sv)
    if sv.ndim == 3:
        sv = sv[:, :, -1]
    return sv[0]


def monta_atribuicoes(x_linha: np.ndarray, contrib: np.ndarray) -> list[dict]:
    features = servico_modelo.features
    ordem = np.argsort(np.abs(contrib))[::-1][:TOP_K]
    total = len(ordem)
    atribuicoes = []
    for i, j in enumerate(ordem):
        col = features[j]
        valor = x_linha[0, j]
        atribuicoes.append({
            "variavel": col,
            "rotulo": LEGIVEL.get(col, col),
            "valor": descreve(col, valor),
            "empurra_para": "Dengue" if contrib[j] > 0 else "Chikungunya",
            "peso": peso_qualitativo(i, total),
            "natureza": "clinica" if col in BINARIAS_SET else "nao clinica",
            "contribuicao": round(float(contrib[j]), 4),
        })
    return atribuicoes


def sinais_presentes(x_linha: np.ndarray) -> list[str]:
    features = servico_modelo.features
    return [LEGIVEL[c] for i, c in enumerate(features)
            if c in BINARIAS_SET and x_linha[0, i] == 1]
