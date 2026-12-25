# Backend — Módulo Diário e Etiquetas

Arquivos refeitos conforme os models ajustados (`Diario.js`, `Etiquetas.js`, `associacoes.js`) e seguindo o padrão de `agendaController.js` e `agendaService.js`.

## Correção aplicada em `models/associacoes.js`

No arquivo enviado, `Diario.belongsToMany(Etiquetas, ...)` estava com `through: 'etiquetas'`. Foi corrigido para `through: 'diario_entradas_etiquetas'` para coincidir com o outro lado da relação (`Etiquetas.belongsToMany(Diario, ...)`) e com a tabela intermediária criada nas migrations/SQL.

## Estrutura

- `models/Diario.js` — Tabela `diario` (`defineDiarioModel` + `export default Diario`).
- `models/Etiquetas.js` — Tabela `etiquetas` com coluna `tipo` (`EtiquetaModel` + `export default Etiquetas`).
- `models/associacoes.js` — Associações completas incluindo `Diario <-> Etiquetas` via `diario_entradas_etiquetas`.
- `servicos/diarioService.js` — Estende `Service`, segue o padrão de `agendaService.js` (`buscarporFiltro`, `criar`, `atualizar`, `listarEtiquetasComContagem`, `listarArquivoPorMesAno`).
- `servicos/etiquetasService.js` — Estende `Service`, CRUD e filtro por `nome`, `slug` e `tipo`.
- `controllers/diarioController.js` — Estende `Controller`, usa `this.populate` com `Etiquetas` (`as: "etiquetas"`), e retorna `{ message, registro }` em `cadastrarRegistro` / `atualizarRegistro`.
- `controllers/etiquetasController.js` — Estende `Controller`, segue o mesmo padrão do `agendaController.js`.
- `routes/diarioRoutes.js` — Rotas Express de `/diario`.
- `routes/etiquetasRoutes.js` — Rotas Express de `/etiquetas`.
- `migrations/20261225000001-create-diario-tables.js` — Migration Sequelize CLI (`diario`, `etiquetas`, `diario_entradas_etiquetas`).
- `sql/create_diario_tables.sql` — Script DDL PostgreSQL / ANSI SQL.
- `sql/create_diario_tables.mysql.sql` — Script DDL MySQL / MariaDB.

## Observação de conexão nos models

Em `models/Diario.js` e `models/Etiquetas.js`, ajuste o import `../config/db.js` para o mesmo caminho usado em `Agenda.js` no seu projeto backend.

## Registro de rotas no seu `routes/index.js`

```js
import diarioRoutes from "./diarioRoutes.js";
import etiquetasRoutes from "./etiquetasRoutes.js";

app.use(express.json(), diarioRoutes, etiquetasRoutes);
```
