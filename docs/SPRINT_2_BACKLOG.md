# Sprint 2 Backlog

## Status

Concluída em 7 de março de 2026.

## Objetivo
Transformar a base técnica da Sprint 1 em um catálogo humano operacional, com membros, equipes, competências e sinais claros de prontidão para alimentar a Sprint 3.

## Checkpoint formal
17 de abril de 2026

## Épicos da sprint

### ST2-01. Catálogo humano
- modelar membros com status, prontidão e disponibilidade;
- vincular pessoas a uma ou mais equipes;
- expor sinais de carga e taxa de confirmação.

### ST2-02. Diretório de equipes
- estruturar equipes com capacidade alvo, liderança e trilha de onboarding;
- medir gaps de cobertura por equipe;
- deixar explícita a saúde de cada time.

### ST2-03. Visão operacional por papel
- entregar leitura específica para admin, coordinator e member;
- destacar o próprio perfil do usuário quando existir vínculo com o catálogo;
- impedir que a área vire apenas um cadastro frio.

### ST2-04. Cockpit da sprint
- refletir a nova sprint no dashboard e no atlas;
- mostrar riscos humanos que impactam a Sprint 3;
- alinhar shell e docs ao estado real do produto.

## Histórias planejadas

### ST2-01
Como coordenação, quero ver um roster com status e prontidão para entender quem realmente pode entrar em escala.

Critérios de aceite:
- cada membro exibe status, prontidão e disponibilidade;
- vínculos com equipes aparecem de forma explícita;
- carga recente e confirmação média ficam visíveis.

### ST2-02
Como liderança, quero visualizar a saúde das equipes para priorizar onboarding e recrutamento interno.

Critérios de aceite:
- cada equipe mostra capacidade alvo;
- gaps aparecem por quantidade;
- membros em ramp-up ficam separados de membros prontos.

### ST2-03
Como membro, quero reconhecer meu próprio contexto operacional para entender meu papel dentro do produto.

Critérios de aceite:
- usuário com vínculo no catálogo visualiza o próprio perfil em destaque;
- próxima janela e competências aparecem na mesma leitura.

### ST2-04
Como delivery, quero que o dashboard reflita a Sprint 2 para manter o produto coerente com o estágio atual.

Critérios de aceite:
- dashboard deixa de falar só da Sprint 1;
- riscos humanos aparecem no cockpit;
- roadmap continua íntegro.

## Riscos da sprint

- transformar a área de membros em formulário sem leitura operacional;
- misturar regra de escala com cadastro antes da Sprint 3;
- degradar a simplicidade da fonte oficial local com abstrações desnecessárias.

## Entrega realizada

- módulo de membros com roster, prontidão, disponibilidade e leitura operacional;
- módulo de equipes com saúde, gaps, onboarding e capacidade alvo;
- CRUD de membros via server actions;
- CRUD de equipes via server actions;
- fonte oficial local em `storage/greenfield.sqlite`;
- bootstrap automático de schema e seed;
- feedback visual de sucesso e erro após mutações;
- indicadores do cockpit e da área de membros recalculados a partir da base oficial.
