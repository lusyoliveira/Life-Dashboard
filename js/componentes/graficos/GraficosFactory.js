import {
  criarGrafico,
  criarGraficoCustom,
  obterTemaGrafico,
  formatarBRL,
  formatarBRLCompacto
} from "./graficos.js";
import { CORES_GRAFICOS } from "./coresGraficos.js";

export function graficoBarra(canvasId, dados, titulo, opcoes = {}) {
  return criarGrafico({
    canvasId,
    tipo: "bar",
    labels: dados.labels,
    dados: dados.data,
    titulo,
    exibirLegenda: false,
    formatarMoeda: Boolean(opcoes.formatarMoeda),
    opcoesExtras: opcoes.opcoesExtras || {}
  });
}

export function graficoPizza(canvasId, dados, titulo, opcoes = {}) {
  return criarGrafico({
    canvasId,
    tipo: "pie",
    labels: dados.labels,
    dados: dados.data,
    titulo,
    exibirLegenda: opcoes.exibirLegenda ?? true,
    formatarMoeda: Boolean(opcoes.formatarMoeda),
    opcoesExtras: opcoes.opcoesExtras || {}
  });
}

export function graficoRosca(canvasId, dados, titulo, opcoes = {}) {
  const tema = obterTemaGrafico();
  const total = (dados.data || []).reduce((acc, v) => acc + (Number(v) || 0), 0);

  return criarGraficoCustom({
    canvasId,
    tipo: "doughnut",
    labels: dados.labels,
    datasets: [
      {
        label: titulo,
        data: dados.data,
        backgroundColor: dados.labels.map((_, i) => CORES_GRAFICOS[i % CORES_GRAFICOS.length]),
        borderWidth: 2,
        borderColor: tema.corFundoTooltip,
        hoverOffset: 6
      }
    ],
    options: {
      cutout: opcoes.cutout || "68%",
      plugins: {
        title: { display: false },
        legend: {
          display: opcoes.exibirLegenda ?? false,
          position: "bottom",
          labels: { color: tema.corSecundaria, usePointStyle: true, padding: 14 }
        },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const val = Number(ctx.raw) || 0;
              const pct = total > 0 ? ((val / total) * 100).toFixed(1) : "0.0";
              return `${ctx.label}: ${formatarBRL(val)} (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

export function graficoFluxoCaixaMensal(canvasId, dados) {
  const tema = obterTemaGrafico();

  return criarGraficoCustom({
    canvasId,
    tipo: "bar",
    labels: dados.labels,
    datasets: [
      {
        type: "bar",
        label: "Receitas",
        data: dados.receitas,
        backgroundColor: "rgba(34, 197, 94, 0.82)",
        hoverBackgroundColor: "#22c55e",
        borderRadius: 6,
        maxBarThickness: 28,
        order: 2
      },
      {
        type: "bar",
        label: "Despesas",
        data: dados.despesas,
        backgroundColor: "rgba(239, 68, 68, 0.80)",
        hoverBackgroundColor: "#ef4444",
        borderRadius: 6,
        maxBarThickness: 28,
        order: 2
      },
      {
        type: "line",
        label: "Resultado",
        data: dados.saldo,
        borderColor: "#3b82f6",
        backgroundColor: "#3b82f6",
        borderWidth: 2.5,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: "#3b82f6",
        tension: 0.32,
        fill: false,
        order: 1
      }
    ],
    options: {
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          position: "top",
          align: "end",
          labels: {
            color: tema.corSecundaria,
            usePointStyle: true,
            boxWidth: 8,
            boxHeight: 8,
            padding: 16
          }
        },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${formatarBRL(ctx.parsed.y)}`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tema.corSecundaria }
        },
        y: {
          grid: { color: tema.corBorda },
          ticks: {
            color: tema.corSecundaria,
            callback: (val) => formatarBRLCompacto(val)
          }
        }
      }
    }
  });
}

