import authService, {
  avaliarForcaSenha,
  escaparHtml,
  formatarDataHora,
  formatarTempoRelativo,
  gerarIniciais,
  prepararImagemAvatar,
  rotuloStatusOnline
} from "../../servicos/authService.js";

const ROTULOS_EVENTO = {
  cadastro: "Conta criada",
  login_sucesso: "Login realizado",
  login_falha: "Tentativa de login falhou",
  login_bloqueado: "Tentativa durante bloqueio",
  conta_bloqueada: "Conta bloqueada temporariamente",
  logout: "Sessão encerrada",
  recuperacao_solicitada: "Recuperação de senha solicitada",
  senha_redefinida: "Senha redefinida por código",
  senha_alterada: "Senha alterada",
  senha_alteracao_falha: "Tentativa de alterar senha falhou",
  perfil_atualizado: "Dados do perfil atualizados",
  foto_atualizada: "Foto de perfil atualizada",
  sessao_revogada: "Sessão encerrada remotamente",
  sessoes_revogadas: "Outras sessões encerradas"
};

let presencaTimer = null;

function mostrarAlerta(id, mensagem, tipo = "success") {
  const el = document.getElementById(id);
  if (!el) return;
  if (!mensagem) {
    el.className = "alert d-none py-2 px-3 small mb-3";
    el.textContent = "";
    return;
  }
  el.className = `alert alert-${tipo} py-2 px-3 small mb-3`;
  el.textContent = mensagem;
}

function renderizarAvatarHtml(usuario, tamanho = 40) {
  const iniciais = escaparHtml(gerarIniciais(usuario?.nome));
  const status = usuario?.statusOnline || "offline";
  const classeDot =
    status === "online"
      ? "ld-dot-online"
      : status === "ausente"
      ? "ld-dot-ausente"
      : "ld-dot-offline";
  const foto = usuario?.fotoPerfil || "";
  const conteudo = foto
    ? `<img src="${escaparHtml(foto)}" alt="${escaparHtml(usuario?.nome || "Usuário")}" class="ld-avatar-img" referrerpolicy="no-referrer">`
    : `<span>${iniciais}</span>`;

  return `
    <span class="ld-avatar-wrap" style="width:${tamanho}px;height:${tamanho}px;">
      <span class="ld-avatar-circle" style="font-size:${Math.round(tamanho * 0.36)}px;">${conteudo}</span>
      <span class="ld-presence-dot ${classeDot}" aria-label="${rotuloStatusOnline(status)}"></span>
    </span>
  `;
}

function preencherFormularioPerfil(usuario) {
  if (!usuario) return;
  const img = document.getElementById("perfil-avatar-img");
  const iniciais = document.getElementById("perfil-avatar-iniciais");
  const btnRemover = document.getElementById("btn-remover-foto-perfil");
  const statusEl = document.getElementById("perfil-status-online-texto");
  const dotEl = document.getElementById("perfil-status-online-dot");

  if (usuario.fotoPerfil) {
    if (img) {
      img.src = usuario.fotoPerfil;
      img.classList.remove("d-none");
    }
    iniciais?.classList.add("d-none");
    btnRemover?.classList.remove("d-none");
  } else {
    if (img) {
      img.src = "";
      img.classList.add("d-none");
    }
    if (iniciais) {
      iniciais.textContent = gerarIniciais(usuario.nome);
      iniciais.classList.remove("d-none");
    }
    btnRemover?.classList.add("d-none");
  }

  const status = usuario.statusOnline || "offline";
  if (statusEl) {
    statusEl.textContent = `${rotuloStatusOnline(status)} · Última atividade: ${formatarTempoRelativo(usuario.ultimoAcesso)}`;
  }
  if (dotEl) {
    dotEl.className = `ld-presence-dot ${
      status === "online" ? "ld-dot-online" : status === "ausente" ? "ld-dot-ausente" : "ld-dot-offline"
    }`;
  }

  const campoNome = document.getElementById("perfil-nome");
  const campoUsername = document.getElementById("perfil-username");
  const campoEmail = document.getElementById("perfil-email");
  const campoBio = document.getElementById("perfil-bio");
  const senhaInfo = document.getElementById("perfil-senha-alterada-em");

  if (campoNome) campoNome.value = usuario.nome || "";
  if (campoUsername) campoUsername.value = usuario.username || "";
  if (campoEmail) campoEmail.value = usuario.email || "";
  if (campoBio) campoBio.value = usuario.bio || "";
  if (senhaInfo) {
    senhaInfo.textContent = usuario.senhaAlteradaEm
      ? `Última alteração de senha: ${formatarDataHora(usuario.senhaAlteradaEm)}`
      : "";
  }
}

