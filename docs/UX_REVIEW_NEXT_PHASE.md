# UX Review - Proxima Fase

Data: 7 de marco de 2026

## Resumo executivo

A aplicacao nao esta com problema principal de layout quebrado horizontalmente em mobile. O problema dominante e de arquitetura de experiencia:

- a navegacao e desktop-first;
- a home mistura leitura gerencial, contexto de produto e operacao pessoal;
- as telas de dominio empilham resumo, analise, CRUD e detalhe no mesmo fluxo;
- o usuario member nao pousa em uma tela centrada em `meu proximo evento`.

Em viewport de `390px`, a interface nao apresentou overflow horizontal relevante, mas apresentou densidade excessiva:

- `/workspace`: `5659px` de altura
- `/workspace/eventos`: `18496px` de altura
- `/workspace/operacao`: `6088px` de altura
- `/workspace/membros`: `21136px` de altura

Conclusao: a proxima fase deve ser uma refatoracao de UX e IA, nao apenas ajustes cosmeticos.

## Execucao realizada

Depois desta revisao, a estrutura adaptativa foi implementada com base no documento:

- `docs/ADAPTIVE_PRODUCT_STRUCTURE.md`

O produto agora segue a direcao:

- `desktop`: sidebar persistente e leitura paralela;
- `mobile`: top bar compacta, bottom navigation para destinos principais e drawer para destinos secundarios;
- home por papel com foco em acao imediata;
- modulos densos quebrados em visoes locais no mobile, em vez de um unico scroll infinito.

### Melhorias ja aplicadas

- shell mobile refeito com `bottom navigation + drawer`;
- dashboard refeito como `Hoje`, com leitura diferente para `member` e `coordinator/admin`;
- `Eventos` compactado no mobile com detalhes progressivos;
- `Membros` dividido no mobile em `Resumo`, `Pessoas` e `Equipes`;
- cards de membros e equipes com informacoes secundarias em expansao progressiva.

### Medicoes apos a refatoracao

Em viewport de `390px`:

- `/workspace`: `4138px`
- `/workspace/membros`: `1980px`
- `/workspace/membros?view=roster`: `10224px`
- `/workspace/membros?view=teams`: `7283px`
- `/workspace/eventos`: `4881px`
- `/workspace/operacao`: `4773px`

### Leitura atual

Os modulos continuam naturalmente extensos quando o usuario entra em uma visao dedicada de lista completa, como `Pessoas`. Isso e aceitavel porque a navegacao local agora permite:

- entrar primeiro por uma visao curta;
- aprofundar so no contexto desejado;
- evitar que a primeira experiencia mobile dependa de scroll massivo.

O proximo refinamento, se necessario, passa a ser de densidade de listas e nao mais de arquitetura global.

## Execucao realizada - rodada 2

Uma segunda rodada foi aplicada para reduzir ainda mais a densidade em `Pessoas` e `Eventos`.

### O que mudou

- `Membros > Pessoas` saiu de cards completos empilhados para um fluxo de `lista > perfil em foco`;
- `Eventos` passou a ter visoes moveis separadas para `Agenda` e `Radar`;
- a agenda agora abre um evento em foco e mantem os demais como lista compacta;
- o radar agora separa leitura de risco da leitura de agenda;
- no mobile, a experiencia deixa de tentar reproduzir o desktop inteiro dentro da mesma pagina.

### Medicoes apos a rodada 2

Em viewport de `390px`:

- `/workspace/eventos`: `2711px`
- `/workspace/eventos?view=radar&event=culto-domingo-12-abr`: `2052px`
- `/workspace/membros?view=roster`: `4266px`

Comparativo importante:

- `Eventos` ja esteve em `18496px`
- `Membros` ja esteve em `21136px`

### Leitura atual

Neste ponto, a estrutura base de mobile ficou correta:

- entrada curta;
- navegacao global visivel;
- navegacao local para modulos densos;
- foco em um item por vez quando o contexto exige detalhe.

Os refinamentos seguintes, se existirem, devem atacar:

- velocidade de busca e filtragem;
- densidade das listas em datasets maiores;
- acao rapida sem abrir detalhe completo.

## Execucao realizada - rodada 3

Uma terceira rodada foi aplicada para resolver justamente esse proximo foco.

### O que mudou

