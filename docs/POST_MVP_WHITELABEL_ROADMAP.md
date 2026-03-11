# Post-MVP White Label Roadmap

## Status

Planejado em 7 de março de 2026, após a conclusão do MVP greenfield.

## 1. Direção da próxima fase

O produto sai do estágio de `MVP operacional` e entra no estágio de
`plataforma white label para múltiplas organizações`, com foco principal em:
- equipes de mídia de igrejas;
- operação de voluntários e líderes por evento;
- escalas, confirmação, operação e leitura gerencial;
- configuração por organização sem fork de código.

Em vez de virar um sistema genérico demais, a recomendação é:
- manter o coração do produto centrado em igreja e equipe de mídia;
- abrir flexibilidade por configuração;
- evitar customizações específicas por cliente;
- tratar white label como plataforma multi-tenant, não como coleção de projetos paralelos.

## 2. Tese de produto

O MVP já provou o fluxo central:
- planejar;
- escalar;
- confirmar;
- operar;
- analisar.

A fase pós-MVP deve amadurecer isso para responder a cinco perguntas:
- como uma igreja diferente entra no produto sem depender do time técnico?
- como o mesmo código serve igrejas com operação diferente?
- como o sistema deixa de ser local e vira ambiente de produção real?
- como a plataforma acompanha mais de uma organização com isolamento seguro?
- como o produto vira solução recorrente e vendável, não só um app funcional?

## 3. Princípios da fase white label

- uma base de código;
- múltiplas organizações isoladas por tenant;
- personalização por configuração, não por branch;
- foco em casos reais de mídia de igreja antes de abrir demais para outros segmentos;
- design system e branding por tenant;
- workflows configuráveis, mas com limites claros;
- integrações e automações entram como camadas, não como dependência do núcleo.

## 4. O que muda no produto

### Continua igual

- o fluxo central do domínio;
- módulos principais já validados;
- lógica de escala por evento;
- confirmação por alocação;
- hub operacional;
- insights e auditoria;
- arquitetura modular do app.

### Passa a existir

- organizações;
- usuários por organização;
- branding por organização;
- templates de evento;
- catálogos configuráveis de equipes;
- preferências e terminologia por tenant;
- autenticação real;
- base de dados de produção;
- notificações;
- camadas de operação comercial e governança.

## 5. Modelo white label recomendado

White label aqui deve significar:
- logo;
- nome do produto por tenant;
- cores e identidade;
- domínio próprio ou subdomínio;
- vocabulário configurável;
- módulos ativáveis;
- templates de evento e equipe;
- regras leves de workflow por configuração.

White label aqui não deve significar:
- regra de negócio diferente escrita no código para cada cliente;
- layout exclusivo por organização;
- banco isolado por cliente sem necessidade;
- forks;
- exceções manuais crescendo sem governança.

## 6. Roadmap pós-MVP

## Release 1. Production Core and Tenancy

Janela sugerida:
- `3 sprints`
- `6 semanas`

Objetivo:
- transformar o MVP local em uma base de produção multi-organização.

Escopo:
- migrar de `node:sqlite` local para banco de produção com migrações;
- introduzir entidade `organization` e isolamento por tenant;
- autenticação real por ambiente;
- usuários, memberships e papéis por organização;
- storage de assets em ambiente real;
- seeds e bootstrap por tenant;
- observabilidade, logs e backups;
- ambientes `dev`, `staging` e `production`.

Checkpoint:
- duas organizações diferentes operando no mesmo código, sem mistura de dados.

Critério de saída:
- tenancy validado;
- auth real funcionando;
- deploy em ambiente estável;
- auditoria preservada por tenant.

## Release 2. White Label Engine

Janela sugerida:
- `2 sprints`
- `4 semanas`

Objetivo:
- tornar o produto configurável por organização sem mexer no código.

Escopo:
- branding por tenant;
- temas e tokens por organização;
- logo, nome e favicon;
- terminologia configurável;
- configuração de módulos visíveis;
- templates de evento;
- configuração de tipos de evento;
- presets de equipes por evento;
- preferências de calendário, checklist e operação.

Checkpoint:
- onboarding de uma nova igreja por painel de configuração, sem intervenção de desenvolvimento.

Critério de saída:
- tenant novo pode subir com identidade própria;
- eventos podem nascer de templates;
- a UI responde ao branding do tenant de forma segura.

## Release 3. Church Media Accelerator

Janela sugerida:
- `2 sprints`
- `4 semanas`

Objetivo:
- aprofundar o produto no caso de uso principal: equipes de mídia de igrejas.

Escopo:
- templates para `culto`, `ensaio`, `conferência`, `evento especial`, `gravação`, `casamento`, `retiro`;
- equipes padrão de mídia por perfil de igreja;
- disponibilidade recorrente por membro;
- escalas recorrentes para cultos fixos;
- banco de funções por equipe;
- presets de assets por tipo de evento;
- presets de checklist por tipo de evento;
- onboarding de voluntários;
- trilha de formação e shadowing.

Checkpoint:
- uma igreja consegue operar o mês inteiro com eventos recorrentes sem recriar tudo manualmente.

