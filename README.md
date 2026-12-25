## Life Dashboard
- Este projeto tem prósito de centralizar a organização de várias aréas da vida.
<img width="1260" height="847" alt="image" src="https://github.com/user-attachments/assets/0a743de1-fed1-4596-8665-da572bc544bd" />
<img width="1154" height="644" alt="image" src="https://github.com/user-attachments/assets/9dc09529-4b4c-40ca-9b98-652c119c8143" />

## Deploy
- Indisponível

## Stack utilizada
- ✅[Bootstrap CSS](https://getbootstrap.com/)
- ✅[Plugin dataTables](https://datatables.net/)
- ✅[Biblioteca Charts.js](https://www.chartjs.org/docs/latest/getting-started/)
- ✅[API de previsão do tempo Open-Meteo](https://open-meteo.com/)
- ✅[API TMDB](https://api.themoviedb.org/)
- ❌API do MyAnimelist

## Funcionalidades
### ✅ Agenda de Compromissos
<img width="1255" height="861" alt="image" src="https://github.com/user-attachments/assets/b28cd0c5-7db4-4d81-95ee-759bea08cf31" />

- Permite adicionar, editar ou excluir compromissos em uma agenda, definido data/hora, descrição e tipo de compromisso.
- No página da agenda é possível visualizar os próximos compromissos, assim como um gráfico dos compromissos por tipo. 
- Permite adicionar, editar ou excluir categorias, tipos e status da agenda.
- Visualização de calendário na dashboard inicial.
- Compromissos com recorrência são automaticamente atualizados para o próximo mês ou ano (em construção).
- Permite associar contatos ao comprimisso (Não Iniciado).

### ⚠️ Contatos 
<img width="1808" height="826" alt="image" src="https://github.com/user-attachments/assets/01d99e3e-aac4-4e75-8812-2b3890050d35" />

- Permite adicionar, editar ou excluir um contato.
- Permite vincular o contato num compromisso da agenda.
- Permite exportar e importar contatos nos formatos: csv, json e vCard.

### ⚠️ Central de Estudos
<img width="1808" height="855" alt="image" src="https://github.com/user-attachments/assets/b55f2178-8313-4fa5-92bc-4e9de8e8e36a" />

- Permite adicionar, editar ou excluir um curso.
- Permite adicionar, editar ou excluir plataforma, área e status do curso.

### ✅ Controle de Tarefas
<img width="1843" height="818" alt="image" src="https://github.com/user-attachments/assets/c46a68fa-f37c-4f27-bc2a-c97a454b0d7b" />

- Permite adicionar, editar ou excluir uma tarefa.
- Permitir marcar tarefa como feita.
- Visualização de tarefas na dashboard inicial.
- Permite criar grupo de tarefas.

### ✅ Controle Financeiro
<img width="1809" height="822" alt="image" src="https://github.com/user-attachments/assets/d0552ad4-abc4-46fe-a663-ab7429329844" />

- Permite adicionar, editar ou excluir uma transação financeira.
- Permite adicionar, editar ou excluir uma conta.
- Permite adicionar, editar ou excluir categorias, tipos da transação.
- Transações com recorrência são automaticamente atualizados para o próximo mês ou ano.
- Saldo da conta é atualizado automaticamente ao inserir uma transação positiva ou negativa.
- Visualização do resumo do saldo das contas e gráfico por categoria no dashboard financeiro.

### ✅ Controle de Filmes, Séries, Animes
<img width="1256" height="860" alt="image" src="https://github.com/user-attachments/assets/012e59de-31fe-4e73-b596-3c40c995a006" />

- Permite adicionar, editar ou excluir um título sendo filme, série, documentário, shows, reallity ou desenho.
- Permite adicionar, editar ou excluir status, tipos e plataforma do título.
- Permite puxar dados do título via integração do TMDB (em construção).
- Exibe gráfico e estatísticas no dashboard de catalogo.
- Exibe titulo que estão sendo assistidos atualmente no dashboard inicial.

### ✅ Previsão do Tempo
<img width="1800" height="140" alt="image" src="https://github.com/user-attachments/assets/1a3e99bd-44c4-4816-9427-d2683d25e844" />

- Exibe a previsão do tempo dos último 7 dias no dashboard inicial.
- Atualiza previsão do tempo automaticamente conforme definido nas configurações do sistema.

### ✅ Contador de água
<img width="442" height="140" alt="image" src="https://github.com/user-attachments/assets/e9974c2d-133c-419e-b052-74bef514e401" />

- Permite contar quanto copos de água bebeu no dia atual, que reiniciar ao fechar a aplicação.

### ✅ Contagem Regressiva Personalizável
- Permite definir apenas uma contagem regressiva definindo data e descrição.

### ✅ Relógio
<img width="477" height="237" alt="image" src="https://github.com/user-attachments/assets/89c57c8d-4e8e-4dd5-a5e6-f9e87263ec9e" />

- Exibe uma relógio no dashboard inicial que simula o sistema solar.

### ✅ Pomodoro
<img width="443" height="402" alt="image" src="https://github.com/user-attachments/assets/da121879-2a75-49fd-905f-2c144f30c54e" />

- Gerencie o tempo de suas tarefas ou estudo com um pomodoro.

### ✅ Diário
<img width="1829" height="866" alt="image" src="https://github.com/user-attachments/assets/d4eb2577-89ed-449e-adb5-5e4101daaf61" />

- Permitir escreve texto sobre acontecimentos do seu dia informando data do ocorrido, título, etiquetas

### ⚠️ Neste Dia
<img width="1808" height="512" alt="image" src="https://github.com/user-attachments/assets/4fcd3348-4281-4206-91f4-5e7e521d1dd7" />

- Relembre titulo do catalogo, aniversário, cursos e outros.
### ❌ Controle de Hábitos

## Rodando localmente
Clone o projeto e entre no diretório

`git clone <link_do_projeto>`
`cd life-dashboard`

### Instale as dependências
 `npm install`
