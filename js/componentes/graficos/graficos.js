import {
  Chart,
  BarController,
  DoughnutController,
  PieController,
  LineController,
  BarElement,
  ArcElement,
  LineElement,
  PointElement,
  Filler,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Title
} from "chart.js";

import { CORES_GRAFICOS } from "./coresGraficos.js";

Chart.register(
  BarController,
  DoughnutController,
  PieController,
  LineController,
  BarElement,
  ArcElement,
  LineElement,
  PointElement,
  Filler,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Title
);

function obterCanvas(id) {
  const canvas = document.getElementById(id);
  if (!canvas) {
    console.warn(`Canvas '${id}' não encontrado`);
    return null;
  }
  const existente = Chart.getChart(canvas);
  if (existente) {
    existente.destroy();
  }
  return canvas;
}

export function obterTemaGrafico() {
  const styles = getComputedStyle(document.documentElement);
  const corTexto = styles.getPropertyValue("--bs-body-color").trim() || "#dee2e6";
  const corSecundaria = styles.getPropertyValue("--bs-secondary-color").trim() || "#9aa5b1";
  const corBorda = styles.getPropertyValue("--bs-border-color-translucent").trim() || "rgba(255,255,255,0.1)";
  const corFundoTooltip = styles.getPropertyValue("--bs-tertiary-bg").trim() || "#1b1f24";

  return {
    corTexto,
    corSecundaria,
    corBorda,
    corFundoTooltip
  };
}

export function formatarBRL(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  }).format(Number(valor) || 0);
}

export function formatarBRLCompacto(valor) {
  const num = Number(valor) || 0;
  if (Math.abs(num) >= 1000) {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      notation: "compact",
      maximumFractionDigits: 1
    }).format(num);
  }
  return formatarBRL(num);
}

export function criarGrafico({
  canvasId,
  tipo = "bar",
  labels = [],
  dados = [],
  titulo = "",
  exibirLegenda = false,
  formatarMoeda = false,
  opcoesExtras = {}
}) {
  const canvas = obterCanvas(canvasId);
  if (!canvas) return null;

  const tema = obterTemaGrafico();
  const isCircular = tipo === "pie" || tipo === "doughnut";

  return new Chart(canvas, {
    type: tipo,
    data: {
      labels,
      datasets: [{
        label: titulo,
        data: dados,
        backgroundColor: CORES_GRAFICOS.slice(0, dados.length),
        borderColor: isCircular ? "rgba(0,0,0,0.2)" : "transparent",
        borderWidth: isCircular ? 1 : 0,
        borderRadius: tipo === "bar" ? 6 : 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: !!titulo,
          text: titulo,
          color: tema.corTexto,
          font: { size: 14, weight: "600" }
        },
        legend: {
          display: exibirLegenda,
          position: "bottom",
          labels: {
            color: tema.corSecundaria,
            padding: 12,
            usePointStyle: true,
            pointStyleWidth: 10
          }
        },
        tooltip: {
          backgroundColor: tema.corFundoTooltip,
          titleColor: tema.corTexto,
          bodyColor: tema.corTexto,
          borderColor: tema.corBorda,
          borderWidth: 1,
          padding: 10,
          callbacks: formatarMoeda
            ? {
                label: (ctx) => {
                  const val = typeof ctx.parsed === "object"
                    ? (ctx.parsed.y ?? ctx.parsed.x ?? ctx.raw)
                    : ctx.parsed;
                  return `${ctx.label}: ${formatarBRL(val)}`;
                }
              }
            : {}
        }
      },
      ...opcoesExtras
    }
  });
}

export function criarGraficoCustom({
  canvasId,
  tipo = "bar",
  labels = [],
  datasets = [],
  options = {}
}) {
  const canvas = obterCanvas(canvasId);
  if (!canvas) return null;

  return new Chart(canvas, {
    type: tipo,
    data: {
      labels,
      datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      ...options
    }
  });
}