export function graficoSaldoDiario(canvasId, dados) {
  const tema = obterTemaGrafico();

  return criarGraficoCustom({
    canvasId,
    tipo: "line",
    labels: dados.labels,
    datasets: [
      {
        label: "Saldo acumulado do mês",
        data: dados.acumulado,
        borderColor: "#14b8a6",
        backgroundColor: "rgba(20, 184, 166, 0.14)",
        borderWidth: 2.5,
        pointRadius: 2.5,
        pointHoverRadius: 5,
        pointBackgroundColor: "#14b8a6",
        tension: 0.3,
        fill: true
      }
    ],
    options: {
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            title: (items) => `Dia ${items[0].label}`,
            label: (ctx) => `Saldo no mês: ${formatarBRL(ctx.parsed.y)}`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: tema.corSecundaria,
            maxTicksLimit: 10
          }
        },
        y: {
          grid: { color: tema.corBorda },
          ticks: {
            color: tema.corSecundaria,
            callback: (val) => formatarBRLCompacto(val)
          }
        }
      }
    }
  });
}

export function graficoBarraHorizontalCategorias(canvasId, dados, corBase = "#4f46e5") {
  const tema = obterTemaGrafico();
  const total = (dados.data || []).reduce((acc, v) => acc + (Number(v) || 0), 0);

  return criarGraficoCustom({
    canvasId,
    tipo: "bar",
    labels: dados.labels,
    datasets: [
      {
        label: "Total",
        data: dados.data,
        backgroundColor: dados.labels.map((_, i) => CORES_GRAFICOS[i % CORES_GRAFICOS.length] || corBase),
        borderRadius: 6,
        barThickness: 18
      }
    ],
    options: {
      indexAxis: "y",
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const val = Number(ctx.parsed.x) || 0;
              const pct = total > 0 ? ((val / total) * 100).toFixed(1) : "0.0";
              return `${formatarBRL(val)} (${pct}%)`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: tema.corBorda },
          ticks: {
            color: tema.corSecundaria,
            callback: (val) => formatarBRLCompacto(val)
          }
        },
        y: {
          grid: { display: false },
          ticks: { color: tema.corTexto }
        }
      }
    }
  });
}

export function graficoAgendaTendencia(canvasId, tendencia) {
  const tema = obterTemaGrafico();

  return criarGraficoCustom({
    canvasId,
    tipo: "bar",
    labels: tendencia.labels,
    datasets: [
      {
        label: "Concluídos",
        data: tendencia.concluidos,
        backgroundColor: "rgba(34, 197, 94, 0.85)",
        hoverBackgroundColor: "#22c55e",
        borderRadius: 4,
        maxBarThickness: 36,
        stack: "agenda"
      },
      {
        label: "Em aberto",
        data: tendencia.ativos,
        backgroundColor: "rgba(59, 130, 246, 0.85)",
        hoverBackgroundColor: "#3b82f6",
        borderRadius: 4,
        maxBarThickness: 36,
        stack: "agenda"
      },
      {
        label: "Cancelados",
        data: tendencia.cancelados,
        backgroundColor: "rgba(148, 163, 184, 0.55)",
        hoverBackgroundColor: "#94a3b8",
        borderRadius: 4,
        maxBarThickness: 36,
        stack: "agenda"
      }
    ],
    options: {
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          position: "top",
          align: "end",
          labels: {
            color: tema.corSecundaria,
            usePointStyle: true,
            boxWidth: 8,
            boxHeight: 8,
            padding: 14
          }
        },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const v = Number(ctx.parsed.y) || 0;
              return `${ctx.dataset.label}: ${v} ${v === 1 ? "item" : "itens"}`;
            }
          }
        }
      },
      scales: {
        x: {
          stacked: true,
          grid: { display: false },
          ticks: { color: tema.corSecundaria }
        },
        y: {
          stacked: true,
          beginAtZero: true,
          grid: { color: tema.corBorda },
          ticks: {
            color: tema.corSecundaria,
            precision: 0
          }
        }
      }
    }
  });
}