async function carregarSessoes() {
  const container = document.getElementById("lista-sessoes-ativas");
  const btnOutras = document.getElementById("btn-revogar-outras-sessoes");
  if (!container) return;

  try {
    const sessoes = await authService.listarSessoes();
    const temOutras = sessoes.some((s) => !s.atual);
    btnOutras?.classList.toggle("d-none", !temOutras);

    if (!sessoes.length) {
      container.innerHTML = `<div class="text-body-secondary small py-2">Nenhuma sessão ativa encontrada.</div>`;
      return;
    }

    container.innerHTML = sessoes
      .map(
        (s) => `
        <div class="perfil-session-row">
          <div class="min-width-0 flex-grow-1">
            <div class="fw-semibold small text-truncate">
              ${escaparHtml(s.dispositivo || "Navegador")}
              ${s.atual ? '<span class="text-success fw-normal"> · Sessão atual</span>' : ""}
            </div>
            <div class="text-body-secondary small tabular-nums">
              IP ${escaparHtml(s.ip || "—")} · Ativa ${escaparHtml(formatarTempoRelativo(s.ultimoUso))} · Expira em ${escaparHtml(formatarDataHora(s.expiraEm))}
            </div>
          </div>
          ${
            s.atual
              ? ""
              : `<button type="button" class="btn btn-outline-danger btn-sm flex-shrink-0" data-revogar-sessao="${escaparHtml(s.id)}">Encerrar</button>`
          }
        </div>
      `
      )
      .join("");

    container.querySelectorAll("[data-revogar-sessao]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const sid = btn.getAttribute("data-revogar-sessao");
        btn.disabled = true;
        try {
          await authService.revogarSessao(sid);
          mostrarAlerta("seguranca-feedback", "Sessão encerrada com sucesso.", "success");
          await carregarSessoes();
          await carregarLogsSeguranca();
        } catch (erro) {
          mostrarAlerta("seguranca-feedback", erro?.message || "Erro ao encerrar sessão.", "danger");
          btn.disabled = false;
        }
      });
    });
  } catch (erro) {
    container.innerHTML = `<div class="text-danger small py-2">${escaparHtml(erro?.message || "Erro ao carregar sessões.")}</div>`;
  }
}

async function carregarLogsSeguranca() {
  const tbody = document.getElementById("tbody-logs-seguranca");
  if (!tbody) return;

  try {
    const logs = await authService.listarLogsSeguranca();
    if (!logs.length) {
      tbody.innerHTML = `<tr><td colspan="4" class="text-body-secondary small py-3">Nenhuma atividade registrada ainda.</td></tr>`;
      return;
    }

    tbody.innerHTML = logs
      .slice(0, 12)
      .map((l) => {
        const titulo = ROTULOS_EVENTO[l.evento] || l.evento;
        return `
          <tr>
            <td class="small fw-medium">${escaparHtml(titulo)}</td>
            <td class="small text-body-secondary">${escaparHtml(l.detalhes || "—")}</td>
            <td class="small text-body-secondary">${escaparHtml(l.dispositivo || "—")}</td>
            <td class="small text-body-secondary text-end tabular-nums text-nowrap">${escaparHtml(formatarDataHora(l.criadoEm))}</td>
          </tr>
        `;
      })
      .join("");
  } catch {
    tbody.innerHTML = `<tr><td colspan="4" class="text-danger small py-3">Não foi possível carregar o histórico de segurança.</td></tr>`;
  }
}

