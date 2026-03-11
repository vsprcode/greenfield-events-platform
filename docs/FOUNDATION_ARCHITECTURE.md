# Foundation Architecture

## Objetivo

Estabelecer uma base técnica limpa para o produto greenfield, evitando os problemas observados na aplicação de referência: mistura de fontes de dados, lógica acoplada ao frontend e dependência de integrações legadas.

## Decisões iniciais

### Stack
- `Next.js` 16 com `TypeScript`
- `React` 19
- `Tailwind CSS` 4
- `node:sqlite` como fonte oficial local do MVP entregue
- sem ORM nesta fase para manter a base mais simples, previsível e fácil de operar
- banco relacional de produção segue como decisão futura para hardening e release

### Estratégia de arquitetura
- monólito modular;
- módulos de domínio dentro de `src/modules`;
- infraestrutura e utilidades compartilhadas dentro de `src/shared`;
- rotas e app shell dentro de `src/app`;
- nenhuma regra crítica diretamente no componente visual.

## Estrutura de pastas alvo

```text
src/
  app/
  modules/
    auth/
    members/
    teams/
    events/
    assignments/
    operations/
    reports/
    admin/
  shared/
    components/
    config/
    lib/
    types/
```

## Regras técnicas da foundation

1. Provider de dados não pode ser chamado diretamente por página visual.
2. Regras de negócio devem morar em services ou use-cases por módulo.
3. Toda entrada externa relevante deve ser validada.
4. Código novo precisa nascer tipado e sem dependência implícita de estado global.
5. `localStorage` só pode ser usado para preferências efêmeras, nunca para persistência oficial.
6. Fonte oficial deve ser única por sprint; nesta fase ela vive em `storage/greenfield.sqlite`.
7. Mutações de domínio devem passar por server actions e camada de acesso dedicada.

## Critérios de aceite da Sprint 0

- stack definida e documentada;
- app scaffold criada e executável;
- documentação de arquitetura criada;
- backlog refinado de Sprint 0 e 1;
- direção visual inicial registrada;
- scripts mínimos de qualidade disponíveis.

## Estado após Sprint 5

- shell autenticado e protegido por papéis concluído;
- catálogo humano e diretório de equipes concluídos;
- CRUD de membros e equipes concluído;
- módulo de eventos com requisitos e escala concluído;
- confirmação de presença e hub operacional concluídos;
- insights, admin e auditoria mínima concluídos;
- fonte oficial local persistente em SQLite concluída;
- seed automático e recalculo de indicadores operacionais concluídos.
