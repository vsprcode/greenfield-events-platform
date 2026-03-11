# Sprint 0 and Sprint 1 Backlog

## Sprint 0

### Objetivo
Preparar a base do produto para que a Sprint 1 comece com escopo fechado, decisões técnicas claras e fluxo de trabalho estável.

### Entregas
- PRD greenfield consolidada;
- arquitetura foundation;
- scaffold do projeto;
- convenções de engenharia;
- backlog refinado de Sprint 1;
- landing de foundation para acompanhamento do projeto.

### Histórias

#### ST0-01
Como time de produto, queremos consolidar a visão do MVP para evitar expansão de escopo prematura.

Critérios de aceite:
- visão, pilares e escopo MVP documentados;
- pós-MVP separado do MVP.

#### ST0-02
Como time técnico, queremos definir a stack e arquitetura-base para evitar rework estrutural.

Critérios de aceite:
- stack documentada;
- módulos alvo definidos;
- scripts de qualidade mínimos configurados.

#### ST0-03
Como squad, queremos um app shell inicial para concentrar progresso e direção da entrega.

Critérios de aceite:
- aplicação sobe localmente;
- home page reflete visão, sprint e roadmap.

#### ST0-04
Como delivery, queremos backlog operacional das próximas etapas para iniciar Sprint 1 sem bloqueio.

Critérios de aceite:
- Sprint 1 quebrada em histórias e checkpoints.

## Sprint 1

### Objetivo
Entregar o esqueleto funcional do produto com autenticação, papéis, layout base e foundation de engenharia pronta para escalar.

### Checkpoint formal
30 de março de 2026

### Histórias planejadas

#### ST1-01. App shell e navegação
- layout principal;
- header, sidebar e áreas de conteúdo;
- estados básicos de carregamento e erro.

#### ST1-02. Autenticação
- login;
- logout;
- sessão persistida;
- proteção básica de rotas.

#### ST1-03. Papéis e permissões
- papéis `admin`, `coordinator`, `member`;
- guards de acesso;
- matriz inicial de permissões.

#### ST1-04. Design foundation
- tokens visuais;
- componentes base;
- padrões de formulário e feedback.

#### ST1-05. Qualidade e entrega
- pipeline local de `lint` e `typecheck`;
- checklist mínimo de Definition of Done;
- staging preparado.

## Riscos da Sprint 1

- entrar cedo em detalhes de domínio antes de fechar auth e layout;
- discutir integrações externas antes de consolidar a base;
- misturar decisões de design system com regras de negócio.
