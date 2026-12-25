import express from "express";
import DiarioController from "../controllers/diarioController.js";

const routes = express.Router();

routes
    .get("/diario/etiquetas", DiarioController.listarEtiquetas)
    .get("/diario/arquivo", DiarioController.listarArquivo)
    .get("/diario/busca", DiarioController.listarDiarioporFiltro)
    .get("/diario", DiarioController.listarDiario)
    .get("/diario/:id", DiarioController.listarPorId)
    .post("/diario", DiarioController.cadastrarRegistro)
    .put("/diario/:id", DiarioController.atualizarRegistro)
    .patch("/diario/:id", DiarioController.atualizarRegistro)
    .delete("/diario/:id", DiarioController.excluirRegistro);

export default routes;
