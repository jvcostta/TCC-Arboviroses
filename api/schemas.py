# -*- coding: utf-8 -*-
"""Esquema fechado e rígido do endpoint único. Nenhum campo fora do
previsto é aceito: extra="forbid" rejeita, em vez de ignorar, qualquer
chave não prevista (briefing 7.2)."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

# as mesmas 21 chaves do script 09 (LEGIVEL), nesta ordem de exibição
SINAIS_VALIDOS = [
    "FEBRE", "MIALGIA", "CEFALEIA", "EXANTEMA", "VOMITO", "NAUSEA",
    "DOR_COSTAS", "DOR_RETRO", "CONJUNTVIT", "ARTRITE", "ARTRALGIA",
    "PETEQUIA_N", "LEUCOPENIA", "LACO",
    "DIABETES", "HIPERTENSA", "RENAL", "AUTO_IMUNE", "HEMATOLOG",
    "HEPATOPAT", "ACIDO_PEPT",
]


class Sinais(BaseModel):
    model_config = ConfigDict(extra="forbid")

    FEBRE: Literal[0, 1]
    MIALGIA: Literal[0, 1]
    CEFALEIA: Literal[0, 1]
    EXANTEMA: Literal[0, 1]
    VOMITO: Literal[0, 1]
    NAUSEA: Literal[0, 1]
    DOR_COSTAS: Literal[0, 1]
    DOR_RETRO: Literal[0, 1]
    CONJUNTVIT: Literal[0, 1]
    ARTRITE: Literal[0, 1]
    ARTRALGIA: Literal[0, 1]
    PETEQUIA_N: Literal[0, 1]
    LEUCOPENIA: Literal[0, 1]
    LACO: Literal[0, 1]
    DIABETES: Literal[0, 1]
    HIPERTENSA: Literal[0, 1]
    RENAL: Literal[0, 1]
    AUTO_IMUNE: Literal[0, 1]
    HEMATOLOG: Literal[0, 1]
    HEPATOPAT: Literal[0, 1]
    ACIDO_PEPT: Literal[0, 1]


class PedidoAnalise(BaseModel):
    model_config = ConfigDict(extra="forbid")

    sinais: Sinais
    idade: int = Field(ge=0, le=120)
    sexo: Literal["M", "F", "I"]
    gestacao: Literal[1, 2, 3, 4, 5, 6, 9]
    mes_sintoma: int = Field(ge=1, le=12)
    turnstile_token: str | None = None
