import "./Utils/bootstrap.js";
import authService, {
  avaliarForcaSenha,
  gerarIniciais,
  prepararImagemAvatar
} from "./servicos/authService.js";

function mostrarFeedback(mensagem, tipo = "danger") {
  const box = document.getElementById("auth-feedback");
  if (!box) return;
  if (!mensagem) {
    box.className = "alert d-none mt-3 mb-0";
    box.textContent = "";
    return;
  }
  box.className = `alert alert-${tipo} mt-3 mb-0`;
  box.textContent = mensagem;
}

function alternarAba(aba) {
  const abas = ["login", "register", "recover"];
  abas.forEach((nome) => {
    const btn = document.getElementById(`tab-auth-${nome}`);
    const painel = document.getElementById(`painel-auth-${nome}`);
    const ativo = nome === aba;
    if (btn) {
      btn.classList.toggle("ativo", ativo);
      btn.setAttribute("aria-selected", String(ativo));
    }
    if (painel) {
      painel.classList.toggle("d-none", !ativo);
    }
  });
  mostrarFeedback("");
}

function atualizarIndicadorForca(senha, labelId, barraId, reqsId = null) {
  const analise = avaliarForcaSenha(senha);
  const label = document.getElementById(labelId);
  const barra = document.getElementById(barraId);
  if (label) label.textContent = analise.label;
  if (barra) {
    barra.style.width = `${analise.percentual}%`;
    barra.className = `progress-bar ${analise.classeBarra}`;
  }
  if (reqsId) {
    const reqContainer = document.getElementById(reqsId);
    if (reqContainer) {
      Object.entries(analise.requisitos).forEach(([chave, atendido]) => {
        const el = reqContainer.querySelector(`[data-req="${chave}"]`);
        if (el) el.classList.toggle("atendido", atendido);
      });
    }
  }
  return analise;
}

function definirBotaoCarregando(btn, carregando, textoPadrao, textoCarregando) {
  if (!btn) return;
  btn.disabled = carregando;
  btn.textContent = carregando ? textoCarregando : textoPadrao;
}