- `Membros > Pessoas` agora tem busca por URL, filtros rapidos e acoes diretas de `ligar` e `e-mail`;
- os filtros avancados de pessoas foram recolhidos no mobile para nao competir com a leitura principal;
- `Eventos` agora tem busca por URL, filtros rapidos (`meus`, `atencao`, `publicados`) e atalho direto para `abrir hub` e `responder`;
- a busca e os filtros preservam estado na navegacao principal do modulo.

### Medicoes apos a rodada 3

Em viewport de `390px`:

- `/workspace/membros?view=roster&q=ana`: `2260px`
- `/workspace/eventos?q=noite`: `2284px`
- `/workspace/eventos?quick=mine`: `2810px`

### Leitura atual

Neste ponto, a experiencia mobile ja atende melhor o uso real:

- encontrar rapido;
- filtrar sem abrir telas pesadas;
- agir sem depender sempre do detalhe completo.

O proximo refinamento, se vier, passa a ser mais sobre produtividade:

- busca mais inteligente;
- filtros salvos;
- bulk actions e automacoes pontuais para coordenacao.

## Execucao realizada - rodada 4

Uma quarta rodada foi aplicada para fechar esse foco de produtividade no mobile sem voltar a alongar a interface.

### O que mudou

- a busca de `Membros` ficou mais inteligente, considerando nome, funcao, equipe, nota, foco de treinamento e competencias;
- a busca de `Eventos` passou a considerar titulo, local, tipo, status, highlights, notas e foco operacional;
- `Membros` ganhou atalhos salvos para `Meu perfil`, `Disponiveis`, `Prontos`, `Ramp-up` e `Atencao`;
- `Eventos` ganhou atalhos salvos para `Minha agenda`, `Responder`, `Radar critico`, `Publicados` e `Gestao`;
- `Eventos` agora tem filtro rapido `Responder` para destacar apenas pendencias pessoais;
- coordenadores passaram a ter bulk actions moveis para enfileirar lembretes e gerar digests sem sair do contexto do radar.

### Validacao funcional da rodada 4

Foi validado em navegador real:

- login com perfil `coordinator`;
- abertura de `Eventos` em mobile com atalhos salvos e filtros rapidos;
- execucao do bulk action `Gerar digests`;
- redirecionamento com feedback de sucesso em `feedback=bulk-digests-queued`.

### Leitura atual

Neste ponto, a experiencia mobile deixa de ser apenas navegavel e passa a ser produtiva:

- encontrar com menos tentativas;
- reabrir recortes frequentes sem remontar filtros;
- agir em lote quando a coordenacao precisa reagir rapido.

O proximo refinamento, se vier, nao e mais estrutural. Passa a ser de eficiencia operacional avancada:

- filtros realmente persistidos por usuario;
- automacoes e presets de coordenacao;
- produtividade por lote em mais dominios.

## Execucao realizada - rodada 5

Uma quinta rodada foi aplicada para transformar essa produtividade em algo persistido e reaproveitavel entre sessoes.

### O que mudou

- `Eventos` e `Membros` agora suportam visoes persistidas por usuario no servidor;
- o usuario pode salvar a visao atual como atalho e tambem defini-la como padrao ao abrir o modulo sem filtros;
- o modulo `Membros` ganhou acoes em lote para follow-up de perfis criticos e solicitacao de export do roster filtrado;
- os atalhos customizados ficam visiveis no proprio modulo e podem ser removidos sem sair do fluxo.

### Validacao funcional da rodada 5

Foi validado em navegador real:

- definicao de `Eventos > Radar + Responder` como visao padrao;
- reabertura de `/workspace/eventos` redirecionando automaticamente para a visao persistida;
- enfileiramento de follow-ups em lote no modulo `Membros`;
- solicitacao de export do roster filtrado no modulo `Membros`;
- criacao de atalho customizado `Roster critico` em `Membros`.

### Leitura atual

Neste ponto, o produto nao depende mais apenas de navegacao eficiente. Ele passa a reaproveitar contexto de trabalho:

- cada usuario pode retomar o recorte que mais usa;
- coordenacao ganha lote util em mais de um modulo;
- mobile e web passam a compartilhar a mesma memoria operacional.

O proximo refinamento, se vier, entra em uma camada ainda mais alta:

- automacoes recorrentes por preset;
- filas segmentadas por canal;
- prescricao de acoes por risco e por papel.

## Achados principais

### 1. Shell mobile empilha toda a barra lateral acima do conteudo

