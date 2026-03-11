# PRD Greenfield: Plataforma de Gestão de Eventos e Escalas

## 1. Visão do Produto

### Proposta
Criar uma nova aplicação inspirada na ideia da solução atual, mas desenvolvida do zero, sem herdar conexões, banco, credenciais, integrações legadas ou decisões estruturais frágeis.

### Objetivo central
Entregar uma plataforma moderna para planejar eventos, montar escalas, confirmar presença, centralizar materiais operacionais e acompanhar indicadores de execução, com uma experiência simples para o usuário e uma base técnica limpa para evolução futura.

### Princípio de construção
Este produto será tratado como **greenfield**.

Isso significa:
- novo código-base;
- nova modelagem de dados;
- nova estratégia de autenticação;
- novas integrações configuradas por ambiente;
- nenhuma dependência de Firebase, Firestore, Supabase existente ou `localStorage` como fonte oficial;
- nenhuma chave hardcoded no frontend.

## 2. Nova Leitura do Produto

A aplicação atual é funcional em intenção, mas organiza a experiência por módulos dispersos. A nova versão deve organizar o trabalho pelo ciclo real da operação.

### Como a nova aplicação deve funcionar melhor

#### Pilar 1. Planejar
O coordenador cria o evento, define data, tipo, necessidade operacional e quantidade de pessoas por função.

#### Pilar 2. Escalar
A plataforma mostra quem está apto, disponível e já alocado, ajudando a montar a escala com menos conflito e menos trabalho manual.

#### Pilar 3. Confirmar
Cada membro recebe sua alocação e confirma presença em um fluxo simples, sem navegar por várias telas.

#### Pilar 4. Operar
No dia do evento, a equipe acessa um pacote operacional enxuto: links, roteiro, letras, referências e observações do evento.

#### Pilar 5. Analisar
Após o evento, a liderança acompanha presença, taxa de confirmação, cobertura por equipe, carga por membro e gargalos operacionais.

### Mudança de lógica do produto
A aplicação deixa de ser apenas um “cadastro com telas” e passa a ser um sistema orientado a operação.

## 3. Problema de Negócio

Hoje, a gestão da equipe de mídia tende a sofrer com:
- escalas montadas manualmente;
- dificuldade para saber quem pode servir em cada equipe;
- pouca visibilidade de conflitos de agenda;
- confirmação de presença descentralizada;
- conteúdo operacional espalhado;
- baixa rastreabilidade administrativa;
- relatórios fracos ou inexistentes.

## 4. Objetivos do Produto

### Objetivo principal
Reduzir o esforço operacional da liderança e aumentar a previsibilidade da execução dos eventos.

### Objetivos secundários
- reduzir retrabalho na montagem de escalas;
- dar clareza de papéis e permissões;
- simplificar a confirmação de presença;
- centralizar materiais operacionais por evento;
- tornar dados consultáveis para gestão;
- permitir evolução técnica sem reescrever o sistema novamente.

## 5. Perfis de Usuário

### Administrador
Responsável por governança, usuários, permissões, configuração e visão global.

### Coordenador
Responsável pela operação do evento, montagem da escala, acompanhamento de confirmação e execução.

### Membro
Responsável por manter seu perfil atualizado, informar disponibilidade, receber escala e confirmar presença.

## 6. Princípios de Produto

- Simples para o membro.
- Rápido para o coordenador.
- Auditável para o administrador.
- Modular para o time técnico.
- Sem acoplamento a fornecedor no frontend.
- Dados sempre em fonte única oficial.

## 7. Escopo da Nova Versão

### MVP
- autenticação e gestão de acesso;
- cadastro de membros;
- catálogo de equipes;
- agenda de eventos;
- montagem de escala por evento;
- confirmação de presença;
- pacote operacional do evento;
- dashboard com indicadores principais;
- administração básica;
- trilha de auditoria mínima.

### Pós-MVP
- templates de evento;
- disponibilidade antecipada do membro;
- notificações automáticas;
- checklist operacional por equipe;
- exportações avançadas;
- histórico analítico;
- automações e integrações externas.

## 8. O Que Será Melhorado em Relação à Aplicação Atual

### Produto
- navegação mais orientada a fluxo e menos fragmentada;
- redução de telas redundantes;
- confirmação de presença ligada diretamente à alocação;
- operação organizada por evento, não por páginas isoladas;
- visão gerencial construída sobre dados reais e consistentes.

