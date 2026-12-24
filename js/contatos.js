import "./Utils/bootstrap.js";
import { ContatosViewModel } from "./modulos/contatos/ContatosViewModel.js";
import { ContatosView } from "./modulos/contatos/ContatosView.js";

export async function inicializarContatos() {
    const vm = new ContatosViewModel("contatos");
    const view = new ContatosView(vm);
    await view.inicializar();
}