async function carregarUsuariosOnline() {
  const container = document.getElementById("lista-usuarios-online");
  const resumoEl = document.getElementById("usuarios-online-resumo");
  if (!container) return;

  try {
    const { usuarios = [], resumo = {} } = await authService.listarUsuariosOnline();
    if (resumoEl) {
      resumoEl.textContent = `${resumo.online ?? 0} online · ${resumo.ausente ?? 0} ausente · ${resumo.total ?? 0} cadastrado(s)`;
    }

    if (!usuarios.length) {
      container.innerHTML = `<div class="text-body-secondary small py-2">Nenhum usuário cadastrado.</div>`;
      return;
    }

    container.innerHTML = usuarios
      .map((u) => {
        const statusLabel = rotuloStatusOnline(u.statusOnline);
        return `
          <div class="perfil-presence-row">
            ${renderizarAvatarHtml(u, 40)}
            <div class="min-width-0 flex-grow-1">
              <div class="fw-semibold small text-truncate">
                ${escaparHtml(u.nome)}${u.voce ? ' <span class="text-body-secondary fw-normal">(você)</span>' : ""}
              </div>
              <div class="text-body-secondary small text-truncate">
                @${escaparHtml(u.username)} · ${escaparHtml(statusLabel)} · ${escaparHtml(formatarTempoRelativo(u.ultimoAcesso))}
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  } catch (erro) {
    container.innerHTML = `<div class="text-danger small py-2">${escaparHtml(erro?.message || "Erro ao carregar usuários.")}</div>`;
  }
}

export async function inicializarPerfilSeguranca() {
  if (presencaTimer) {
    clearInterval(presencaTimer);
    presencaTimer = null;
  }

  let usuario = authService.obterUsuarioAtual();
  if (!usuario) {
    usuario = await authService.verificarSessao();
  }
  preencherFormularioPerfil(usuario);

  // Listeners de upload / remoção de foto
  document.getElementById("perfil-foto-input")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    mostrarAlerta("perfil-feedback", "");
    try {
      const dataUrl = await prepararImagemAvatar(file);
      const res = await authService.atualizarFoto(dataUrl);
      preencherFormularioPerfil(res.usuario);
      mostrarAlerta("perfil-feedback", res.message || "Foto de perfil atualizada!", "success");
      await carregarUsuariosOnline();
      await carregarLogsSeguranca();
    } catch (erro) {
      mostrarAlerta("perfil-feedback", erro?.message || "Erro ao atualizar foto.", "danger");
    }
  });

  document.getElementById("btn-remover-foto-perfil")?.addEventListener("click", async () => {
    mostrarAlerta("perfil-feedback", "");
    try {
      const res = await authService.removerFoto();
      preencherFormularioPerfil(res.usuario);
      mostrarAlerta("perfil-feedback", res.message || "Foto de perfil removida.", "secondary");
      await carregarUsuariosOnline();
      await carregarLogsSeguranca();
    } catch (erro) {
      mostrarAlerta("perfil-feedback", erro?.message || "Erro ao remover foto.", "danger");
    }
  });

  // Salvar dados do perfil
  document.getElementById("form-perfil-usuario")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    mostrarAlerta("perfil-feedback", "");
    const btn = document.getElementById("btn-salvar-perfil");
    const nome = document.getElementById("perfil-nome")?.value.trim() || "";
    const username = document.getElementById("perfil-username")?.value.trim() || "";
    const email = document.getElementById("perfil-email")?.value.trim() || "";
    const bio = document.getElementById("perfil-bio")?.value.trim() || "";

    if (btn) btn.disabled = true;
    try {
      const res = await authService.atualizarPerfil({ nome, username, email, bio });
      preencherFormularioPerfil(res.usuario);
      mostrarAlerta("perfil-feedback", res.message || "Dados atualizados com sucesso!", "success");
      await carregarUsuariosOnline();
      await carregarLogsSeguranca();
    } catch (erro) {
      mostrarAlerta("perfil-feedback", erro?.message || "Erro ao salvar perfil.", "danger");
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  // Indicador de força da nova senha
  document.getElementById("perfil-nova-senha")?.addEventListener("input", (e) => {
    const analise = avaliarForcaSenha(e.target.value);
    const label = document.getElementById("perfil-forca-label");
    const barra = document.getElementById("perfil-forca-barra");
    if (label) label.textContent = analise.label;
    if (barra) {
      barra.style.width = `${analise.percentual}%`;
      barra.className = `progress-bar ${analise.classeBarra}`;
    }
  });

  // Toggle visibilidade senha na tela de perfil
  document.querySelectorAll("[data-toggle-senha-perfil]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-toggle-senha-perfil");
      const input = document.getElementById(targetId);
      if (!input) return;
      const mostrar = input.type === "password";
      input.type = mostrar ? "text" : "password";
      const icon = btn.querySelector("i");
      if (icon) icon.className = mostrar ? "bi bi-eye-slash" : "bi bi-eye";
    });
  });

  // Alterar senha
  document.getElementById("form-alterar-senha")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    mostrarAlerta("senha-feedback", "");
    const senhaAtual = document.getElementById("perfil-senha-atual")?.value || "";
    const novaSenha = document.getElementById("perfil-nova-senha")?.value || "";
    const confirmarSenha = document.getElementById("perfil-confirmar-senha")?.value || "";
    const encerrarOutrasSessoes = Boolean(
      document.getElementById("perfil-encerrar-outras")?.checked
    );
    const btn = document.getElementById("btn-alterar-senha");

    if (!avaliarForcaSenha(novaSenha).valida) {
      mostrarAlerta(
        "senha-feedback",
        "A nova senha deve ter no mínimo 8 caracteres, maiúscula, minúscula e número.",
        "warning"
      );
      return;
    }
    if (novaSenha !== confirmarSenha) {
      mostrarAlerta("senha-feedback", "A confirmação da nova senha não confere.", "warning");
      return;
    }

    if (btn) btn.disabled = true;
    try {
      const res = await authService.alterarSenha({
        senhaAtual,
        novaSenha,
        confirmarSenha,
        encerrarOutrasSessoes
      });
      e.target.reset();
      const barra = document.getElementById("perfil-forca-barra");
      const label = document.getElementById("perfil-forca-label");
      if (barra) barra.style.width = "0%";
      if (label) label.textContent = "";
      preencherFormularioPerfil(res.usuario);
      mostrarAlerta("senha-feedback", res.message || "Senha alterada com sucesso!", "success");
      await carregarSessoes();
      await carregarLogsSeguranca();
    } catch (erro) {
      mostrarAlerta("senha-feedback", erro?.message || "Erro ao alterar senha.", "danger");
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  // Revogar todas as outras sessões
  document.getElementById("btn-revogar-outras-sessoes")?.addEventListener("click", async () => {
    mostrarAlerta("seguranca-feedback", "");
    try {
      const res = await authService.revogarOutrasSessoes();
      mostrarAlerta("seguranca-feedback", res.message || "Outras sessões encerradas.", "success");
      await carregarSessoes();
      await carregarLogsSeguranca();
    } catch (erro) {
      mostrarAlerta("seguranca-feedback", erro?.message || "Erro ao encerrar sessões.", "danger");
    }
  });

  document.getElementById("btn-atualizar-presenca")?.addEventListener("click", () => {
    carregarUsuariosOnline();
    carregarSessoes();
  });

  // Carregamento inicial em paralelo
  await Promise.all([carregarSessoes(), carregarUsuariosOnline(), carregarLogsSeguranca()]);

  // Atualiza status online enquanto a página de configurações estiver visível
  presencaTimer = setInterval(() => {
    if (!document.getElementById("lista-usuarios-online")) {
      clearInterval(presencaTimer);
      presencaTimer = null;
      return;
    }
    carregarUsuariosOnline();
  }, 30 * 1000);
}