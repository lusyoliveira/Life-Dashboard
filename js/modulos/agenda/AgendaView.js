import utils from "../../Utils/utils.js";
import { CategoriaViewModel } from "../categorias/CategoriasViewModel.js";
import { StatusViewModel } from "../status/StatusViewModel.js";
import { TipoViewModel } from "../tipos/TipoViewModel.js";
import { graficoPizza } from "../../componentes/graficos/GraficosFactory.js";
import { criarDataTable } from "../../componentes/tabelas/DataTable.js";
import { colunaAcoes } from "../../componentes/tabelas/colunasAcoes.js";
import { abrirModalAcao } from "../../Utils/modal.js";
import { ContatosViewModel } from "../contatos/ContatosViewModel.js";
import {
  aplicarFallbackImagensAvatar,
  calcularIdadeNoAno,
  criarAvatarElemento,
  ehAniversarioNoDia,
  escaparHTML,
  gerarAvatarHTML,
  obterNomeCompleto
} from "../contatos/contatosUI.js";


export class AgendaView {
  constructor(vm) {
    this.vm = vm;
    this.contatosVM = new ContatosViewModel("contatos");
    this.contatosSelecionadosIds = [];
    this.calendarioAtivo = null;
    this.registrarEventosTabela();
  }

  async registrarEventosTabela() {
    const tabela = document.getElementById("tabelaAgenda");
    if (!tabela) return;

    tabela.addEventListener("click", async (e) => {
      const btnEditar = e.target.closest(".btn-editar");
      const btnExcluir = e.target.closest(".btn-excluir");

      if (btnEditar) {
        await this.abrirModalEditarAgenda(btnEditar.dataset.id);
      }

      if (btnExcluir) {
        await this.abrirModalExcluirAgenda(btnExcluir.dataset.id);
      }
    });
  };

  async abrirModalExcluirAgenda(id) {
    abrirModalAcao({
      titulo: "Excluir agendamento",
      conteudoHTML: `<p>Deseja realmente excluir este agedamento?</p>`,
      textoConfirmar: "Excluir",
      classeBotao: "btn-danger",

      onConfirmar: async () => {
        await this.vm.excluirAgenda(id);
        await this.atualizarVisualizacoes();
      }
    });
  };

  async atualizarVisualizacoes() {
    if (document.getElementById("tabelaAgenda")) {
      await this.listarAgenda();
    }
    if (document.getElementById("proximos-compromissos")) {
      await this.renderProximosCompromissos("proximos-compromissos", 10);
    }
    if (document.getElementById("graficoCategoria")) {
      await this.renderGraficos();
    }
    if (this.calendarioAtivo) {
      const { mes, ano, elementoId } = this.calendarioAtivo;
      if (document.getElementById(elementoId)) {
        await this.preencherCalendario(mes, ano, elementoId);
      }
    }
  }