export function graficoAgendaDistribuicao(canvasId, dados) {
  const tema = obterTemaGrafico();
  const total = (dados.data || []).reduce((acc, v) => acc + (Number(v) || 0), 0);

  return criarGraficoCustom({
    canvasId,
    tipo: "doughnut",
    labels: dados.labels,
    datasets: [
      {
        label: "Compromissos",
        data: dados.data,
        backgroundColor: dados.labels.map((_, i) => CORES_GRAFICOS[i % CORES_GRAFICOS.length]),
        borderWidth: 2,
        borderColor: tema.corFundoTooltip,
        hoverOffset: 6
      }
    ],
    options: {
      cutout: "68%",
      plugins: {
        title: { display: false },
        legend: { display: false },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const val = Number(ctx.raw) || 0;
              const pct = total > 0 ? ((val / total) * 100).toFixed(1) : "0.0";
              return `${ctx.label}: ${val} (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

export function graficoAgendaDiasSemana(canvasId, dados) {
  const tema = obterTemaGrafico();
  const maxVal = Math.max(...(dados.data || [0]), 0);

  return criarGraficoCustom({
    canvasId,
    tipo: "bar",
    labels: dados.labels,
    datasets: [
      {
        label: "Compromissos",
        data: dados.data,
        backgroundColor: (dados.data || []).map((v) =>
          v > 0 && v === maxVal ? "#4f46e5" : "rgba(79, 70, 229, 0.42)"
        ),
        hoverBackgroundColor: "#6366f1",
        borderRadius: 6,
        maxBarThickness: 38
      }
    ],
    options: {
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const v = Number(ctx.parsed.y) || 0;
              return `${v} ${v === 1 ? "compromisso" : "compromissos"}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tema.corSecundaria }
        },
        y: {
          beginAtZero: true,
          grid: { color: tema.corBorda },
          ticks: {
            color: tema.corSecundaria,
            precision: 0
          }
        }
      }
    }
  });
}

export function graficoAgendaTurnos(canvasId, dados) {
  const tema = obterTemaGrafico();
  const coresTurnos = ["#f59e0b", "#3b82f6", "#8b5cf6", "#64748b"];
  const total = (dados.data || []).reduce((acc, v) => acc + (Number(v) || 0), 0);

  return criarGraficoCustom({
    canvasId,
    tipo: "bar",
    labels: dados.labels,
    datasets: [
      {
        label: "Compromissos",
        data: dados.data,
        backgroundColor: dados.labels.map((_, i) => coresTurnos[i % coresTurnos.length]),
        borderRadius: 6,
        barThickness: 20
      }
    ],
    options: {
      indexAxis: "y",
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const val = Number(ctx.parsed.x) || 0;
              const pct = total > 0 ? ((val / total) * 100).toFixed(1) : "0.0";
              return `${val} (${pct}%)`;
            }
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: tema.corBorda },
          ticks: {
            color: tema.corSecundaria,
            precision: 0
          }
        },
        y: {
          grid: { display: false },
          ticks: { color: tema.corTexto }
        }
      }
    }
  });
}

// ==================================================
// ESTUDO: GRÁFICOS DE PROGRESSO, CARGA E DISTRIBUIÇÃO
// ==================================================

