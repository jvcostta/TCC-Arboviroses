# -*- coding: utf-8 -*-
"""Carregamento do modelo XGBoost e montagem do vetor de features.

Depende de dois artefatos fornecidos pelo autor do TCC (briefing, 6.1):

  modelo_xgboost.json  exportado com modelo.save_model() a partir do
                       script 09, treinado sobre as 25 variáveis.
  FEATURES.json        lista ORDENADA dos 25 nomes de coluna. A ordem
                       importa: por isso o vetor de entrada é montado
                       por nome, consultando essa lista, nunca por
                       posição fixa no código.

Se um dos dois faltar, a API sobe mesmo assim (para permitir revisar o
frontend), mas /api/analisar devolve 503 em vez de adivinhar pesos.
"""

import json
import logging

import numpy as np
from xgboost import XGBClassifier

from . import config
from .schemas import PedidoAnalise

logger = logging.getLogger("arboviroses.modelo")

# Codificação de CS_SEXO replicada do script 09 (função descreve()):
# {0: masculino, 1: feminino}, 9 para ignorado -- confirmado contra
# modelo/casos_de_verificacao.json (um dos casos de referência traz
# CS_SEXO: 9), e consistente com o código 9 de CS_GESTANT ignorado.
CODIGO_SEXO = {"M": 0, "F": 1, "I": 9}


class ModeloIndisponivel(Exception):
    pass


class ServicoModelo:
    def __init__(self):
        self.modelo: XGBClassifier | None = None
        self.features: list[str] | None = None
        self.erro_carregamento: str | None = None
        self._carregar()

    def _carregar(self):
        try:
            with open(config.CAMINHO_FEATURES, encoding="utf-8") as f:
                dados = json.load(f)
            # aceita tanto uma lista simples quanto o formato mais rico
            # com metadados (chave "ordem"), para não travar em um
            # único formato de exportação
            self.features = dados["ordem"] if isinstance(dados, dict) else dados
            if not isinstance(self.features, list) or not self.features:
                raise ValueError("FEATURES.json deve conter uma lista não vazia de nomes de coluna")

            modelo = XGBClassifier()
            modelo.load_model(config.CAMINHO_MODELO)
            self.modelo = modelo
            logger.info("modelo carregado: %d features", len(self.features))
        except FileNotFoundError as e:
            self.erro_carregamento = (
                "artefatos do modelo não encontrados. Consulte modelo/README.md "
                f"({e.filename})"
            )
            logger.warning(self.erro_carregamento)
        except Exception as e:  # noqa: BLE001 -- registra qualquer falha de carga
            self.erro_carregamento = f"falha ao carregar o modelo: {e}"
            logger.warning(self.erro_carregamento)

    @property
    def disponivel(self) -> bool:
        return self.modelo is not None and self.features is not None

    def vetor_entrada(self, pedido: PedidoAnalise) -> np.ndarray:
        """Monta o vetor na ordem exata de self.features."""
        valores = pedido.sinais.model_dump()
        valores["NU_IDADE_N"] = float(pedido.idade)
        valores["CS_SEXO"] = CODIGO_SEXO[pedido.sexo]
        valores["CS_GESTANT"] = int(pedido.gestacao)
        valores["MES_SINTOMA"] = int(pedido.mes_sintoma)

        faltantes = [c for c in self.features if c not in valores]
        if faltantes:
            raise ModeloIndisponivel(
                f"FEATURES.json pede colunas que a API não sabe montar: {faltantes}"
            )
        linha = [valores[c] for c in self.features]
        return np.array([linha], dtype="float32")

    def prediz(self, pedido: PedidoAnalise) -> float:
        """Devolve a probabilidade de Dengue (classe 1)."""
        if not self.disponivel:
            raise ModeloIndisponivel(self.erro_carregamento or "modelo indisponível")
        x = self.vetor_entrada(pedido)
        return float(self.modelo.predict_proba(x)[:, 1][0])


servico_modelo = ServicoModelo()
