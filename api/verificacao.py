# -*- coding: utf-8 -*-
"""Verificação automática das explicações, adaptada de
scripts/11_verifica_explicacoes.py para rodar sobre um único caso antes
de a resposta sair para o navegador (briefing 7.6).

As duas falhas que derrubam o texto: alucinação de sinal e fidelidade
numérica. As outras três (cobertura, direção, ressalva) são registradas
mas não descartam o texto.
"""

import re
import unicodedata

from .explicacao import LEGIVEL

TOP_N_COBERTURA = 3
TOLERANCIA_PP = 1.0

TERMOS_PROIBIDOS = [
    "log-odds", "log odds", "logodds", "shap", "odds ratio",
    "coeficiente", "peso do modelo", "logito", "logit",
]
TERMOS_RESSALVA = [
    "apoio a decisao", "apoio à decisão", "nao substitui", "não substitui",
    "avaliacao medica", "avaliação médica", "profissional de saude",
    "profissional de saúde",
]

TODOS_ROTULOS = sorted(set(LEGIVEL.values()))
NAO_SINAIS = {"idade", "sexo", "situacao gestacional", "mes de inicio"}

VAZIAS = {"dor", "de", "do", "da", "nas", "na", "e", "prova", "doenca",
          "positiva", "mes", "situacao"}


def normaliza(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    saida = []
    for c in s:
        cat = unicodedata.category(c)
        if cat == "Pd":
            saida.append("-")
        elif cat == "Zs":
            saida.append(" ")
        else:
            saida.append(c)
    return " ".join("".join(saida).split())


def tokens_distintivos(rotulo: str) -> list[str]:
    return [t for t in normaliza(rotulo).replace("-", " ").split()
            if t not in VAZIAS and len(t) >= 4]


def posicao(texto_norm: str, rotulo: str) -> int:
    r = normaliza(rotulo)
    p = texto_norm.find(r)
    if p >= 0:
        return p
    for t in tokens_distintivos(rotulo):
        m = re.search(rf"\b{re.escape(t)}\w{{0,3}}\b", texto_norm)
        if m:
            return m.start()
    return -1


def cita(texto_norm: str, rotulo: str) -> bool:
    return posicao(texto_norm, rotulo) >= 0


def delimitadores(texto_norm: str) -> list[int]:
    return [m.start() for m in re.finditer(r"(?<!\d)[.;:,](?!\d)", texto_norm)]


def clausula(texto_norm: str, pos: int) -> str:
    if pos < 0:
        return ""
    marcas = delimitadores(texto_norm)
    ini = max([d for d in marcas if d < pos], default=-1)
    fins = [d for d in marcas if d >= pos]
    return texto_norm[ini + 1: fins[0] if fins else len(texto_norm)]


def verifica(texto: str, caso: dict) -> dict:
    """caso precisa de: atribuicoes (lista com rotulo/valor/empurra_para/
    natureza), sinais_presentes, probabilidades."""
    tn = normaliza(texto)
    atr = caso["atribuicoes"]
    falhas = []

    # 1. cobertura
    principais = atr[:TOP_N_COBERTURA]
    faltantes = [a for a in principais if not cita(tn, a["rotulo"])]
    if faltantes:
        so_nao_clinicas = all(a["natureza"] == "nao clinica" for a in faltantes)
        sufixo = " (todas nao clinicas)" if so_nao_clinicas else ""
        falhas.append(f'cobertura: nao citou {", ".join(a["rotulo"] for a in faltantes)}{sufixo}')
    cobertura_ok = not faltantes

    # 2. direção (só para achados clínicos presentes)
    erros_direcao = []
    for a in atr:
        if a["natureza"] != "clinica" or a["valor"] != "presente":
            continue
        p = posicao(tn, a["rotulo"])
        if p < 0:
            continue
        cl = clausula(tn, p)
        certa = normaliza(a["empurra_para"])
        errada = normaliza("Dengue" if a["empurra_para"] == "Chikungunya" else "Chikungunya")
        if errada in cl and certa not in cl:
            erros_direcao.append(f'{a["rotulo"]} -> {a["empurra_para"]}')
    direcao_ok = not erros_direcao
    if erros_direcao:
        falhas.append(f'direcao invertida: {", ".join(erros_direcao)}')

    # 3. alucinação
    presentes = {normaliza(s) for s in caso["sinais_presentes"]}
    alucinados = []
    for rot in TODOS_ROTULOS:
        rn = normaliza(rot)
        if rn in presentes or rot in NAO_SINAIS:
            continue
        p = posicao(tn, rot)
        if p < 0:
            continue
        cl = clausula(tn, p)
        afirma = any(t in cl for t in
                     ("presenca", "presente", "apresenta", "relatou", "queixa"))
        nega = any(t in cl for t in
                   ("ausencia", "ausente", "nao ", "sem ", "negou",
                    "nao foram", "nao identificad"))
        if afirma and not nega:
            alucinados.append(rot)
    alucinacao_ok = not alucinados
    if alucinados:
        falhas.append(f'sinal ausente citado como presente: {", ".join(alucinados)}')

    # 4. números
    permitidos = set(caso["probabilidades"].values())
    for a in atr:
        for n in re.findall(r"\d+[,.]?\d*", str(a["valor"])):
            permitidos.add(float(n.replace(",", ".")))
    permitidos.update({45.0, 50.0, 55.0})
    numeros = [float(n.replace(",", ".")) for n in re.findall(r"\d+[,.]?\d*", texto)]
    indevidos = [n for n in numeros if not any(abs(n - p) <= TOLERANCIA_PP for p in permitidos)]
    jargao = [t for t in TERMOS_PROIBIDOS if t in tn]
    numeros_ok = not indevidos and not jargao
    if indevidos:
        falhas.append(f'cifras nao fornecidas: {", ".join(str(n) for n in indevidos[:4])}')
    if jargao:
        falhas.append(f'jargao estatistico: {", ".join(jargao)}')

    # 5. ressalva obrigatória
    ressalva_ok = any(t in tn for t in (normaliza(x) for x in TERMOS_RESSALVA))
    if not ressalva_ok:
        falhas.append("sem ressalva de apoio a decisao")

    return {
        "cobertura_ok": cobertura_ok,
        "direcao_ok": direcao_ok,
        "alucinacao_ok": alucinacao_ok,
        "numeros_ok": numeros_ok,
        "ressalva_ok": ressalva_ok,
        "aprovado": all([cobertura_ok, direcao_ok, alucinacao_ok, numeros_ok, ressalva_ok]),
        # as duas que descartam o texto, conforme o briefing 7.6
        "reprovacao_grave": not (alucinacao_ok and numeros_ok),
        "falhas": falhas,
    }
