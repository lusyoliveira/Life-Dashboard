// Registro central de adaptadores de importação de dados de saúde.
// Para adicionar uma nova integração no futuro (ex.: Health Connect, Google Fit,
// Samsung Health, Garmin, Strava), basta criar o adaptador seguindo o contrato:
// { id, nome, descricao, extensoes, icone, disponivel, instrucoes[], parsearArquivo(file, opcoes) }
// e registrá-lo abaixo.

import { appleHealthAdapter } from "./appleHealthAdapter.js";

export const IMPORTADORES = [
  appleHealthAdapter,
  {
    id: "health_connect",
    nome: "Health Connect (Android)",
    descricao: "Exportação unificada de dispositivos e apps Android.",
    extensoes: ".zip,.json",
    icone: "bi-android2",
    disponivel: false,
    emBreve: true
  },
  {
    id: "samsung_health",
    nome: "Samsung Health",
    descricao: "Arquivos CSV/JSON exportados pelo Samsung Health.",
    extensoes: ".zip,.csv",
    icone: "bi-smartwatch",
    disponivel: false,
    emBreve: true
  },
  {
    id: "google_fit",
    nome: "Google Fit (Takeout)",
    descricao: "Dados históricos via Google Takeout.",
    extensoes: ".zip,.csv,.json",
    icone: "bi-google",
    disponivel: false,
    emBreve: true
  },
  {
    id: "garmin",
    nome: "Garmin Connect",
    descricao: "Atividades, sono, peso e passos exportados do Garmin.",
    extensoes: ".csv,.json,.fit",
    icone: "bi-activity",
    disponivel: false,
    emBreve: true
  },
  {
    id: "strava",
    nome: "Strava",
    descricao: "Histórico de treinos e atividades exportado do Strava.",
    extensoes: ".csv,.zip",
    icone: "bi-bicycle",
    disponivel: false,
    emBreve: true
  }
];

export function obterImportador(id) {
  return IMPORTADORES.find((imp) => imp.id === id) || appleHealthAdapter;
}

export function listarImportadores() {
  return IMPORTADORES;
}
