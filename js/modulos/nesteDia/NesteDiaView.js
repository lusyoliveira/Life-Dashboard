export class NesteDiaView {
  constructor(vm) {
    this.vm = vm;
  }

  criarItemMeta(iconeClasse, texto) {
    const li = document.createElement("li");
    li.classList.add("d-flex", "align-items-center", "me-3");

    const icone = document.createElement("i");
    icone.classList.add("bi", iconeClasse, "me-2");

    const small = document.createElement("small");
    small.textContent = texto;

    li.appendChild(icone);
    li.appendChild(small);
    return li;
  }

  criarCard(item) {
    const col = document.createElement("div");
    col.classList.add("col");

    const card = document.createElement("div");
    card.classList.add(
      "card",
      "card-cover",
      "h-100",
      "overflow-hidden",
      "text-bg-dark",
      "rounded-4",
      "shadow-lg"
    );

    if (item.imagem) {
      card.style.backgroundImage = `linear-gradient(rgba(0, 0, 0, 0.55), rgba(0, 0, 0, 0.8)), url("${item.imagem.replace(/"/g, '\\"')}")`;
      card.style.backgroundSize = "cover";
      card.style.backgroundPosition = "center";
    } else {
      card.classList.add("bg-body-tertiary");
    }

    const corpo = document.createElement("div");
    corpo.classList.add("d-flex", "flex-column", "h-100", "p-5", "pb-3", "text-white", "text-shadow-1");

    const badgeModulo = document.createElement("div");
    badgeModulo.classList.add("mb-auto");
    const spanModulo = document.createElement("span");
    spanModulo.classList.add("badge", "text-bg-secondary");
    const iconeModulo = document.createElement("i");
    iconeModulo.classList.add("bi", item.icone, "me-1");
    spanModulo.appendChild(iconeModulo);
    spanModulo.appendChild(document.createTextNode(item.modulo));
    badgeModulo.appendChild(spanModulo);

    const titulo = document.createElement("h3");
    titulo.classList.add("pt-4", "mt-4", "mb-4", "fs-2", "lh-1", "fw-bold");
    titulo.textContent = item.titulo;

    const listaMeta = document.createElement("ul");
    listaMeta.classList.add("d-flex", "flex-wrap", "list-unstyled", "mt-auto", "gap-2", "mb-0");

    // const liIcone = document.createElement("li");
    // liIcone.classList.add("me-auto", "d-flex", "align-items-center");
    // if (item.imagem) {
    //   const imgMini = document.createElement("img");
    //   imgMini.src = item.imagem;
    //   imgMini.alt = item.titulo;
    //   imgMini.width = 32;
    //   imgMini.height = 32;
    //   imgMini.classList.add("rounded-circle", "border", "border-white", "object-fit-cover");
    //   liIcone.appendChild(imgMini);
    // } else {
    //   const iconePlaceholder = document.createElement("span");
    //   iconePlaceholder.classList.add(
    //     "d-inline-flex",
    //     "align-items-center",
    //     "justify-content-center",
    //     "rounded-circle",
    //     "border",
    //     "border-white"
    //   );
    //   iconePlaceholder.style.width = "32px";
    //   iconePlaceholder.style.height = "32px";
    //   const bi = document.createElement("i");
    //   bi.classList.add("bi", item.icone);
    //   iconePlaceholder.appendChild(bi);
    //   liIcone.appendChild(iconePlaceholder);
    // }
    // listaMeta.appendChild(liIcone);

    if (item.status) {
      listaMeta.appendChild(this.criarItemMeta("bi-flag", item.status));
    }

    if (item.plataforma) {
      listaMeta.appendChild(this.criarItemMeta("bi-collection-play", item.plataforma));
    }

    const liTempo = this.criarItemMeta("bi-calendar3", item.tempoDecorrido);
    liTempo.classList.remove("me-3");
    listaMeta.appendChild(liTempo);

    corpo.appendChild(badgeModulo);
    corpo.appendChild(titulo);
    corpo.appendChild(listaMeta);
    card.appendChild(corpo);
    col.appendChild(card);

    return col;
  }

  renderNesteDia(elementoId, dataReferencia = new Date()) {
    const container = document.getElementById(elementoId);
    if (!container) return;

    container.innerHTML = "";
    const lembrancas = this.vm.obterLembrancas(dataReferencia);

    if (lembrancas.length === 0) {
      const colVazio = document.createElement("div");
      colVazio.classList.add("col-12");

      const alerta = document.createElement("div");
      alerta.classList.add("card", "bg-body-tertiary", "rounded-4", "border-0", "p-4", "text-center", "text-body-secondary");
      alerta.textContent = "Nenhuma lembrança encontrada para este dia.";

      colVazio.appendChild(alerta);
      container.appendChild(colVazio);
      return;
    }

    lembrancas.forEach((item) => {
      container.appendChild(this.criarCard(item));
    });
  }
}