Critério de saída:
- setup mais rápido;
- menos esforço de escala;
- melhor aderência ao contexto real da mídia de igreja.

## Release 4. Communication and Automation

Janela sugerida:
- `2 sprints`
- `4 semanas`

Objetivo:
- reduzir atrito operacional com comunicação automatizada.

Escopo:
- convites por email;
- lembretes automáticos;
- cobrança de confirmação;
- digest para coordenação;
- notificações de gap aberto;
- janela de escalonamento quando alguém recusa;
- histórico de comunicação;
- fila de jobs para automações;
- preferências de notificação por usuário.

Checkpoint:
- o coordenador para de depender de follow-up manual para cada escala publicada.

Critério de saída:
- confirmação mais rápida;
- menos pendências abertas;
- coordenação ganha leitura sem perseguir todo mundo manualmente.

## Release 5. Operations, Reporting and Commercial Readiness

Janela sugerida:
- `1 a 2 sprints`
- `2 a 4 semanas`

Objetivo:
- preparar o produto para escala real de uso e comercialização.

Escopo:
- dashboard executivo por organização;
- exportações;
- relatórios por período, equipe e membro;
- health score do tenant;
- painéis de admin global;
- feature flags;
- trilha de billing e plano, se necessário;
- webhooks e API base;
- documentação de onboarding do cliente;
- playbook de implantação.

Checkpoint:
- produto pronto para entrar em beta fechado com mais de uma igreja.

Critério de saída:
- operação interna de implantação organizada;
- dados exportáveis;
- governança mínima para crescer sem caos.

## 7. Ordem recomendada de execução

1. `Production Core and Tenancy`
2. `White Label Engine`
3. `Church Media Accelerator`
4. `Communication and Automation`
5. `Commercial Readiness`

Motivo:
- sem tenancy e auth real, white label ainda é superficial;
- sem camada de configuração, cada cliente vira projeto;
- sem profundidade no caso de uso de igreja, o produto perde foco;
- sem automação, a coordenação continua carregando o sistema nas costas;
- sem readiness comercial, a expansão fica artesanal.

## 8. Streams paralelos da squad

### Stream A. Plataforma

- banco de produção;
- migrações;
- tenancy;
- auth;
- storage;
- observabilidade;
- backup;
- filas.

### Stream B. Produto core

- templates;
- configuração de tenant;
- operação recorrente;
- automações;
- relatórios.

### Stream C. Design system e experiência

- temas por tenant;
- bibliotecas de componentes configuráveis;
- setup flow da organização;
- consistency QA;
- refinamento mobile.

### Stream D. Descoberta com igrejas

- entrevistas;
- validação de templates;
- validação de linguagem;
- desenho de onboarding;
- critérios de valor percebido.

## 9. Squad recomendada para a fase pós-MVP

- `Product Owner`
- `Tech Lead`
- `Frontend / Design Systems Engineer`
- `2 Full Stack Engineers`
- `Product Designer`
- `QA Engineer`
- `DevOps / Platform` parcial
- `Product Ops / Customer Success` parcial para onboarding e discovery

## 10. KPIs da próxima fase

- tempo para ativar nova organização;
- tempo para publicar primeira escala;
- taxa média de confirmação;
- tempo médio até fechamento de gaps;
- número de eventos configurados via template;
- percentual de operação recorrente sem recriação manual;
- retenção de uso por coordenação;
- saúde das equipes por tenant.

## 11. O que não priorizar agora

- marketplace aberto de integrações;
- automação avançada por IA antes de maturar a plataforma;
- editor visual sem limites para cada cliente;
- customizações profundas por contrato;
- billing complexo antes de validar expansão real com tenants pilotos;
- abertura agressiva para segmentos fora do contexto de igreja.

## 12. Riscos principais da fase

- abrir demais a configuração e perder consistência;
- confundir white label com software sob encomenda;
- migrar para multi-tenant sem reforçar governança de dados;
- começar automação antes da base de produção estar sólida;
- tentar atender qualquer tipo de evento cedo demais.

## 13. Estratégia de go-to-market do produto

A recomendação é evoluir por camadas:
- `Piloto 1`: igreja única com operação completa;
- `Piloto 2`: igreja multi-equipe ou multi-campus;
- `Piloto 3`: segunda igreja com branding diferente e setup por tenant;
- `Beta fechado`: 3 a 5 organizações usando o mesmo core.

## 14. Meta de maturidade da próxima fase

Ao final dessa fase, o produto deve deixar de ser:
- um MVP robusto local;

e passar a ser:
- uma plataforma SaaS operacional multi-organização;
- configurável;
- com identidade por tenant;
- pronta para pilotos reais;
- especializada em mídia de igreja, mas flexível o suficiente para crescer.

## 15. Resumo executivo

O próximo passo não é adicionar features aleatórias. O próximo passo é transformar
o que já funciona em uma plataforma white label de produção, mantendo o foco onde o
produto é mais forte: organização de equipes de mídia de igrejas.

Se a execução seguir a ordem proposta, a evolução pós-MVP tende a formar:
- um núcleo multi-tenant sólido;
- uma camada de configuração segura;
- um acelerador real para operações recorrentes de igreja;
- uma base pronta para expansão comercial com menos retrabalho.
