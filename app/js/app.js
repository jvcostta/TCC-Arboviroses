(() => {
  "use strict";

  const SINAIS = [
    ["FEBRE", "febre", "thermometer"], ["CEFALEIA", "cefaleia", "brain"],
    ["VOMITO", "vômito", "droplet"], ["DOR_COSTAS", "dor nas costas", "bone"],
    ["CONJUNTVIT", "conjuntivite", "scan-eye"], ["ARTRITE", "artrite", "bone"],
    ["LEUCOPENIA", "leucopenia", "test-tube"], ["MIALGIA", "mialgia", "zap"],
    ["EXANTEMA", "exantema", "waves"], ["NAUSEA", "náusea", "frown"],
    ["DOR_RETRO", "dor retro-orbital", "eye"], ["ARTRALGIA", "artralgia", "bone"],
    ["PETEQUIA_N", "petéquias", "droplets"], ["LACO", "prova do laço", "activity"],
  ];

  const COMORBIDADES = [
    ["DIABETES", "diabetes", "droplet"], ["RENAL", "doença renal crônica", "waves"],
    ["HEMATOLOG", "doença hematológica", "droplets"],
    ["ACIDO_PEPT", "doença ácido-péptica", "flask-round"],
    ["HIPERTENSA", "hipertensão", "heart-pulse"],
    ["AUTO_IMUNE", "doença autoimune", "shield-alert"],
    ["HEPATOPAT", "hepatopatia", "flask-conical"],
  ];

  function montaGrade(container, itens) {
    const el = document.getElementById(container);
    el.innerHTML = itens.map(([chave, rotulo, icone]) => `
      <label class="item-sinal">
        <input type="checkbox" name="${chave}" value="1">
        <svg class="icone" aria-hidden="true"><use href="assets/icons-sprite.svg#icon-${icone}"></use></svg>
        <span>${rotulo}</span>
      </label>`).join("");
  }

  montaGrade("grade-sinais", SINAIS);
  montaGrade("grade-comorbidades", COMORBIDADES);

  const form = document.getElementById("form-ficha");
  const botao = document.getElementById("botao-analisar");
  const estadoVazio = document.getElementById("estado-vazio");
  const conteudo = document.getElementById("resultado-conteudo");
  const carregando = document.getElementById("carregando");
  const textoCarregando = document.getElementById("texto-carregando");
  const blocoErro = document.getElementById("bloco-erro");
  const textoErro = document.getElementById("texto-erro");

  const barraPreenchimento = document.getElementById("barra-preenchimento");
  const barraLegenda = document.getElementById("barra-legenda");
  const avisoIncerto = document.getElementById("aviso-incerto");
  const listaAtribuicoes = document.getElementById("lista-atribuicoes");
  const textoExplicacao = document.getElementById("texto-explicacao");
  const explicacaoOrigem = document.getElementById("explicacao-origem");
  const verificacaoSelo = document.getElementById("verificacao-selo");

  function mostraSomente(id) {
    for (const e of [estadoVazio, conteudo, carregando, blocoErro]) {
      e.hidden = e.id !== id;
    }
  }

  function todosSinais() {
    const sinais = {};
    for (const [chave] of [...SINAIS, ...COMORBIDADES]) {
      const input = form.querySelector(`[name="${chave}"]`);
      sinais[chave] = input.checked ? 1 : 0;
    }
    return sinais;
  }

  // Tela de carregamento (briefing 4.5): passos narram o que o backend
  // está fazendo de fato (classificação, SHAP, redação), mas nunca
  // atrasam a resposta real — se ela chegar antes, a sequência é cortada.
  const PASSOS_CARREGAMENTO = [
    "Classificando o caso…",
    "Calculando os fatores que mais pesaram (SHAP)…",
    "Redigindo a explicação…",
  ];

  function iniciaSequenciaCarregamento() {
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduzido) {
      textoCarregando.textContent = "Classificando e redigindo a explicação";
      return () => {};
    }
    let i = 0;
    textoCarregando.textContent = PASSOS_CARREGAMENTO[0];
    const id = setInterval(() => {
      i = (i + 1) % PASSOS_CARREGAMENTO.length;
      textoCarregando.textContent = PASSOS_CARREGAMENTO[i];
    }, 700);
    return () => clearInterval(id);
  }

  async function enviar(pedido) {
    const resp = await fetch("/api/analisar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pedido),
    });
    const dados = await resp.json().catch(() => null);
    if (!resp.ok) {
      const erro = new Error(dados && dados.detail ? dados.detail : "erro");
      erro.status = resp.status;
      erro.detail = dados && dados.detail;
      throw erro;
    }
    return dados;
  }

  function renderizaResultado(r) {
    const pDengue = Math.round(r.probabilidades.Dengue * 1000) / 10;
    const pChik = Math.round(r.probabilidades.Chikungunya * 1000) / 10;
    const classeCor = r.faixa_incerta ? "incerto" : r.classe;

    barraPreenchimento.style.width = `${pDengue}%`;
    barraPreenchimento.dataset.classe = classeCor;
    barraLegenda.textContent =
      `${r.classe} · ${pDengue}% Dengue · ${pChik}% Chikungunya`;

    avisoIncerto.hidden = !r.faixa_incerta;

    listaAtribuicoes.innerHTML = r.atribuicoes.map((a) => `
      <li class="atribuicao">
        <span>${a.rotulo} ${a.valor}</span>
        <span class="atribuicao__seta" data-classe="${a.empurra_para}">→ ${a.empurra_para === "Dengue" ? "D" : "C"}</span>
      </li>`).join("");

    textoExplicacao.textContent = r.explicacao;
    explicacaoOrigem.hidden = r.origem_explicacao !== "referencia";
    verificacaoSelo.hidden = !(r.verificacao && r.verificacao.aprovada);

    mostraSomente("resultado-conteudo");
  }

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();

    const idade = Number(form.idade.value);
    const sexo = form.sexo.value;
    const gestacao = Number(form.gestacao.value);
    const mes_sintoma = Number(form.mes_sintoma.value);

    if (!sexo || !gestacao || !mes_sintoma || form.idade.value === "") {
      form.reportValidity();
      return;
    }

    const pedido = {
      sinais: todosSinais(),
      idade, sexo, gestacao, mes_sintoma,
    };

    botao.disabled = true;
    mostraSomente("carregando");
    const paraSequencia = iniciaSequenciaCarregamento();

    try {
      const resultado = await enviar(pedido);
      paraSequencia();
      renderizaResultado(resultado);
    } catch (e) {
      paraSequencia();
      let msg = "Não foi possível concluir a análise. Tente novamente.";
      if (e.status === 429) {
        msg = e.detail || "Você atingiu o limite de análises. Tente novamente mais tarde.";
      } else if (e.status === 503) {
        msg = e.detail || "O serviço está indisponível no momento.";
      } else if (e.status === 422 || e.status === 400) {
        msg = "Revise os dados do caso e tente novamente.";
      }
      textoErro.textContent = msg;
      mostraSomente("bloco-erro");
    } finally {
      botao.disabled = false;
    }
  });
})();
