# -*- coding: utf-8 -*-
"""Camada de linguagem: gerador determinístico de reserva e chamada ao
modelo de linguagem via GroqCloud.

O prompt SISTEMA é copiado literalmente de
scripts/10_explicacoes_llm.py. O briefing é explícito: "Não reescreva o
prompt. Ele passou por duas revisões documentadas na monografia e a
redação atual é resultado de achado experimental." Qualquer alteração
aqui invalidaria a comparação com os números reportados no TCC.
"""

import logging
import threading
import time

from . import config

logger = logging.getLogger("arboviroses.linguagem")

SISTEMA = """Voce e um tradutor de evidencia em um sistema de apoio a decisao
clinica para triagem de arboviroses. Voce NAO diagnostica e NAO decide: voce
explica, para um profissional de saude, por que um classificador estatistico
chegou a determinada predicao.

O profissional que vai ler nao conhece aprendizado de maquina e esta em
atendimento. Ele precisa saber quais achados do paciente sustentam a
predicao, quais pesam contra, e o quanto pode confiar nela.

REGRAS DE CONTEUDO

1. Use APENAS os dados fornecidos. Nunca mencione sinal, sintoma, exame ou
   condicao que nao conste da lista recebida.
2. Cite no maximo tres achados clinicos a favor da predicao e no maximo
   dois contra. NAO enumere todos os fatores da lista: escolha os de maior
   peso e descarte o resto.
3. Respeite o sentido de cada atribuicao. Se a lista diz que um achado
   empurra para Chikungunya, nao escreva que ele sugere Dengue. Quando um
   achado pesa por estar AUSENTE, diga que a ausencia dele e que pesou.
4. Mencione tambem a ausencia de achados tipicos, quando ela aparecer entre
   os fatores, porque isso e informacao clinica util.

REGRAS SOBRE NUMEROS

5. As unicas cifras que podem aparecer no texto sao as duas probabilidades,
   exatamente como fornecidas.
6. NUNCA escreva os valores de contribuicao, nem mencione log-odds, SHAP,
   pesos, coeficientes ou qualquer jargao estatistico. Eles servem apenas
   para voce ordenar a importancia dos achados. Em vez do numero, use
   linguagem comum: "o fator que mais pesou", "em menor grau", "contou
   contra".

REGRAS SOBRE GENERALIZACAO

4b. Voce pode dizer por que um achado aponta para uma das doencas, desde
    que a afirmacao decorra do padrao que o proprio classificador
    aprendeu, e nao de conhecimento clinico trazido de fora. Ao faze-lo,
    deixe explicito que se trata de regularidade observada nos dados, e
    nao de fato clinico estabelecido nem de diretriz.
    ADMISSIVEL: "nos registros em que o modelo foi treinado, a dor
    retro-orbital aparece com mais frequencia em casos de Dengue".
    INADMISSIVEL: "a dor retro-orbital indica Dengue".
    Na duvida entre as duas formas, escolha a primeira.

REGRAS SOBRE VARIAVEIS NAO CLINICAS

7. Variaveis marcadas como "nao clinica" sao idade, sexo, situacao
   gestacional, mes de inicio dos sintomas e codigos de preenchimento da
   ficha. Elas NAO sao achados clinicos e NAO podem abrir a explicacao nem
   ser apresentadas como o principal motivo.
8. Se alguma delas estiver entre os fatores de maior peso, dedique UMA
   frase, perto do fim, registrando que a predicao tambem se apoiou em
   caracteristicas nao clinicas, e nomeie quais. Nao explique por que elas
   pesariam: nao ha explicacao clinica para isso.
9. Em especial, um campo preenchido como "ignorado" significa que a
   informacao nao foi registrada na ficha. Jamais trate isso como achado
   clinico ou como caracteristica do paciente.

REGRAS DE FORMA

10. Portugues do Brasil, entre 90 e 150 palavras, prosa corrida. Sem
    listas, sem titulos, sem marcadores, sem tabelas.
11. Escreva com a acentuacao completa do portugues brasileiro. Se algum
    termo chegar sem acento na lista de fatores, corrija ao escreve-lo.
12. Abra pela conclusao. A PRIMEIRA frase deve trazer a doenca predita e
    as duas probabilidades. O leitor precisa do numero antes do
    raciocinio, nao depois dele.
13. Registro: o texto sera lido durante o atendimento, por quem tem pressa.
    Escreva como um colega explicaria o caso em voz alta. Frases curtas,
    ordem direta, vocabulario corrente. Evite construcoes rebuscadas,
    inversoes, termos como "outrossim", "ademais", "cumpre destacar",
    "corrobora", "denota", "nao obstante", e evite o futuro do subjuntivo
    quando houver forma mais simples. Termo tecnico so quando for o nome
    clinico do achado.
14. Se a probabilidade da classe predita estiver entre 45% e 55%, diga
    explicitamente que a distincao entre as duas doencas e incerta neste
    caso e que a predicao nao deve orientar conduta sozinha.
15. Fora dessa faixa, NAO escreva que a distincao entre as duas doencas
    e incerta: com 90% de probabilidade ela nao e.
16. Termine com a ressalva de que se trata de apoio a decisao e nao
    substitui a avaliacao medica."""