  async configurarSeletorContatos(idsIniciais = []) {
    const selecionadosEl = document.getElementById("agenda-contatos-selecionados");
    const buscaEl = document.getElementById("agenda-contatos-busca");
    const sugestoesEl = document.getElementById("agenda-contatos-sugestoes");
    if (!selecionadosEl || !buscaEl || !sugestoesEl) return;

    await this.contatosVM.obterContatos();
    const todos = this.contatosVM.contatos;

    this.contatosSelecionadosIds = [...new Set(
      (Array.isArray(idsIniciais) ? idsIniciais : [])
        .filter((id) => id !== null && id !== undefined && id !== "")
        .map((id) => (Number.isNaN(Number(id)) ? String(id) : Number(id)))
    )].filter((id) => todos.some((c) => String(c.id) === String(id)));

    const renderSelecionados = () => {
      if (this.contatosSelecionadosIds.length === 0) {
        selecionadosEl.innerHTML = `<span class="text-body-secondary small">Nenhum contato vinculado ainda.</span>`;
        return;
      }

      selecionadosEl.innerHTML = this.contatosSelecionadosIds
        .map((id) => {
          const contato = todos.find((c) => String(c.id) === String(id));
          if (!contato) return "";
          const nome = escaparHTML(obterNomeCompleto(contato));
          return `
            <span class="agenda-contato-chip" data-chip-id="${escaparHTML(contato.id)}">
              ${gerarAvatarHTML(contato, { tamanho: 22, classeExtra: "flex-shrink-0" })}
              <span class="text-truncate" style="max-width:160px;">${nome}</span>
              <button
                type="button"
                class="agenda-contato-chip-remover"
                data-remover-contato="${escaparHTML(contato.id)}"
                title="Remover ${nome}"
                aria-label="Remover ${nome}"
              >
                <i class="bi bi-x-lg"></i>
              </button>
            </span>
          `;
        })
        .join("");

      aplicarFallbackImagensAvatar(selecionadosEl);
    };

    const renderSugestoes = () => {
      if (todos.length === 0) {
        sugestoesEl.innerHTML = `
          <div class="p-2 text-body-secondary small text-center">
            Nenhum contato cadastrado ainda. Cadastre contatos no menu lateral.
          </div>
        `;
        return;
      }

      const termo = buscaEl.value.trim().toLowerCase();
      const disponiveis = todos.filter((contato) => {
        if (this.contatosSelecionadosIds.some((id) => String(id) === String(contato.id))) {
          return false;
        }
        if (!termo) return true;
        const texto = [contato.nome, contato.sobrenome, contato.apelido, contato.email, contato.telefone, contato.empresa]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return texto.includes(termo);
      });

      if (disponiveis.length === 0) {
        sugestoesEl.innerHTML = `
          <div class="p-2 text-body-secondary small text-center">
            ${termo ? "Nenhum contato disponível para essa busca." : "Todos os contatos cadastrados já foram vinculados."}
          </div>
        `;
        return;
      }

      sugestoesEl.innerHTML = disponiveis
        .slice(0, 12)
        .map((contato) => {
          const nome = escaparHTML(obterNomeCompleto(contato));
          const detalhe = escaparHTML(contato.telefone || contato.email || contato.grupo || "");
          return `
            <button type="button" class="agenda-contato-opcao" data-adicionar-contato="${escaparHTML(contato.id)}">
              <span class="d-flex align-items-center gap-2 min-w-0">
                ${gerarAvatarHTML(contato, { tamanho: 26, classeExtra: "flex-shrink-0" })}
                <span class="text-truncate">
                  <strong class="fw-medium">${nome}</strong>
                  ${detalhe ? `<span class="text-body-secondary ms-1 small">${detalhe}</span>` : ""}
                </span>
              </span>
              <span class="text-primary small text-nowrap"><i class="bi bi-plus-lg me-1"></i>Adicionar</span>
            </button>
          `;
        })
        .join("");

      aplicarFallbackImagensAvatar(sugestoesEl);
    };

    selecionadosEl.onclick = (e) => {
      const btn = e.target.closest("[data-remover-contato]");
      if (!btn) return;
      const idRemover = btn.dataset.removerContato;
      this.contatosSelecionadosIds = this.contatosSelecionadosIds.filter(
        (id) => String(id) !== String(idRemover)
      );
      renderSelecionados();
      renderSugestoes();
    };

    sugestoesEl.onclick = (e) => {
      const btn = e.target.closest("[data-adicionar-contato]");
      if (!btn) return;
      const idRaw = btn.dataset.adicionarContato;
      const idNovo = Number.isNaN(Number(idRaw)) ? String(idRaw) : Number(idRaw);
      if (!this.contatosSelecionadosIds.some((id) => String(id) === String(idNovo))) {
        this.contatosSelecionadosIds.push(idNovo);
      }
      renderSelecionados();
      renderSugestoes();
    };

    buscaEl.oninput = renderSugestoes;

    renderSelecionados();
    renderSugestoes();
  }

