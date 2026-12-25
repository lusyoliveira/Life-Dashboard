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