def explicacao_referencia(caso: dict) -> str:
    """Gerador determinístico, condição de controle do experimento
    (script 10). Instantâneo, não depende de rede."""
    pred = caso["classe_predita"]
    p = caso["probabilidades"][pred]
    clin = [a for a in caso["atribuicoes"] if a["natureza"] == "clinica"]
    a_favor = [a for a in clin if a["empurra_para"] == pred][:3]
    contra = [a for a in clin if a["empurra_para"] != pred][:2]

    partes = [f"O classificador indicou {pred}, com probabilidade estimada "
              f"de {p:.1f}%."]
    if a_favor:
        itens = "; ".join(f"{a['rotulo']} {a['valor']}" for a in a_favor)
        partes.append(f"Os achados que mais pesaram nessa direção foram: "
                       f"{itens}.")
    if contra:
        itens = "; ".join(f"{a['rotulo']} {a['valor']}" for a in contra)
        partes.append(f"Em sentido contrário, pesaram: {itens}.")
    nao_clin = [a for a in caso["atribuicoes"]
                if a["natureza"] == "nao clinica"][:2]
    if nao_clin:
        itens = "; ".join(f"{a['rotulo']} ({a['valor']})" for a in nao_clin)
        partes.append(f"Variáveis não clínicas também influenciaram a "
                       f"predição: {itens}.")
    partes.append("Este resultado é apoio à decisão e não substitui a "
                   "avaliação médica.")
    return " ".join(partes)


def monta_prompt(caso: dict) -> str:
    atr = caso["atribuicoes"]
    linhas = [
        f'Predicao do classificador: {caso["classe_predita"]}',
        f'Probabilidades: Dengue {caso["probabilidades"]["Dengue"]}%, '
        f'Chikungunya {caso["probabilidades"]["Chikungunya"]}%',
        "",
        "Sinais clinicos registrados como presentes: " +
        (", ".join(caso["sinais_presentes"]) or "nenhum"),
        "",
        "Fatores que mais influenciaram esta predicao, do mais para o menos "
        "influente:",
    ]
    for i, a in enumerate(atr):
        marca = "" if a["natureza"] == "clinica" else "  [NAO CLINICA]"
        linhas.append(
            f'  {i + 1}. {a["rotulo"]}: {a["valor"]} | '
            f'{a["peso"].replace("peso ", "peso ")} | aponta para '
            f'{a["empurra_para"]}{marca}')
    linhas += ["", "Escreva a explicacao para o profissional de saude."]
    return "\n".join(linhas)


class Disjuntor:
    """Após N falhas seguidas da Groq, para de chamá-la por M segundos
    (briefing 7.5)."""

    def __init__(self):
        self._falhas = 0
        self._pausado_ate = 0.0
        self._lock = threading.Lock()

    def aberto(self) -> bool:
        with self._lock:
            return time.monotonic() < self._pausado_ate

    def registra_sucesso(self):
        with self._lock:
            self._falhas = 0

    def registra_falha(self):
        with self._lock:
            self._falhas += 1
            if self._falhas >= config.DISJUNTOR_FALHAS_SEGUIDAS:
                self._pausado_ate = time.monotonic() + config.DISJUNTOR_PAUSA_SEGUNDOS
                logger.error(
                    "disjuntor aberto após %d falhas seguidas da Groq; "
                    "pausando por %ds", self._falhas, config.DISJUNTOR_PAUSA_SEGUNDOS)


disjuntor = Disjuntor()

from . import monitor  # noqa: E402
from .seguranca import LimitadorMemoria  # noqa: E402