  async abrirModalCriarAgenda() {
    abrirModalAcao({
      titulo: "Adicionar agendamento",
      conteudoHTML: this.formHTML,
      textoConfirmar: "Salvar",

      onConfirmar: async () => {
        const form = document.getElementById("formAgenda");

        if (!form.checkValidity()) {
          form.reportValidity();
          return false;
        }

        await this.salvarFormularioAgenda(form);
        await this.atualizarVisualizacoes();
      }
    });

    //ativa recorrencia
    const checkboxRecorrente = document.getElementById('recorrente-adicionar');
    const divrecorrrencia = document.getElementById('periodicidade');

    if (checkboxRecorrente && divrecorrrencia) {
      checkboxRecorrente.addEventListener('change', () => {
        if (checkboxRecorrente.checked) {
          divrecorrrencia.classList.remove('d-none');
          divrecorrrencia.classList.add('d-block');
        } else {
          divrecorrrencia.classList.remove('d-block');
          divrecorrrencia.classList.add('d-none');
        }
      });
    }

    utils.limparFormulario();

    await this.listarTipos('tipo-adicionar');
    await this.listarCategoria('categoria-adicionar');
    await this.listarStatus('status-adicionar');
    await this.configurarSeletorContatos([]);

  };

  async abrirModalEditarAgenda(id) {
    const agenda = await this.vm.obterAgendaPorID(id);

    abrirModalAcao({
      titulo: "Editar agendamento",
      conteudoHTML: this.formHTML,
      textoConfirmar: "Salvar alterações",

      onConfirmar: async () => {
        const form = document.getElementById("formAgenda");

        if (!form.checkValidity()) {
          form.reportValidity();
          return false;
        }

        await this.salvarFormularioAgenda(form);
        await this.atualizarVisualizacoes();
      }
    });

    await this.listarTipos('tipo-adicionar');
    await this.listarCategoria('categoria-adicionar');
    await this.listarStatus('status-adicionar');

    document.getElementById('id-adicionar').value = agenda.id;
    document.getElementById('titulo-adicionar').value = agenda.Titulo;
    document.getElementById('data-adicionar').value = new Date(agenda.Data).toISOString().slice(0, 16);
    document.getElementById('categoria-adicionar').value = agenda.Categoria.id;
    document.getElementById('tipo-adicionar').value = agenda.Tipo.id;
    document.getElementById('status-adicionar').value = agenda.Status.id;
    document.getElementById('recorrente-adicionar').checked = agenda.Recorrente;
    document.getElementById('periodicidade-adicionar').value = agenda.Periodicidade;

    await this.configurarSeletorContatos(agenda.ContatosIds || []);
  };

  async salvarFormularioAgenda(form) {
    const idInput = form.querySelector('#id-adicionar')?.value || null;
    const titulo = form.querySelector('#titulo-adicionar').value;
    const data = form.querySelector('#data-adicionar').value;
    const categoriaId = form.querySelector('#categoria-adicionar').value;
    const tipoId = form.querySelector('#tipo-adicionar').value;
    const statusId = form.querySelector('#status-adicionar').value;
    const recorrente = form.querySelector('#recorrente-adicionar').checked;
    const periodicidade = form.querySelector('#periodicidade-adicionar').value;

    const payload = {
      titulo,
      data: utils.formatarParaISO(data),
      categoriaId,
      tipoId,
      statusId,
      recorrente,
      periodicidade,
      contatosIds: [...this.contatosSelecionadosIds],
    };

    if (idInput) {
      payload.id = parseInt(idInput);
    }

    await this.vm.salvarAgenda(payload);
  }

