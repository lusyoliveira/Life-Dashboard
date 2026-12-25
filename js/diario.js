import "./Utils/bootstrap.js";
import { DiarioViewModel } from "./modulos/diario/DiarioViewModel.js";
import { DiarioPaginaView } from "./modulos/diario/DiarioPaginaView.js";

export async function inicializarDiario() {
    const vm = new DiarioViewModel("diario");
    const view = new DiarioPaginaView(vm);
    await view.inicializar();
}