export function graficoEstudoHorasArea(canvasId, dados) {
  const tema = obterTemaGrafico();
  const labels = dados?.labels || [];
  const horasTotais = dados?.horas || [];
  const horasConcluidas = dados?.horasConcluidas || [];
  const horasRestantes = horasTotais.map((total, i) =>
    Number(Math.max(0, (Number(total) || 0) - (Number(horasConcluidas[i]) || 0)).toFixed(1))
  );

  return criarGraficoCustom({
    canvasId,
    tipo: "bar",
    labels,
    datasets: [
      {
        label: "Concluídas (h)",
        data: horasConcluidas,
        backgroundColor: "#16a34a",
        borderRadius: 4,
        maxBarThickness: 40
      },
      {
        label: "Restantes (h)",
        data: horasRestantes,
        backgroundColor: "rgba(59, 130, 246, 0.35)",
        borderColor: "rgba(59, 130, 246, 0.7)",
        borderWidth: 1,
        borderRadius: 4,
        maxBarThickness: 40
      }
    ],
    options: {
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          position: "top",
          align: "end",
          labels: { color: tema.corSecundaria, usePointStyle: true, boxWidth: 8, padding: 12 }
        },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${Number(ctx.parsed.y || 0).toLocaleString("pt-BR")} h`,
            footer: (items) => {
              const idx = items[0]?.dataIndex ?? -1;
              if (idx < 0) return "";
              const total = Number(horasTotais[idx]) || 0;
              const conc = Number(horasConcluidas[idx]) || 0;
              const pct = total > 0 ? Math.round((conc / total) * 100) : 0;
              return `Total: ${total.toLocaleString("pt-BR")} h (${pct}% concluído)`;
            }
          }
        }
      },
      scales: {
        x: {
          stacked: true,
          grid: { display: false },
          ticks: { color: tema.corTexto }
        },
        y: {
          stacked: true,
          beginAtZero: true,
          grid: { color: tema.corBorda },
          ticks: {
            color: tema.corSecundaria,
            callback: (v) => `${v}h`
          }
        }
      }
    }
  });
}

export function graficoEstudoDistribuicao(canvasId, dados) {
  const tema = obterTemaGrafico();
  const labels = dados?.labels || [];
  const valores = dados?.data || [];
  const horas = dados?.horas || [];
  const total = valores.reduce((acc, v) => acc + (Number(v) || 0), 0);

  return criarGraficoCustom({
    canvasId,
    tipo: "doughnut",
    labels,
    datasets: [
      {
        label: "Cursos",
        data: valores,
        backgroundColor: labels.map((_, i) => CORES_GRAFICOS[i % CORES_GRAFICOS.length]),
        borderWidth: 2,
        borderColor: tema.corFundoTooltip,
        hoverOffset: 6
      }
    ],
    options: {
      cutout: "68%",
      plugins: {
        title: { display: false },
        legend: { display: false },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const val = Number(ctx.raw) || 0;
              const pct = total > 0 ? ((val / total) * 100).toFixed(1) : "0.0";
              const h = Number(horas[ctx.dataIndex]) || 0;
              const sufixoHoras = h > 0 ? ` · ${h.toLocaleString("pt-BR")} h` : "";
              return `${ctx.label}: ${val} ${val === 1 ? "curso" : "cursos"} (${pct}%)${sufixoHoras}`;
            }
          }
        }
      }
    }
  });
}

export function graficoEstudoProgressoAtivos(canvasId, cursos = []) {
  const tema = obterTemaGrafico();
  const truncar = (txt, max = 28) => {
    const str = String(txt || "Sem título");
    return str.length > max ? `${str.slice(0, max - 1)}…` : str;
  };

  const labels = cursos.map((c) => truncar(c.Descricao));
  const valores = cursos.map((c) => Math.max(0, Math.min(100, Number(c.Progresso) || 0)));
  const cores = valores.map((p) => (p >= 75 ? "#16a34a" : p >= 35 ? "#2563eb" : "#d97706"));

  return criarGraficoCustom({
    canvasId,
    tipo: "bar",
    labels,
    datasets: [
      {
        label: "Progresso (%)",
        data: valores,
        backgroundColor: cores,
        borderRadius: 6,
        barThickness: 18
      }
    ],
    options: {
      indexAxis: "y",
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            title: (items) => cursos[items[0]?.dataIndex]?.Descricao || "",
            label: (ctx) => {
              const curso = cursos[ctx.dataIndex];
              if (!curso) return `${ctx.parsed.x}%`;
              const aulas = `${curso.Assistido}/${curso.Aulas} aulas`;
              const rest = Number(curso.HorasRestantes || 0).toLocaleString("pt-BR");
              return `${ctx.parsed.x}% concluído · ${aulas} · restam ${rest} h`;
            }
          }
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          max: 100,
          grid: { color: tema.corBorda },
          ticks: {
            color: tema.corSecundaria,
            callback: (v) => `${v}%`
          }
        },
        y: {
          grid: { display: false },
          ticks: { color: tema.corTexto }
        }
      }
    }
  });
}

// ==================================================
// CATÁLOGO: EVOLUÇÃO, DISTRIBUIÇÃO E NOTAS
// ==================================================

export function graficoCatalogoEvolucao(canvasId, dados) {
  const tema = obterTemaGrafico();
  return criarGraficoCustom({
    canvasId,
    tipo: "bar",
    labels: dados?.labels || [],
    datasets: [
      {
        label: "Adicionados",
        data: dados?.adicionados || [],
        backgroundColor: "rgba(37, 99, 235, 0.78)",
        borderRadius: 5,
        maxBarThickness: 28
      },
      {
        label: "Concluídos",
        data: dados?.concluidos || [],
        backgroundColor: "rgba(22, 163, 74, 0.82)",
        borderRadius: 5,
        maxBarThickness: 28
      }
    ],
    options: {
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          position: "top",
          align: "end",
          labels: { color: tema.corSecundaria, usePointStyle: true, boxWidth: 8, padding: 12 }
        },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tema.corTexto }
        },
        y: {
          beginAtZero: true,
          grid: { color: tema.corBorda },
          ticks: { color: tema.corSecundaria, precision: 0 }
        }
      }
    }
  });
}

export function graficoCatalogoDistribuicao(canvasId, dados) {
  const tema = obterTemaGrafico();
  const labels = dados?.labels || [];
  const valores = dados?.data || [];
  const total = valores.reduce((acc, v) => acc + (Number(v) || 0), 0);

  return criarGraficoCustom({
    canvasId,
    tipo: "doughnut",
    labels,
    datasets: [
      {
        label: "Títulos",
        data: valores,
        backgroundColor: labels.map((_, i) => CORES_GRAFICOS[i % CORES_GRAFICOS.length]),
        borderWidth: 2,
        borderColor: tema.corFundoTooltip,
        hoverOffset: 6
      }
    ],
    options: {
      cutout: "68%",
      plugins: {
        title: { display: false },
        legend: { display: false },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const val = Number(ctx.raw) || 0;
              const pct = total > 0 ? ((val / total) * 100).toFixed(1) : "0.0";
              return `${ctx.label}: ${val} ${val === 1 ? "título" : "títulos"} (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

export function graficoCatalogoComparativoNotas(canvasId, dados) {
  const tema = obterTemaGrafico();
  return criarGraficoCustom({
    canvasId,
    tipo: "bar",
    labels: dados?.labels || [],
    datasets: [
      {
        label: "Minha média",
        data: dados?.pessoal || [],
        backgroundColor: "rgba(37, 99, 235, 0.85)",
        borderRadius: 5,
        maxBarThickness: 28
      },
      {
        label: "Média TMDB",
        data: dados?.tmdb || [],
        backgroundColor: "rgba(217, 119, 6, 0.78)",
        borderRadius: 5,
        maxBarThickness: 28
      }
    ],
    options: {
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          position: "top",
          align: "end",
          labels: { color: tema.corSecundaria, usePointStyle: true, boxWidth: 8, padding: 12 }
        },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${Number(ctx.parsed.y || 0).toFixed(1)}`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tema.corTexto }
        },
        y: {
          beginAtZero: true,
          max: 10,
          grid: { color: tema.corBorda },
          ticks: { color: tema.corSecundaria, stepSize: 2 }
        }
      }
    }
  });
}

export function graficoCatalogoNotasDistribuicao(canvasId, dados) {
  const tema = obterTemaGrafico();
  const labels = dados?.labels || [];
  const valores = dados?.data || [];

  return criarGraficoCustom({
    canvasId,
    tipo: "bar",
    labels,
    datasets: [
      {
        label: "Títulos",
        data: valores,
        backgroundColor: labels.map((n) => {
          const nota = Number(n);
          if (nota >= 9) return "#16a34a";
          if (nota >= 7) return "#2563eb";
          if (nota >= 5) return "#d97706";
          return "#dc2626";
        }),
        borderRadius: 5,
        maxBarThickness: 26
      }
    ],
    options: {
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            title: (items) => `Nota ${items[0]?.label}`,
            label: (ctx) => {
              const v = Number(ctx.parsed.y) || 0;
              return `${v} ${v === 1 ? "título" : "títulos"}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tema.corTexto }
        },
        y: {
          beginAtZero: true,
          grid: { color: tema.corBorda },
          ticks: { color: tema.corSecundaria, precision: 0 }
        }
      }
    }
  });
}

