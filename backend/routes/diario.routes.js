import { Router } from 'express';
import { criarDiarioController } from '../controllers/diario.controller.js';

export function criarDiarioRouter(models) {
  const router = Router();
  const controller = criarDiarioController(models);

  router.get('/etiquetas', controller.listarEtiquetas);
  router.get('/arquivo', controller.listarArquivo);
  router.get('/', controller.listar);
  router.get('/:id', controller.buscarPorId);
  router.post('/', controller.criar);
  router.put('/:id', controller.atualizar);
  router.patch('/:id', controller.atualizar);
  router.delete('/:id', controller.remover);

  return router;
}