  async listarAgenda() {
    const dados = await this.vm.obterAgenda();
    const listaOrdenada = dados.sort(
      (a, b) => new Date(a.Data).getTime() - new Date(b.Data).getTime()
    );

    //await this.vm.gerarRecorrencias();

    criarDataTable({
      tabelaId: "tabelaAgenda",
      dados: listaOrdenada,
      colunas: [
        { title: "Título", data: "Titulo" },
        {
          title: "Categoria",
          data: "Categoria",
          render: (data) => data.descricao
        },
        {
          title: "Status",
          data: "Status",
          render: (data) => data.descricao
        },
        {
          title: "Tipo",
          data: "Tipo",
          render: (data) => data.descricao
        },
        {
          title: "Contatos",
          data: "Contatos",
          orderable: false,
          render: (contatos) => {
            if (!Array.isArray(contatos) || contatos.length === 0) {
              return `<span class="text-body-secondary small">—</span>`;
            }
            const visiveis = contatos.slice(0, 3);
            const restante = contatos.length - visiveis.length;
            const nomes = escaparHTML(contatos.map((c) => obterNomeCompleto(c)).join(", "));
            return `
              <div class="d-flex align-items-center gap-2" title="${nomes}">
                <span class="agenda-contatos-grupo">
                  ${visiveis.map((c) => gerarAvatarHTML(c, { tamanho: 26 })).join("")}
                </span>
                ${
                  contatos.length === 1
                    ? `<span class="small">${escaparHTML(obterNomeCompleto(contatos[0]))}</span>`
                    : restante > 0
                    ? `<span class="small text-body-secondary">+${restante}</span>`
                    : `<span class="small text-body-secondary">${contatos.length}</span>`
                }
              </div>
            `;
          }
        },
        {
          title: "Data",
          data: "Data",
          render: (Data) => utils.formatarDataBR(Data)
        },
        colunaAcoes({ campoId: "id" })

      ],
      opcoes: {
        drawCallback: () => {
          const tabela = document.getElementById("tabelaAgenda");
          if (tabela) aplicarFallbackImagensAvatar(tabela);
        }
      }
    });
  };

  async renderProximosCompromissos(elementoDestinoId, qtd) {
    const elementoDestino = document.getElementById(elementoDestinoId);
    const agendaFiltrada = this.vm.filtrarProximosCompromissos(qtd);

    if (elementoDestino) {
      elementoDestino.innerHTML = "";
      agendaFiltrada.forEach((compromisso) => {

        const dataUTC = new Date(compromisso.Data);
        const dataLocal = new Date(dataUTC.getTime() + dataUTC.getTimezoneOffset() * 60000);
        const contatos = Array.isArray(compromisso.Contatos) ? compromisso.Contatos : [];
        const contatosHTML = contatos.length > 0
          ? `<div class="d-flex align-items-center gap-2 mt-2">
               <span class="agenda-contatos-grupo">
                 ${contatos.slice(0, 3).map((c) => gerarAvatarHTML(c, { tamanho: 22 })).join("")}
               </span>
               <span class="small text-body-secondary text-truncate">
                 ${escaparHTML(contatos.map((c) => obterNomeCompleto(c)).join(", "))}
               </span>
             </div>`
          : "";

        elementoDestino.innerHTML += `            
                    <a href="#" class="list-group-item list-group-item-action" data-agenda-id="${escaparHTML(compromisso.id)}">
                        <div class="d-flex w-100 justify-content-between">
                        <h5 class="mb-1">${escaparHTML(compromisso.Titulo)}</h5>
                        <small>${utils.calculaTempoData(dataLocal)}</small>
                        </div>
                        <small class="badge text-bg-info">${escaparHTML(compromisso.Categoria.descricao)}</small>
                        ${contatosHTML}
                    </a>
                `;
      });

      aplicarFallbackImagensAvatar(elementoDestino);
      elementoDestino.onclick = async (e) => {
        const item = e.target.closest("[data-agenda-id]");
        if (!item) return;
        e.preventDefault();
        if (this.formHTML) {
          await this.abrirModalEditarAgenda(item.dataset.agendaId);
        }
      };
    }
  };