### Engenharia
- nova base sem legado misturado;
- arquitetura modular monolítica, sem complexidade desnecessária;
- separação clara entre domínio, aplicação, infraestrutura e interface;
- modelagem relacional em vez de blobs JSON para partes críticas;
- validação tipada de ponta a ponta;
- fonte única de dados;
- menos lógica acoplada em componentes React.

## 9. Estrutura Funcional Recomendada

### 9.1 Dashboard
Mostra:
- próximos eventos;
- eventos sem escala completa;
- confirmações pendentes;
- membros mais alocados;
- alertas operacionais.

### 9.2 Eventos
Permite:
- criar e editar evento;
- definir data, horário, local e observações;
- definir necessidade por equipe;
- montar escala;
- visualizar status de cobertura;
- publicar escala.

### 9.3 Pessoas
Permite:
- cadastrar membro;
- vincular membro a equipes;
- registrar competências;
- definir status ativo/inativo;
- visualizar carga de participação.

### 9.4 Escalas
Visão operacional para:
- listar eventos com status;
- identificar conflitos;
- ver pendências de confirmação;
- reatribuir membros rapidamente.

### 9.5 Operação
Cada evento terá um hub com:
- roteiro;
- links úteis;
- letras;
- referências;
- observações por equipe;
- checklist de execução.

### 9.6 Insights
Mostra:
- taxa de confirmação;
- taxa de cobertura por equipe;
- participação por membro;
- sobrecarga de pessoas;
- evolução mensal.

### 9.7 Administração
Permite:
- gerenciar usuários;
- papéis e permissões;
- catálogo de equipes;
- templates;
- logs;
- configurações gerais.

## 10. Modelagem de Dados Recomendada

A principal melhoria estrutural será trocar estruturas frágeis por entidades relacionais claras.

### Entidades centrais
- `users`
- `members`
- `roles`
- `teams`
- `member_teams`
- `events`
- `event_requirements`
- `assignments`
- `assignment_confirmations`
- `event_assets`
- `invites`
- `audit_logs`

### Benefícios desta modelagem
- relatórios mais simples;
- consultas mais performáticas;
- menos lógica de transformação no frontend;
- menos bugs em confirmação e escala;
- melhor rastreabilidade;
- facilidade para futuras integrações.

## 11. Arquitetura Técnica Recomendada

### Abordagem
**Monólito modular**, com fronteiras de domínio bem definidas.

### Stack recomendada
Opção recomendada para simplicidade e velocidade:
- `Next.js` com `TypeScript`
- `PostgreSQL`
- ORM tipado como `Drizzle` ou `Prisma`
- autenticação desacoplada por provider configurável
- `Tailwind CSS`
- biblioteca de componentes consistente
- validação com `Zod`
- testes unitários e E2E desde o MVP

### Regras de engenharia
- sem provider de banco chamado diretamente em componentes visuais;
- sem lógica de negócio dentro da UI;
- services por domínio;
- repositories por agregado;
- DTOs tipados;
- validação de entrada e saída;
- feature folders por domínio;
- design system simples e consistente;
- nenhuma persistência crítica em `localStorage`.

### Estrutura sugerida
- `src/modules/auth`
- `src/modules/members`
- `src/modules/teams`
- `src/modules/events`
- `src/modules/assignments`
- `src/modules/operations`
- `src/modules/reports`
- `src/modules/admin`
- `src/shared`

## 12. Experiência do Usuário Esperada

### Para o coordenador
- criar evento em poucos passos;
- montar escala sem trocar de tela o tempo todo;
- visualizar conflitos imediatamente;
- acompanhar confirmações em uma única visão;
- acessar materiais do evento em um hub único.

### Para o membro
- ver só o que importa;
- acessar sua agenda;
- confirmar presença com 1 ou 2 cliques;
- consultar detalhes do evento sem esforço;
- manter perfil e competências atualizados.

### Para o administrador
- controlar acesso sem ambiguidade;
- auditar mudanças;
- acompanhar saúde operacional da equipe.

## 13. MVP Proposto

### Inclui
- login e cadastro controlado;
- perfis e permissões;
- membros e equipes;
- eventos;
- alocações;
- confirmação de presença;
- pacote operacional por evento;
- dashboard inicial;
- administração básica.

### Não inclui no MVP
- integração com WhatsApp ou email transacional automatizado;
- app mobile nativo;
- gamificação;
- automações complexas;
- multi-tenant;
- BI avançado.