export async function inicializarLogin() {
  let fotoCadastroBase64 = "";
  let codigoPreviewAtual = "";
  let emailRecuperacaoAtual = "";

  // Toggle de visibilidade de senha
  document.querySelectorAll("[data-toggle-senha]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-toggle-senha");
      const input = document.getElementById(targetId);
      if (!input) return;
      const mostrar = input.type === "password";
      input.type = mostrar ? "text" : "password";
      const icon = btn.querySelector("i");
      if (icon) {
        icon.className = mostrar ? "bi bi-eye-slash" : "bi bi-eye";
      }
    });
  });

  // Navegação entre abas
  document.getElementById("tab-auth-login")?.addEventListener("click", () => alternarAba("login"));
  document.getElementById("tab-auth-register")?.addEventListener("click", () => alternarAba("register"));
  document.getElementById("tab-auth-recover")?.addEventListener("click", () => alternarAba("recover"));
  document.getElementById("btn-ir-cadastro")?.addEventListener("click", () => alternarAba("register"));
  document.getElementById("btn-ir-recuperar")?.addEventListener("click", () => alternarAba("recover"));
  document.getElementById("btn-voltar-login")?.addEventListener("click", () => alternarAba("login"));

  // Atualiza iniciais na prévia do avatar conforme usuário digita o nome
  const inputNomeReg = document.getElementById("register-nome");
  const inputUserReg = document.getElementById("register-username");
  const iniciaisEl = document.getElementById("register-avatar-iniciais");
  const imgPreviewEl = document.getElementById("register-avatar-img");
  const btnRemoverFoto = document.getElementById("btn-remover-foto-register");

  const atualizarPreviewAvatar = () => {
    if (fotoCadastroBase64) {
      if (imgPreviewEl) {
        imgPreviewEl.src = fotoCadastroBase64;
        imgPreviewEl.classList.remove("d-none");
      }
      iniciaisEl?.classList.add("d-none");
      btnRemoverFoto?.classList.remove("d-none");
    } else {
      if (imgPreviewEl) {
        imgPreviewEl.src = "";
        imgPreviewEl.classList.add("d-none");
      }
      if (iniciaisEl) {
        iniciaisEl.textContent = inputNomeReg?.value.trim()
          ? gerarIniciais(inputNomeReg.value)
          : "?";
        iniciaisEl.classList.remove("d-none");
      }
      btnRemoverFoto?.classList.add("d-none");
    }
  };

  inputNomeReg?.addEventListener("input", () => {
    atualizarPreviewAvatar();
    // Sugere @username apenas se o campo ainda estiver vazio
    if (inputUserReg && !inputUserReg.dataset.editadoManualmente) {
      const sugerido = inputNomeReg.value
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, ".")
        .replace(/^\.+|\.+$/g, "")
        .slice(0, 32);
      inputUserReg.value = sugerido;
    }
  });

  inputUserReg?.addEventListener("input", () => {
    inputUserReg.dataset.editadoManualmente = "true";
  });

  const processarArquivoAvatar = async (file) => {
    try {
      mostrarFeedback("");
      fotoCadastroBase64 = await prepararImagemAvatar(file);
      atualizarPreviewAvatar();
    } catch (erro) {
      mostrarFeedback(erro?.message || "Não foi possível carregar a imagem.", "danger");
    }
  };

  document.getElementById("register-foto-input")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (file) await processarArquivoAvatar(file);
    e.target.value = "";
  });

  btnRemoverFoto?.addEventListener("click", () => {
    fotoCadastroBase64 = "";
    atualizarPreviewAvatar();
  });

  // Drag & drop na área da foto
  const dropzone = document.getElementById("register-avatar-dropzone");
  if (dropzone) {
    ["dragenter", "dragover"].forEach((ev) => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropzone.classList.add("arrastando");
      });
    });
    ["dragleave", "drop"].forEach((ev) => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropzone.classList.remove("arrastando");
      });
    });
    dropzone.addEventListener("drop", async (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) await processarArquivoAvatar(file);
    });
  }

  // Força da senha no cadastro e recuperação
  document.getElementById("register-senha")?.addEventListener("input", (e) => {
    atualizarIndicadorForca(e.target.value, "register-forca-label", "register-forca-barra", "register-reqs");
  });
  document.getElementById("recover-nova-senha")?.addEventListener("input", (e) => {
    atualizarIndicadorForca(e.target.value, "recover-forca-label", "recover-forca-barra");
  });

  // Submissão: LOGIN POR E-MAIL
  document.getElementById("form-login")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    mostrarFeedback("");
    const email = document.getElementById("login-email")?.value.trim() || "";
    const senha = document.getElementById("login-senha")?.value || "";
    const lembrarMe = Boolean(document.getElementById("login-lembrar")?.checked);
    const btn = document.getElementById("btn-submit-login");

    if (!email || !senha) {
      mostrarFeedback("Informe seu e-mail e senha para entrar.", "warning");
      return;
    }

    definirBotaoCarregando(btn, true, "Entrar", "Entrando...");
    try {
      await authService.login({ email, senha, lembrarMe });
      window.dispatchEvent(new CustomEvent("ld:auth-success"));
    } catch (erro) {
      mostrarFeedback(erro?.message || "Não foi possível entrar. Verifique seus dados.", "danger");
    } finally {
      definirBotaoCarregando(btn, false, "Entrar", "Entrando...");
    }
  });

  // Submissão: CRIAR CONTA COM FOTO
  document.getElementById("form-register")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    mostrarFeedback("");

    const nome = document.getElementById("register-nome")?.value.trim() || "";
    const username = document.getElementById("register-username")?.value.trim() || "";
    const email = document.getElementById("register-email")?.value.trim() || "";
    const senha = document.getElementById("register-senha")?.value || "";
    const confirmarSenha = document.getElementById("register-confirmar")?.value || "";
    const bio = document.getElementById("register-bio")?.value.trim() || "";
    const btn = document.getElementById("btn-submit-register");

    if (nome.length < 2) {
      mostrarFeedback("Informe seu nome completo (mínimo 2 caracteres).", "warning");
      return;
    }
    if (!username) {
      mostrarFeedback("Defina um nome de usuário (@).", "warning");
      return;
    }
    if (!email) {
      mostrarFeedback("Informe um endereço de e-mail válido.", "warning");
      return;
    }
    if (!avaliarForcaSenha(senha).valida) {
      mostrarFeedback(
        "A senha deve ter no mínimo 8 caracteres, letra maiúscula, minúscula e número.",
        "warning"
      );
      return;
    }
    if (senha !== confirmarSenha) {
      mostrarFeedback("A confirmação de senha não confere.", "warning");
      return;
    }

    definirBotaoCarregando(btn, true, "Criar conta e entrar", "Criando conta...");
    try {
      await authService.cadastrar({
        nome,
        username,
        email,
        senha,
        confirmarSenha,
        bio,
        fotoPerfil: fotoCadastroBase64
      });
      window.dispatchEvent(new CustomEvent("ld:auth-success"));
    } catch (erro) {
      mostrarFeedback(erro?.message || "Não foi possível criar a conta.", "danger");
    } finally {
      definirBotaoCarregando(btn, false, "Criar conta e entrar", "Criando conta...");
    }
  });

  // Recuperação — Etapa 1: Solicitar código
  const formRecoverReq = document.getElementById("form-recover-request");
  const formRecoverReset = document.getElementById("form-recover-reset");
  const previewBox = document.getElementById("recover-preview-box");
  const previewAviso = document.getElementById("recover-preview-aviso");
  const previewCodigo = document.getElementById("recover-preview-codigo");

  formRecoverReq?.addEventListener("submit", async (e) => {
    e.preventDefault();
    mostrarFeedback("");
    const email = document.getElementById("recover-email")?.value.trim() || "";
    const btn = document.getElementById("btn-submit-recover-request");

    if (!email) {
      mostrarFeedback("Informe o e-mail cadastrado na conta.", "warning");
      return;
    }

    definirBotaoCarregando(btn, true, "Enviar código de recuperação", "Enviando...");
    try {
      const res = await authService.solicitarRecuperacao(email);
      emailRecuperacaoAtual = email;
      mostrarFeedback(res?.message || "Solicitação enviada com sucesso.", "success");
      formRecoverReset?.classList.remove("d-none");

      if (res?.previewEntrega?.codigo) {
        codigoPreviewAtual = res.previewEntrega.codigo;
        if (previewAviso) previewAviso.textContent = res.previewEntrega.aviso || "";
        if (previewCodigo) previewCodigo.textContent = res.previewEntrega.codigo;
        previewBox?.classList.remove("d-none");
      } else {
        codigoPreviewAtual = "";
        previewBox?.classList.add("d-none");
      }
    } catch (erro) {
      mostrarFeedback(erro?.message || "Não foi possível solicitar a recuperação.", "danger");
    } finally {
      definirBotaoCarregando(btn, false, "Enviar código de recuperação", "Enviando...");
    }
  });

  document.getElementById("btn-usar-codigo-preview")?.addEventListener("click", () => {
    const inputCodigo = document.getElementById("recover-codigo");
    if (inputCodigo && codigoPreviewAtual) {
      inputCodigo.value = codigoPreviewAtual;
      document.getElementById("recover-nova-senha")?.focus();
    }
  });

  document.getElementById("btn-recover-voltar")?.addEventListener("click", () => {
    formRecoverReset?.classList.add("d-none");
    previewBox?.classList.add("d-none");
    mostrarFeedback("");
    document.getElementById("recover-email")?.focus();
  });

  // Recuperação — Etapa 2: Confirmar código e redefinir senha
  formRecoverReset?.addEventListener("submit", async (e) => {
    e.preventDefault();
    mostrarFeedback("");
    const email = emailRecuperacaoAtual || document.getElementById("recover-email")?.value.trim() || "";
    const codigo = document.getElementById("recover-codigo")?.value.replace(/\D/g, "") || "";
    const novaSenha = document.getElementById("recover-nova-senha")?.value || "";
    const confirmarSenha = document.getElementById("recover-confirmar-senha")?.value || "";
    const btn = document.getElementById("btn-submit-recover-reset");

    if (codigo.length !== 6) {
      mostrarFeedback("Digite o código numérico de 6 dígitos.", "warning");
      return;
    }
    if (!avaliarForcaSenha(novaSenha).valida) {
      mostrarFeedback(
        "A nova senha deve ter no mínimo 8 caracteres, maiúscula, minúscula e número.",
        "warning"
      );
      return;
    }
    if (novaSenha !== confirmarSenha) {
      mostrarFeedback("A confirmação da nova senha não confere.", "warning");
      return;
    }

    definirBotaoCarregando(btn, true, "Redefinir senha", "Redefinindo...");
    try {
      const res = await authService.redefinirSenha({ email, codigo, novaSenha, confirmarSenha });
      alternarAba("login");
      const loginEmail = document.getElementById("login-email");
      if (loginEmail) loginEmail.value = email;
      formRecoverReset.reset();
      formRecoverReset.classList.add("d-none");
      previewBox?.classList.add("d-none");
      mostrarFeedback(res?.message || "Senha redefinida com sucesso!", "success");
    } catch (erro) {
      mostrarFeedback(erro?.message || "Não foi possível redefinir a senha.", "danger");
    } finally {
      definirBotaoCarregando(btn, false, "Redefinir senha", "Redefinindo...");
    }
  });
}