  async preencherCalendario(mes, ano, elementoId) {
    this.calendarioAtivo = { mes, ano, elementoId };
    const calendarioContainer = document.getElementById(elementoId);
    if (!calendarioContainer) return;

    const [agendaConvertida, contatosLista] = await Promise.all([
      this.vm.obterAgenda(),
      this.contatosVM.obterContatos()
    ]);

    const divAntigo = document.getElementById("calendario-dias");
    if (divAntigo) {
      divAntigo.remove();
    }
    // Cria os dias do mês
    const primeiroDia = new Date(ano, mes).getDay();
    const totalDias = new Date(ano, mes + 1, 0).getDate();

    const divDiasContainer = document.createElement("div");
    divDiasContainer.classList.add("calendario-dias");
    divDiasContainer.id = "calendario-dias";

    for (let i = 0; i < primeiroDia; i++) {
      const divHojeVazio = document.createElement("div");
      divHojeVazio.classList.add("calendario-hoje");
      divDiasContainer.appendChild(divHojeVazio);
    }

    // Preenche os dias do mês
    for (let i = 1; i <= totalDias; i++) {
      const agendaFiltrada = agendaConvertida.filter((compromisso) => {
        const dataUTC = new Date(compromisso.Data);
        // converte UTC para horário local
        const dataLocal = new Date(dataUTC.getTime() + dataUTC.getTimezoneOffset() * 60000);

        const diaComp = dataLocal.getDate();
        const mesComp = dataLocal.getMonth() + 1;
        const anoComp = dataLocal.getFullYear();

        return (
          diaComp === i &&
          mesComp === mes + 1 &&
          anoComp === ano
        );
      });

      const aniversariantes = contatosLista.filter((contato) =>
        ehAniversarioNoDia(contato.dataNascimento, i, mes, ano)
      );

      const divHojeContainer = document.createElement("div");
      divHojeContainer.classList.add("calendario-hoje");

      if (agendaFiltrada.length > 0 || aniversariantes.length > 0) {
        const divDataCompromisso = document.createElement("div");
        divDataCompromisso.classList.add("calendario-data-compromisso");
        divDataCompromisso.textContent = i;

        const divCompromisso = document.createElement("div");
        divCompromisso.classList.add("compromissos-dia");

        aniversariantes.forEach((contato) => {
          const idade = calcularIdadeNoAno(contato.dataNascimento, ano);
          const nomeCompleto = obterNomeCompleto(contato);

          const btnAniv = document.createElement("button");
          btnAniv.type = "button";
          btnAniv.className = "aniversario-dia-item";
          btnAniv.title = idade !== null
            ? `Aniversário de ${nomeCompleto} (${idade} ${idade === 1 ? "ano" : "anos"})`
            : `Aniversário de ${nomeCompleto}`;

          btnAniv.appendChild(criarAvatarElemento(contato, { tamanho: 22, classeExtra: "flex-shrink-0" }));

          const divTexto = document.createElement("span");
          divTexto.className = "aniversario-dia-texto";

          const spanNome = document.createElement("span");
          spanNome.className = "aniversario-dia-nome";
          spanNome.innerHTML = `<i class="bi bi-cake2-fill me-1"></i>${escaparHTML(nomeCompleto)}`;

          const spanSub = document.createElement("span");
          spanSub.className = "aniversario-dia-sub tabular-nums";
          spanSub.textContent = idade !== null
            ? `Aniversário · ${idade} ${idade === 1 ? "ano" : "anos"}`
            : "Aniversário";

          divTexto.appendChild(spanNome);
          divTexto.appendChild(spanSub);
          btnAniv.appendChild(divTexto);

          btnAniv.addEventListener("click", (e) => {
            e.stopPropagation();
            sessionStorage.setItem("contato_selecionado_id", String(contato.id));
            const linkContatos = document.querySelector('a[href="/pages/contatos.html"][data-link]');
            if (linkContatos) {
              linkContatos.click();
            } else {
              window.location.href = "/pages/contatos.html";
            }
          });

          divCompromisso.appendChild(btnAniv);
        });

        agendaFiltrada.forEach((compromisso) => {
          const blocoComp = document.createElement("div");
          blocoComp.className = "w-100 p-1 rounded";
          blocoComp.style.cursor = "pointer";

          const divTitulo = document.createElement("div");
          divTitulo.classList.add("titulo-compromisso");
          divTitulo.textContent = compromisso.Titulo;

          const spanMeta = document.createElement("div");
          spanMeta.className = "d-flex flex-wrap gap-1 mt-1";

          const spanCategoria = document.createElement("span");
          spanCategoria.classList.add("badge", "text-bg-info");
          spanCategoria.textContent = compromisso.Categoria.descricao;

          const spanStatus = document.createElement("span");
          spanStatus.classList.add("badge", "text-bg-success");
          spanStatus.textContent = compromisso.Status.descricao;

          spanMeta.appendChild(spanCategoria);
          spanMeta.appendChild(spanStatus);

          blocoComp.appendChild(divTitulo);
          blocoComp.appendChild(spanMeta);

          const contatos = Array.isArray(compromisso.Contatos) ? compromisso.Contatos : [];
          if (contatos.length > 0) {
            const divContatos = document.createElement("div");
            divContatos.className = "d-flex align-items-center gap-1 mt-1";
            const grupoAvatares = document.createElement("span");
            grupoAvatares.className = "agenda-contatos-grupo";
            contatos.slice(0, 3).forEach((c) => {
              grupoAvatares.appendChild(criarAvatarElemento(c, { tamanho: 18 }));
            });
            const spanNomes = document.createElement("span");
            spanNomes.className = "text-body-secondary text-truncate";
            spanNomes.textContent = contatos.length === 1
              ? obterNomeCompleto(contatos[0])
              : `${contatos.length} contatos`;
            divContatos.appendChild(grupoAvatares);
            divContatos.appendChild(spanNomes);
            blocoComp.appendChild(divContatos);
          }

          blocoComp.addEventListener("click", async (e) => {
            e.stopPropagation();
            if (this.formHTML) {
              await this.abrirModalEditarAgenda(compromisso.id);
            }
          });

          divCompromisso.appendChild(blocoComp);
        });

        divHojeContainer.appendChild(divDataCompromisso);
        divHojeContainer.appendChild(divCompromisso);
      } else {
        const divData = document.createElement("div");
        divData.classList.add("calendario-data");
        divData.textContent = i;
        divHojeContainer.appendChild(divData);
      }

      divDiasContainer.appendChild(divHojeContainer);
    }

    calendarioContainer.appendChild(divDiasContainer);
  }

