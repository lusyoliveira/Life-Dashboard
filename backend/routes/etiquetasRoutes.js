import express from "express";
import EtiquetasController from "../controllers/etiquetasController.js";

const routes = express.Router();

routes
    .get("/etiquetas/busca", EtiquetasController.listarEtiquetasporFiltro)
    .get("/etiquetas", EtiquetasController.listarEtiquetasporFiltro)
    .get("/etiquetas/:id", EtiquetasController.listarPorId)
    .post("/etiquetas", EtiquetasController.cadastrarRegistro)
    .put("/etiquetas/:id", EtiquetasController.atualizarRegistro)
    .delete("/etiquetas/:id", EtiquetasController.excluirRegistro);

export default routes;
