(() => {
  "use strict";

  const SINAIS = [
    ["FEBRE", "febre"], ["CEFALEIA", "cefaleia"], ["VOMITO", "vômito"],
    ["DOR_COSTAS", "dor nas costas"], ["CONJUNTVIT", "conjuntivite"],
    ["ARTRITE", "artrite"], ["LEUCOPENIA", "leucopenia"],
    ["MIALGIA", "mialgia"], ["EXANTEMA", "exantema"], ["NAUSEA", "náusea"],
    ["DOR_RETRO", "dor retro-orbital"], ["ARTRALGIA", "artralgia"],
    ["PETEQUIA_N", "petéquias"], ["LACO", "prova do laço"],
  ];

  const COMORBIDADES = [
    ["DIABETES", "diabetes"], ["RENAL", "doença renal crônica"],
    ["HEMATOLOG", "doença hematológica"], ["ACIDO_PEPT", "doença ácido-péptica"],
    ["HIPERTENSA", "hipertensão"], ["AUTO_IMUNE", "doença autoimune"],
    ["HEPATOPAT", "hepatopatia"],
  ];

  function montaGrade(container, itens) {
    const el = document.getElementById(container);
    el.innerHTML = itens.map(([chave, rotulo]) => `
      <label class="item-sinal">
        <input type="checkbox" name="${chave}" value="1">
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
  const blocoErro = document.getElementById("bloco-erro");
  const textoErro = document.getElementById("texto-erro");

  const barraPreenchimento = document.getElementById("barra-preenchimento");
  const barraLegenda = document.getElementById("barra-legenda");
  const avisoIncerto = document.getElementById("aviso-incerto");
  const listaAtribuicoes = document.getElementById("lista-atribuicoes");
  const textoExplicacao = document.getElementById("texto-explicacao");
  const explicacaoOrigem = document.getElementById("explicacao-origem");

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

    try {
      const resultado = await enviar(pedido);
      renderizaResultado(resultado);
    } catch (e) {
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
