import "./Utils/bootstrap.js";
import { CuidadosPessoaisViewModel } from "./modulos/cuidadosPessoais/CuidadosPessoaisViewModel.js";
import { CuidadosPessoaisView } from "./modulos/cuidadosPessoais/CuidadosPessoaisView.js";

export async function inicializarCuidadosPessoais() {
  const vm = new CuidadosPessoaisViewModel("cuidados-pessoais");
  const view = new CuidadosPessoaisView(vm);
  await view.inicializar();
}