O shell atual coloca branding, sessao, troca de organizacao, navegacao completa, card de plataforma e logout antes do conteudo principal.

Impacto:

- a primeira dobra mobile gasta espaco com chrome em vez de decisao;
- o usuario precisa atravessar informacao institucional antes de ver evento, escala ou confirmacao;
- a home perde valor como ponto de chegada rapido.

### 2. Dashboard nao e orientado ao papel do usuario

A home atual mistura:

- metricas gerenciais;
- foco de sprint;
- radar humano;
- perfil pessoal;
- cobertura de equipes.

Isso funciona como vitrine de produto, mas nao como centro operacional diario. Para `member`, a pergunta principal e:

- qual e meu proximo evento?
- estou escalado?
- preciso confirmar algo?
- onde vejo materiais e horario?

Para `coordinator`, a pergunta principal e:

- qual evento pede acao agora?
- onde ha gap, pendencia ou recusa?
- qual equipe esta em risco?

### 3. Eventos e Membros concentram leitura e CRUD no mesmo fluxo

As telas colocam formularios de criacao no topo e listagens detalhadas abaixo. Em mobile isso transforma cada modulo em uma pagina muito longa, com duas consequencias:

- quem quer apenas consultar precisa atravessar formularios;
- quem quer cadastrar precisa competir com muito contexto analitico.

### 4. Operacao ainda esta desenhada como pagina de consulta longa

A tela de operacao ja concentra bem o dominio, mas em mobile ainda funciona mais como dossie do evento do que como centro de acao.

Para `member`, a prioridade deveria ser:

- resumo do evento;
- hora e local;
- funcao na escala;
- botao de confirmar/recusar;
- materiais essenciais.

Para `coordinator`, a prioridade deveria ser:

- status do evento;
- pendencias de resposta;
- gaps por equipe;
- checklist e materiais;
- escala completa.

### 5. O produto ainda carrega linguagem de projeto interno

Termos como `Sprint Focus`, `Mono visual layer`, `Workspace status` e textos longos de plataforma enfraquecem a sensacao de produto pronto.

Impacto:

- aumenta ruido sem ajudar decisao;
- transmite mais contexto de construcao do que contexto de uso.

### 6. Existe um bug de resiliencia no shell

Foi observado no navegador um erro client-side quando `session.organization` ficou inconsistente:

- `TypeError: Cannot read properties of undefined (reading 'settings')`

Isso nao e o problema central de UX, mas precisa ser corrigido na proxima fase porque torna a navegacao fragil.

## Direcao recomendada

### Norte do produto

Trocar o centro da experiencia de:

- `plataforma de modulos`

para:

- `minha agenda operacional`

### Nova hierarquia de entrada

#### Para member

Home centrada em:

- proximo evento
- minha equipe / minha funcao
- status de confirmacao
- horario e local
- materiais essenciais
- CTA unico: `Confirmar presenca` ou `Abrir detalhes`

#### Para coordinator

Home centrada em:

- proximos eventos
- pendencias criticas
- gaps por equipe
- confirmacoes abertas
- CTA principal: `Tratar pendencias`

#### Para admin

Home centrada em:

- saude do tenant
- jobs
- auditoria
- configuracoes

## Possibilidades de abordagem

### Opcao A - Home unica, adaptada por papel

Uma mesma rota `/workspace`, mas com layout e blocos diferentes por papel.

Vantagens:

- menor esforco de implementacao;
- reaproveita estrutura existente;
- reduz ruido rapidamente.

Risco:

- pode manter a IA atual apenas maquiada se a separacao nao for radical.

### Opcao B - Home operacional em duas camadas

Primeira camada:

- `Hoje`
- proximo evento
- minhas confirmacoes
- alertas

Segunda camada:

- modulos completos de eventos, membros, operacao, insights

Vantagens:

- cria um ponto de entrada muito mais claro;
- favorece mobile;
- preserva profundidade para coordenação.

Risco:

- exige redesenho maior do dashboard e do shell.

### Opcao C - Navegacao por contexto, nao por modulo

Trocar a IA principal para:

- Inicio
- Agenda
- Minhas escalas
- Equipes
- Operacao
- Mais

E deixar `Admin`, `Insights`, `Organizacao` dentro de segundo nivel.

Vantagens:

- muito melhor para mobile;
- aproxima a linguagem do uso real.

Risco:

- implica mudanca maior de navegacao e convencoes do sistema.