## 14. Backlog Macro por Épicos

### Épico A. Fundamentos da Plataforma
- setup do repositório;
- arquitetura base;
- autenticação;
- papéis e permissões;
- design system base;
- observabilidade mínima.

### Épico B. Pessoas e Equipes
- CRUD de membros;
- catálogo de equipes;
- vínculo membro-equipe;
- status ativo/inativo;
- competências básicas.

### Épico C. Eventos e Escalas
- CRUD de eventos;
- requisitos por equipe;
- criação de alocações;
- alertas de conflito;
- publicação de escala.

### Épico D. Confirmação de Presença
- visual da agenda do membro;
- resposta de confirmação;
- status por alocação;
- pendências para coordenador.

### Épico E. Operação do Evento
- hub operacional;
- links e anexos;
- roteiro e notas;
- referências e checklist.

### Épico F. Insights e Administração
- dashboard;
- relatórios de cobertura e confirmação;
- gestão de usuários;
- logs e controles administrativos.

## 15. Squad Recomendada

### Estrutura enxuta e eficiente
- `Product Owner`: define prioridades, aprova entregas e representa regra de negócio.
- `Scrum Master / Delivery Manager`: remove impedimentos, organiza ritos e garante cadência.
- `Tech Lead / Solution Architect`: define arquitetura, padrões e qualidade técnica.
- `Frontend Engineer`: foco em UX, interface e fluxo operacional.
- `Full Stack Engineer 1`: foco em domínio de eventos, escalas e API.
- `Full Stack Engineer 2`: foco em autenticação, membros, administração e relatórios.
- `Product Designer`: UX, fluxos, wireframes e validação de interface.
- `QA Engineer`: testes funcionais, regressão, critérios de aceite e automação básica.
- `DevOps part-time`: ambientes, deploy, CI/CD e observabilidade.

### Tamanho ideal
7 pessoas dedicadas + 1 apoio parcial de DevOps.

## 16. Modelo Scrum de Trabalho

### Cadência
- sprints de 2 semanas;
- planning no primeiro dia da sprint;
- daily de 15 minutos;
- refinement 2 vezes por sprint;
- checkpoint executivo no meio da sprint;
- sprint review no último dia;
- retrospectiva após a review.

### Checkpoints formais
- checkpoint de produto;
- checkpoint técnico;
- checkpoint de qualidade;
- checkpoint de prontidão para release.

### Artefatos obrigatórios
- backlog priorizado;
- definição de pronto por história;
- plano de sprint;
- sprint goal;
- evidência de testes;
- demo por sprint.

## 17. Cronograma Proposto

### Premissa de início
Se houver aprovação até o fim de semana de **7 e 8 de março de 2026**, o kickoff pode ocorrer em **segunda-feira, 9 de março de 2026**.

### Sprint 0. Discovery e Foundation
**Período:** 9 de março de 2026 a 20 de março de 2026

**Objetivo:** fechar visão, UX macro, arquitetura e backlog executável.

**Entregas:**
- visão final do produto;
- mapa de jornadas;
- arquitetura técnica validada;
- modelagem inicial do banco;
- backlog refinado para 3 sprints;
- critérios de aceite do MVP.

**Checkpoint:** 16 de março de 2026
- go/no-go de arquitetura e escopo.

### Sprint 1. Base do Produto
**Período:** 23 de março de 2026 a 3 de abril de 2026

**Objetivo:** colocar o esqueleto do produto em funcionamento.

**Entregas:**
- projeto inicial;
- autenticação;
- papéis e permissões;
- layout base;
- design system inicial;
- ambientes de dev e staging.

**Checkpoint:** 30 de março de 2026
- login, navegação e controle de acesso funcionando.

### Sprint 2. Pessoas e Equipes
**Período:** 6 de abril de 2026 a 17 de abril de 2026

**Objetivo:** disponibilizar a base operacional de membros e equipes.

**Entregas:**
- CRUD de membros;
- catálogo de equipes;
- vínculo membro-equipe;
- filtros e busca;
- perfil do membro.

**Checkpoint:** 13 de abril de 2026
- operação de pessoas validada pelo PO.

### Sprint 3. Eventos e Escalas
**Período:** 20 de abril de 2026 a 1 de maio de 2026

**Objetivo:** permitir criação de eventos e montagem de escala.

