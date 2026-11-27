# Artefatos do modelo

Esta pasta precisa conter dois arquivos, fornecidos pelo autor do TCC.
**Eles não estão neste repositório** porque não podem ser fabricados:
nenhum peso de modelo foi inventado para esta aplicação.

## `modelo_xgboost.json`

Exportado a partir do script `09_shap_explicabilidade.py` (ou do script
que produziu o modelo final de 25 variáveis), assim:

```python
modelo.save_model("modelo_xgboost.json")
```

## `FEATURES.json`

A lista ORDENADA dos 25 nomes de coluna usados no treino (as mesmas que
`FEATURES` nos scripts 08/09), por exemplo:

```python
import json
with open("FEATURES.json", "w", encoding="utf-8") as f:
    json.dump(FEATURES, f, ensure_ascii=False, indent=2)
```

A ordem importa: o backend monta o vetor de entrada consultando esta
lista por nome, então uma lista errada ou incompleta produz uma
predição silenciosamente errada, não um erro visível.

## Até estes arquivos chegarem

A API sobe normalmente sem eles (para permitir revisar o frontend e o
restante do backend), mas `POST /api/analisar` responde `503` com a
mensagem "A classificação está indisponível no momento." em vez de
adivinhar pesos ou treinar um modelo substituto — ver
`briefing_aplicacao_web.md`, seção 6.1.

## Verifique antes de publicar

- `api/modelo.py` codifica `CS_SEXO` como `{"M": 0, "F": 1, "I": 9}`,
  copiado da função `descreve()` do script 09 para `{0: masculino, 1:
  feminino}`. O código usado para sexo "ignorado" (`"I"`) **não** foi
  confirmado contra o conjunto de treino real — confirme esse valor
  antes de aceitar predições com `sexo: "I"` em produção.