### Opcao D - Calendario como centro do produto

Tela inicial com:

- calendario/linha do tempo
- cards dos proximos eventos
- destaque do evento do usuario
- confirmacoes em espera

Vantagens:

- forte aderencia ao caso de uso de igreja;
- melhora leitura semanal.

Risco:

- se exagerar no calendario, pode esconder tarefas imediatas.

## Recomendacao

A melhor combinacao para a proxima fase e:

- `Opcao B` como estrutura geral
- com elementos de `Opcao C` na navegacao mobile
- e um bloco de agenda inspirado na `Opcao D`

Em termos práticos:

1. criar uma nova home chamada `Inicio` ou `Hoje`;
2. transformar o shell mobile em top bar + drawer ou bottom navigation;
3. mover CRUD pesado para paginas secundarias, drawer ou sheets;
4. deixar `Eventos`, `Membros` e `Operacao` mais enxutos e orientados por tarefa;
5. adaptar a home por papel.

## Squad recomendada para a refatoracao

- Product Designer com foco em fluxos operacionais
- UX Writer para simplificar linguagem e rotulos
- Frontend Lead para IA e responsividade
- Frontend Engineer para componentes e navegacao mobile
- Product Strategist para definir experiencia por papel
- QA focado em mobile e regressao funcional

## Backlog sugerido da proxima fase

### Bloco 1 - Discovery e arquitetura de UX

- mapear jornadas por papel: member, coordinator, admin
- definir nova IA
- definir home mobile-first
- remover linguagem interna de projeto

### Bloco 2 - Shell e navegacao

- trocar sidebar mobile por drawer ou bottom nav
- criar top bar compacta
- reorganizar itens principais e secundarios

### Bloco 3 - Nova home

- `Proximo evento`
- `Minha escala`
- `Confirmacoes pendentes`
- `Informacoes do evento`
- `Alertas de coordenacao`

### Bloco 4 - Simplificacao de modulos

- separar leitura de CRUD
- mover formularios pesados para interacoes progressivas
- reduzir altura de paginas

### Bloco 5 - Hardening mobile

- validar `390px`, `430px`, `768px`
- revisar sticky areas, espacamentos, targets e CTA
- corrigir resiliencia do shell em sessao inconsistente

## Execucao realizada - rodada 6

Uma sexta rodada foi aplicada para fechar o foco seguinte com automacao operacional e prescricao por papel dentro da propria home.

### O que mudou

- o dashboard passou a funcionar como centro de comando, nao apenas como resumo institucional;
- foram criadas recomendacoes por risco e por papel, com CTA direto para a acao mais relevante daquele contexto;
- `coordinator` e `admin` agora recebem prescricao automatica para lembretes, digests e follow-ups;
- `member` agora recebe recomendacoes centradas em `meu proximo evento`, `minha confirmacao` e disponibilidade;
- a plataforma ganhou `playbooks` persistidos por usuario, com presets executaveis a partir de recortes salvos de `Eventos` e `Membros`;
- a home ganhou pulso de fila e ultimos sinais para perfis com permissao administrativa;
- acoes de processamento de fila passaram a funcionar tambem a partir do dashboard, sem obrigar navegacao ate `Admin`.

### Validacao funcional da rodada 6

Foi validado em navegador real:

- abertura do dashboard com secoes `Recomendado agora` e `Playbooks`;
- criacao de um playbook de lembretes a partir do dashboard;
- execucao de recomendacao de risco com feedback de sucesso em `feedback=automation-ran`;
- preservacao do playbook salvo para reaproveitamento no mesmo contexto;
- exibicao do pulso da fila para perfis com acesso administrativo.

Estado atual da base validada:

- `1` automation preset salvo
- `7` jobs de `assignment_reminder`
- `4` jobs de `digest`
- `4` jobs de `followup`
- `2` exports enfileirados

### Leitura atual

Neste ponto, a UX deixa de ser apenas navegavel e produtiva. Ela passa a ser assistida:

- o sistema sugere o proximo passo conforme risco e papel;
- coordenacao consegue reutilizar playbooks em vez de reconstruir filtros;
- o dashboard passa a concentrar leitura, decisao e disparo operacional.

O proximo refinamento, se vier, ja entra em outro patamar:

- automacoes recorrentes reais;
- orquestracao por agenda e canal;
- priorizacao ainda mais forte por SLA operacional e recorrencia.