**Entregas:**
- CRUD de eventos;
- requisitos por equipe;
- alocação de membros;
- detecção de conflito;
- status de cobertura.

**Checkpoint:** 27 de abril de 2026
- fluxo completo de criação e escala validado.

### Sprint 4. Confirmação e Operação
**Período:** 4 de maio de 2026 a 15 de maio de 2026

**Objetivo:** conectar escala com resposta do membro e execução do evento.

**Entregas:**
- agenda do membro;
- confirmação de presença;
- painel de pendências;
- hub operacional por evento;
- links, notas e referências.

**Checkpoint:** 11 de maio de 2026
- confirmação de presença e hub operacional aprovados.

### Sprint 5. Dashboard, Admin e Hardening
**Período:** 18 de maio de 2026 a 29 de maio de 2026

**Objetivo:** concluir gestão, indicadores e preparação de release.

**Entregas:**
- dashboard principal;
- relatórios básicos;
- administração de usuários;
- auditoria mínima;
- QA de regressão;
- correções de estabilidade.

**Checkpoint:** 25 de maio de 2026
- decisão de release candidate.

### Janela de UAT e Go-Live
**Período:** 1 de junho de 2026 a 5 de junho de 2026

**Objetivo:** homologação final e publicação.

**Entregas:**
- UAT com stakeholders;
- correções críticas finais;
- checklist de release;
- publicação da versão 1.

## 18. Marcos de Aprovação

### Gate 1. Produto aprovado
- visão;
- escopo MVP;
- jornadas principais.

### Gate 2. Arquitetura aprovada
- stack;
- modelagem;
- padrões de código;
- ambientes.

### Gate 3. Fluxo operacional aprovado
- membros;
- equipes;
- eventos;
- escalas.

### Gate 4. Fluxo de execução aprovado
- confirmação;
- hub operacional;
- dashboard.

### Gate 5. Release aprovado
- QA;
- UAT;
- segurança mínima;
- observabilidade.

## 19. Definition of Done

Uma história só será considerada pronta quando tiver:
- desenvolvimento concluído;
- revisão de código;
- testes previstos executados;
- critérios de aceite atendidos;
- sem erro crítico aberto;
- demo funcional em staging;
- documentação mínima atualizada se necessário.

## 20. Principais Riscos

- expandir demais o escopo no MVP;
- tentar resolver automações avançadas cedo demais;
- misturar produto novo com regras técnicas herdadas da aplicação atual;
- acoplar a UI diretamente ao provider de dados;
- postergar testes e pagar a conta no final.

## 21. Decisões Estratégicas Recomendadas

- não migrar código legado tela por tela;
- usar a aplicação atual apenas como referência funcional;
- congelar o escopo do MVP antes da Sprint 1;
- modelar dados relacionais desde o início;
- tratar relatórios como consequência de um domínio bem modelado, não como remendo no fim.

## 22. Plano de Execução Imediato Após Aprovação

### Etapa 1
Fechar o escopo do MVP e aprovar esta PRD.

### Etapa 2
Definir stack final e convenções técnicas.

### Etapa 3
Criar backlog detalhado da Sprint 0 e Sprint 1.

### Etapa 4
Iniciar foundation do produto com arquitetura, design e base de domínio.

## 23. Resumo Executivo Final

A nova aplicação deve nascer mais simples no código, mais centrada na operação real da equipe e mais forte na base técnica. A recomendação é construir um produto greenfield, modular, com modelagem relacional, arquitetura limpa, fluxo centrado em evento e execução em Scrum com 5 sprints de entrega mais uma fase inicial de discovery.

Se aprovado em **9 de março de 2026**, o MVP pode chegar a release entre **1 de junho de 2026 e 5 de junho de 2026**.

## 24. Status de Execução

Em **7 de março de 2026**, o plano descrito nesta PRD foi materializado no projeto greenfield local, com as Sprints 0 a 5 concluídas na aplicação.

### Entregas implementadas
- autenticação demo com sessão, papéis e guards;
- membros e equipes com CRUD e fonte oficial persistente;
- eventos, requisitos por equipe e escala por evento;
- confirmação de presença por alocação;
- hub operacional com assets e checklist;
- insights de cobertura, confirmação e carga;
- administração com matriz de permissões e auditoria.

### Base técnica efetivamente usada
- `Next.js` 16;
- `React` 19;
- `TypeScript`;
- `Tailwind CSS` 4;
- `node:sqlite` como base local oficial do MVP.