export function graficoCatalogoAssistidosPorAno(canvasId, dados) {
  const tema = obterTemaGrafico();
  const labels = dados?.labels || [];
  const concluidos = dados?.concluidos || [];
  const outros = dados?.outros || [];

  return criarGraficoCustom({
    canvasId,
    tipo: "bar",
    labels,
    datasets: [
      {
        label: "Concluídos",
        data: concluidos,
        backgroundColor: "rgba(22, 163, 74, 0.85)",
        borderRadius: 4,
        maxBarThickness: 38
      },
      {
        label: "Iniciados / em andamento",
        data: outros,
        backgroundColor: "rgba(37, 99, 235, 0.65)",
        borderRadius: 4,
        maxBarThickness: 38
      }
    ],
    options: {
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          position: "top",
          align: "end",
          labels: { color: tema.corSecundaria, usePointStyle: true, boxWidth: 8, padding: 12 }
        },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            title: (items) => `Ano ${items[0]?.label}`,
            footer: (items) => {
              const total = items.reduce((acc, it) => acc + (Number(it.parsed?.y) || 0), 0);
              return `Total: ${total} ${total === 1 ? "título" : "títulos"}`;
            }
          }
        }
      },
      scales: {
        x: {
          stacked: true,
          grid: { display: false },
          ticks: { color: tema.corTexto }
        },
        y: {
          stacked: true,
          beginAtZero: true,
          grid: { color: tema.corBorda },
          ticks: { color: tema.corSecundaria, precision: 0 }
        }
      }
    }
  });
}

export function graficoCatalogoPorAnoLancamento(canvasId, dados) {
  const tema = obterTemaGrafico();
  const labels = dados?.labels || [];
  const valores = dados?.data || [];
  const total = valores.reduce((acc, v) => acc + (Number(v) || 0), 0);

  return criarGraficoCustom({
    canvasId,
    tipo: "bar",
    labels,
    datasets: [
      {
        label: "Títulos",
        data: valores,
        backgroundColor: "rgba(99, 102, 241, 0.8)",
        borderRadius: 5,
        maxBarThickness: 32
      }
    ],
    options: {
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: {
            title: (items) => `Lançamento: ${items[0]?.label}`,
            label: (ctx) => {
              const v = Number(ctx.parsed.y) || 0;
              const pct = total > 0 ? ((v / total) * 100).toFixed(1) : "0.0";
              return `${v} ${v === 1 ? "título" : "títulos"} (${pct}%)`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tema.corTexto }
        },
        y: {
          beginAtZero: true,
          grid: { color: tema.corBorda },
          ticks: { color: tema.corSecundaria, precision: 0 }
        }
      }
    }
  });
}