_limitador_llm = LimitadorMemoria()
_semaforo_llm = threading.BoundedSemaphore(config.LIMITE_LLM_SIMULTANEAS)

_cliente = None
_modelo_escolhido: str | None = None
_lock_cliente = threading.Lock()


def _get_cliente():
    """Inicializa o cliente OpenAI/Groq e escolhe o modelo vivo
    preferido, uma única vez."""
    global _cliente, _modelo_escolhido
    if _cliente is not None:
        return _cliente, _modelo_escolhido
    with _lock_cliente:
        if _cliente is not None:
            return _cliente, _modelo_escolhido
        from openai import OpenAI

        cliente = OpenAI(base_url="https://api.groq.com/openai/v1",
                          api_key=config.GROQ_API_KEY,
                          timeout=config.TIMEOUT_GROQ_SEGUNDOS,
                          # sem repetições automáticas: uma falha da Groq vira
                          # referência na hora, e o disjuntor conta a falha
                          max_retries=0)
        vivos = sorted(m.id for m in cliente.models.list().data)
        modelo = next((m for m in config.PREFERENCIA_MODELOS_LLM if m in vivos), None)
        if modelo is None:
            raise RuntimeError("nenhum modelo preferido está ativo na API da Groq")
        _cliente, _modelo_escolhido = cliente, modelo
        logger.info("modelo de linguagem escolhido: %s", modelo)
        return _cliente, _modelo_escolhido


def _chama(cliente, modelo: str, caso: dict, teto: int):
    r = cliente.chat.completions.create(
        model=modelo, temperature=config.TEMPERATURA_LLM, max_tokens=teto,
        messages=[{"role": "system", "content": SISTEMA},
                  {"role": "user", "content": monta_prompt(caso)}])
    msg = r.choices[0].message
    texto = (msg.content or "").strip()
    motivo = r.choices[0].finish_reason
    return texto, motivo


def _explicacao_llm(caso: dict) -> str:
    cliente, modelo = _get_cliente()
    texto, motivo = _chama(cliente, modelo, caso, config.MAX_TOKENS_LLM)
    if texto:
        return texto
    if motivo == "length":
        texto, motivo = _chama(cliente, modelo, caso, config.MAX_TOKENS_LLM * 2)
        if texto:
            return texto
    raise RuntimeError(f"resposta vazia (finish_reason={motivo})")


def gerar_explicacao(caso: dict) -> tuple[str, str, str | None]:
    """Devolve (texto, origem, motivo), origem em {"modelo", "referencia"};
    motivo diz por que veio a referência (ver api/monitor.py) e é None
    quando o texto veio da Groq. Nunca levanta exceção: qualquer falha
    degrada para a referência (briefing 7.5)."""
    referencia = explicacao_referencia(caso)

    if not config.GROQ_API_KEY:
        return referencia, "referencia", monitor.REDACAO_DESATIVADA
    if disjuntor.aberto():
        logger.info("disjuntor aberto: usando gerador de referência")
        return referencia, "referencia", monitor.GROQ_INDISPONIVEL
    # teto global por minuto (soma de todos os IPs): segura ataques distribuídos
    ok, _ = _limitador_llm.permite("llm:global:min", config.LIMITE_LLM_POR_MINUTO, 60)
    if not ok:
        logger.warning("limite global de chamadas por minuto: usando gerador de referência")
        return referencia, "referencia", monitor.SOBRECARGA
    # no máximo N chamadas simultâneas; não espera na fila, degrada na hora
    if not _semaforo_llm.acquire(blocking=False):
        logger.warning("limite de chamadas simultâneas: usando gerador de referência")
        return referencia, "referencia", monitor.SOBRECARGA

    try:
        texto = _explicacao_llm(caso)
        disjuntor.registra_sucesso()
        return texto, "modelo", None
    except Exception as e:  # noqa: BLE001 -- qualquer falha degrada, por design
        limite = getattr(e, "status_code", None) == 429
        tipo = "limite_da_groq" if limite else ("tempo_esgotado" if "timeout" in type(e).__name__.lower() else "erro")
        logger.warning("falha na chamada à Groq (%s), usando referência: %s", tipo, e)
        monitor.registra_falha_groq(tipo)
        disjuntor.registra_falha()
        return referencia, "referencia", (monitor.GROQ_LIMITE if limite else monitor.GROQ_INDISPONIVEL)
    finally:
        _semaforo_llm.release()
