# Backend — Módulo Diário

Arquivos para criação das tabelas e integração do módulo **Diário** (estilo blog) no backend com SQL puro ou Sequelize.

## Estrutura gerada

- `sql/create_diario_tables.sql` — Script DDL para **PostgreSQL / ANSI SQL**.
- `sql/create_diario_tables.mysql.sql` — Script DDL para **MySQL / MariaDB**.
- `migrations/20261225000001-create-diario-tables.js` — Migration para **Sequelize CLI**.
- `models/diarioEntrada.model.js` — Model Sequelize da tabela `diario_entradas`.
- `models/diarioEtiqueta.model.js` — Model Sequelize da tabela `diario_etiquetas`.
- `models/index.diario.js` — Inicializador com relacionamento `N:N` via `diario_entradas_etiquetas`.
- `controllers/diario.controller.js` — Controller CRUD com filtro por etiqueta, busca e arquivo por mês/ano.
- `routes/diario.routes.js` — Rotas Express em `/api/diario`.

## Tabelas

1. `diario_entradas`: `id`, `titulo`, `conteudo`, `resumo`, `data_ocorrido`, `data_criacao`, `data_atualizacao`.
2. `diario_etiquetas`: `id`, `nome`, `slug`, `data_criacao`.
3. `diario_entradas_etiquetas`: tabela associativa `N:N` com chaves estrangeiras `entrada_id` e `etiqueta_id` (`ON DELETE CASCADE`).

## Como usar

### Opção 1 — SQL direto
Execute no seu banco:
- PostgreSQL: `psql -U usuario -d banco -f backend/sql/create_diario_tables.sql`
- MySQL: `mysql -u usuario -p banco < backend/sql/create_diario_tables.mysql.sql`

### Opção 2 — Sequelize CLI
Copie a migration e os models para as pastas do seu projeto backend e execute:
```bash
npx sequelize-cli db:migrate
```

### Registrando as rotas no Express
```js
import { initDiarioModels } from './models/index.diario.js';
import { criarDiarioRouter } from './routes/diario.routes.js';

const { DiarioEntrada, DiarioEtiqueta } = initDiarioModels(sequelize);
app.use('/api/diario', criarDiarioRouter({ sequelize, DiarioEntrada, DiarioEtiqueta }));
```
