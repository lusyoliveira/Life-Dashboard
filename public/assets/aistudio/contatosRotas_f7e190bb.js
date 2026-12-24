import express from "express";
import ContatosController from "../controllers/ContatosController.js";

const rotas = express.Router();

rotas.get("/Contatos", ContatosController.listarTodosRegistros);
rotas.get("/Contatos/:id", ContatosController.listarRegistrosPorID);
rotas.post("/Contatos", ContatosController.cadastrarRegistro);
rotas.put("/Contatos/:id", ContatosController.atualizarRegistro);
rotas.delete("/Contatos/:id", ContatosController.excluirRegistro);

export default rotas;