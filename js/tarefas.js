import "./Utils/bootstrap.js";
import { TarefasViewModel } from "./modulos/tarefas/TarefasViewModel.js";
import { TarefasPaginaView } from "./modulos/tarefas/TarefasPaginaView.js";

export async function inicializarTarefas() {
    const vm = new TarefasViewModel("tarefas", "gruposTarefas");
    const view = new TarefasPaginaView(vm);
    await view.inicializar();
}
