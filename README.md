## Life Dashboard
- Este projeto tem propósito de centralizar a organização de várias áreas da sua vida, sem necessidade criar contas em várias outras plataformas, mas não limitado a isso.
<img width="1259" height="862" alt="image" src="https://github.com/user-attachments/assets/853c6f52-c531-4e23-b115-5a1f0376b6cc" />
<img width="1257" height="861" alt="image" src="https://github.com/user-attachments/assets/4c896e0a-6d41-4610-81da-06c6dca9d4c1" />
<img width="1262" height="759" alt="image" src="https://github.com/user-attachments/assets/b4463dcd-b0b6-4032-b2c3-6f829d25aa91" />

## Deploy
- Necessita do backend [API do Lifedashboard](https://github.com/lusyoliveira/API-Life-Dashboard)
- Indisponível

## Stack utilizada
- ✅[Bootstrap CSS](https://getbootstrap.com/)
- ✅[Plugin dataTables](https://datatables.net/)
- ✅[Biblioteca Charts.js](https://www.chartjs.org/docs/latest/getting-started/)
- ✅[API de previsão do tempo Open-Meteo](https://open-meteo.com/)
- ✅[API TMDB](https://api.themoviedb.org/)
- ✅[API do MyAnimelist](https://myanimelist.net/apiconfig/references/api/v2#operation/anime_get) | [MyAnimeList authorization](https://myanimelist.net/apiconfig/references/authorization)

## Funcionalidades
### ✅ Agenda de Compromissos
- [x] Permite adicionar, editar ou excluir compromissos em uma agenda, definido data/hora, descrição e tipo de compromisso.
- [x] No página da agenda é possível visualizar os próximos compromissos, assim como um gráfico dos compromissos por tipo. 
- [x] Permite adicionar, editar ou excluir categorias, tipos e status da agenda.
- [x] Visualização de calendário na página inicial.
- [x] Compromissos com recorrência são automaticamente atualizados para o próximo mês ou ano.
- [x] Permite associar contatos a um compromisso.
- [ ] Exibe feriados conforme região configurada; 

### ✅ Contatos 
- [x] Permite adicionar, editar ou excluir um contato.
- [x] Permite vincular o contato num compromisso da agenda.
- [x] Permite exportar e importar contatos nos formatos: csv, json e vCard.

### ✅ Central de Estudos
- [x] Permite adicionar, editar ou excluir um curso.
- [x] Permite adicionar, editar ou excluir plataforma, área e status do curso.
- [x] Exibe gráficos com estatísticas dos estudos.

### ✅ Controle de Tarefas
- [x] Permite adicionar, editar ou excluir uma tarefa.
- [x] Permitir marcar tarefa como feita.
- [x] Visualização de tarefas na dashboard inicial.
- [x] Permite criar grupo de tarefas.

### ✅ Controle Financeiro
- [x] Permite adicionar, editar ou excluir uma transação financeira.
- [x] Permite adicionar, editar ou excluir uma conta.
- [x] Permite adicionar, editar ou excluir categorias, tipos da transação.
- [x] Transações com recorrência são automaticamente atualizados para o próximo mês ou ano.
- [x] Saldo da conta é atualizado automaticamente ao inserir uma transação positiva ou negativa.
- [x] Visualização do resumo do saldo das contas e gráfico por categoria no dashboard financeiro.
- [x] Exibe gráficos com estatísticas financeiras.

### ✅ Controle de Filmes, Séries, Animes
- [x] Permite adicionar, editar ou excluir um título sendo filme, série, documentário, shows, reallity ou desenho.
- [x] Permite adicionar, editar ou excluir status, tipos e plataforma do título.
- [x] Permite puxar dados das integrações do TMDB e MyAnimelist (MAL).
- [x] Exibe gráficos com estatísticas no página de catalogo.
- [x] Exibe titulo que estão sendo assistidos atualmente no página inicial.
- [x] Permitir adicionar, editar e remover um anime e enviar alterações ao MAL.

### ✅ Cuidados Pessoais
- [x] Visão geral de cuidados pessaois.
- [x] Permite cadastrar e monitorar hábitos, sono, peso e ciclo mestrual.
- [x] Permite cadastrar cronograma semanal de treinos.
- [x] Permite realizar controle de medicamentos;
- [x] Permite registras os exercícios e as refeições do dia e contar as calorias.

### ✅ Previsão do Tempo
- [x] Exibe a previsão do tempo dos último 7 dias com a do dia em destaque na página inicial.
- [x] Atualiza previsão do tempo automaticamente conforme definido nas configurações do sistema.

### ✅ Contador de água
- [x] Permite contar quanto copos de água bebeu no dia atual, que reiniciar ao fechar a aplicação.

### ✅ Contagem Regressiva Personalizável
- [x] Permite definir apenas uma contagem regressiva definindo data e descrição.

### ✅ Relógio
- [x] Exibe um relógio na página inicial que simula o sistema solar.

### ✅ Pomodoro
- [x] Gerencie o tempo de suas tarefas ou estudo com um pomodoro.

### ✅ Diário
- [x] Permitir escreve texto sobre acontecimentos do seu dia informando data do ocorrido, título, etiquetas, como um blog privado.

### ✅ Neste Dia
- [x] Relembre títulos do catalogo, aniversário, cursos, agendamentos e outros.

## Rodando localmente
Clone o projeto e entre no diretório

`git clone <link_do_projeto>`
`cd life-dashboard`

### Instale as dependências
 `npm install`