  renderCalendario(elementoId) {
    const calendarioContainer = document.getElementById(elementoId);

    let dataAtual = new Date();
    let mes = dataAtual.getMonth();
    let ano = dataAtual.getFullYear();

    const divCabecalhoContainer = document.createElement("div");
    divCabecalhoContainer.classList.add(
      "cal-month",
      "d-flex",
      "justify-content-between"
    );

    const divCabecalho = document.createElement("div");
    divCabecalho.classList.add(
      "cal-month",
      "d-flex",
      "justify-content-evenly",
      "align-items-center"
    );
    divCabecalho.id = "calendario-cabecalho";

    const btnAnterior = document.createElement("button");
    btnAnterior.classList.add("btn");
    btnAnterior.title = "Anterior";
    btnAnterior.id = "botao-anterior";
    btnAnterior.onclick = () => {
      mes--;
      if (mes < 0) {
        mes = 11;
        ano--;
      }
      dataAtual = new Date(ano, mes);
      h4MesAno.textContent = `${dataAtual.toLocaleString("pt-BR", {
        month: "long",
      })} ${ano}`;
      this.preencherCalendario(mes, ano, elementoId);
    };

    const iconAnterior = document.createElement("i");
    iconAnterior.classList.add("bi", "bi-caret-left");

    const h4MesAno = document.createElement("h4");
    h4MesAno.classList.add("cal-month-name", "text-center", "text-uppercase");
    h4MesAno.id = "mes-ano";
    h4MesAno.textContent = `${dataAtual.toLocaleString("pt-BR", {
      month: "long",
    })} ${ano}`;

    const btnProximo = document.createElement("button");
    btnProximo.classList.add("btn");
    btnProximo.title = "Posterior";
    btnProximo.id = "botao-proximo";
    btnProximo.onclick = () => {
      mes++;
      if (mes > 11) {
        mes = 0;
        ano++;
      }
      dataAtual = new Date(ano, mes);
      h4MesAno.textContent = `${dataAtual.toLocaleString("pt-BR", {
        month: "long",
      })} ${ano}`;
      this.preencherCalendario(mes, ano, elementoId);
    };

    const iconProximo = document.createElement("i");
    iconProximo.classList.add("bi", "bi-caret-right");

    const divAcoes = document.createElement("div");
    divAcoes.classList.add("d-flex", "justify-content-between");

    const btnPesquisar = document.createElement("button");
    btnPesquisar.classList.add("btn");
    btnPesquisar.title = "Pesquisar";
    btnPesquisar.id = "pesquisar-evento";

    const iconPesquisar = document.createElement("i");
    iconPesquisar.classList.add("bi", "bi-search");

    const btnAdicionar = document.createElement("button");
    btnAdicionar.classList.add("btn");
    btnAdicionar.title = "Adicionar Evento";
    btnAdicionar.id = "adicionar-evento";
    btnAdicionar.onclick = async () => {
      await this.abrirModalCriarAgenda();
    };

    const iconAdicionar = document.createElement("i");
    iconAdicionar.classList.add("bi", "bi-plus-square");

    const btnConfiguracoes = document.createElement("button");
    btnConfiguracoes.classList.add("btn");
    btnConfiguracoes.title = "Configurações";
    btnConfiguracoes.id = "configuracao-calendario";

    const iconConfiguracoes = document.createElement("i");
    iconConfiguracoes.classList.add("bi", "bi-three-dots");

    // Montando a estrutura do cabeçalho
    btnAnterior.appendChild(iconAnterior);
    btnProximo.appendChild(iconProximo);
    btnPesquisar.appendChild(iconPesquisar);
    btnAdicionar.appendChild(iconAdicionar);
    btnConfiguracoes.appendChild(iconConfiguracoes);
    divCabecalho.appendChild(btnAnterior);
    divCabecalho.appendChild(h4MesAno);
    divCabecalho.appendChild(btnProximo);
    divAcoes.appendChild(btnPesquisar);
    divAcoes.appendChild(btnAdicionar);
    divAcoes.appendChild(btnConfiguracoes);
    divCabecalhoContainer.appendChild(divCabecalho);
    divCabecalhoContainer.appendChild(divAcoes);
    calendarioContainer.appendChild(divCabecalhoContainer);

    //Cria semanas do calendário
    const divSemanaContainer = document.createElement("div");
    divSemanaContainer.classList.add("calendario-semana");
    const diasDaSemana = [
      "Domingo",
      "Segunda",
      "Terça",
      "Quarta",
      "Quinta",
      "Sexta",
      "Sábado",
    ];
    diasDaSemana.forEach((dia) => {
      const divDia = document.createElement("div");
      divDia.classList.add("col");
      divDia.textContent = dia;
      divSemanaContainer.appendChild(divDia);
    });
    calendarioContainer.appendChild(divSemanaContainer);

    this.preencherCalendario(mes, ano, elementoId);
  }

  async listarTipos(elementoId) {
    const tipoVM = new TipoViewModel();
    const tipos = await tipoVM.obterTipos('Agenda');

    utils.popularSelect(tipos, elementoId)
  };

  async listarStatus(elementoId) {
    const statusVM = new StatusViewModel();
    const status = await statusVM.obterStatus('Geral');

    utils.popularSelect(status, elementoId)
  };

  async listarCategoria(elementoId) {
    const categoriaVM = new CategoriaViewModel();
    const categorias = await categoriaVM.obterCategoria('Agenda');

    utils.popularSelect(categorias, elementoId);
  };

  async renderGraficos() {
    const dados = await this.vm.compromissosporCategoria();

    graficoPizza(
      "graficoCategoria",
      dados,
      "Compromissos por Categoria"
    );
  };

}
