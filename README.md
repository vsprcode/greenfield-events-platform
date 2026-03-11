# Greenfield Eventos

Nova aplicação de gestão de eventos e escalas, criada do zero a partir da ideia do sistema anterior, mas sem herdar integrações, banco, credenciais ou código legado.

## Estado atual

- `Sprint 0` concluída
- `Sprint 1` concluída
- `Sprint 2` concluída
- `Sprint 3` concluída
- `Sprint 4` concluída
- `Sprint 5` concluída
- produto fecha o ciclo completo de planejamento, escala, confirmação, operação, insights e governança mínima

## Stack atual

- `Next.js` 16
- `React` 19
- `TypeScript`
- `Tailwind CSS` 4
- `node:sqlite` como fonte oficial local do MVP atual

## Scripts

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run lint`
- `npm run typecheck`
- `npm run check`

## Documentação da foundation

- `docs/FOUNDATION_ARCHITECTURE.md`
- `docs/SPRINT_0_AND_1_BACKLOG.md`
- `docs/WORKING_MODEL.md`
- `docs/DESIGN_FOUNDATION.md`
- `docs/STAGING_SETUP.md`
- `docs/PRD_GREENFIELD_EVENTOS_SCRUM.md`
- `docs/SPRINT_2_BACKLOG.md`
- `docs/SPRINT_3_4_5_DELIVERY.md`
- `docs/POST_MVP_WHITELABEL_ROADMAP.md`
- `docs/ADAPTIVE_PRODUCT_STRUCTURE.md`
- `docs/BRANDING_NEXT_PHASE_ROADMAP.md`
- `docs/PRODUCTION_ROLLOUT_ROADMAP.md`
- `docs/NEXT_PHASE_PLATFORM_ROADMAP.md`
- `docs/EXTERNAL_PRODUCTION_AND_GROWTH_ROADMAP.md`
- `docs/PHASE_1_PRODUCTION_INFRA_DELIVERY.md`
- `docs/PHASE_2_TO_6_PLATFORM_DELIVERY.md`
- `docs/PHASE_7_TO_12_GROWTH_DELIVERY.md`

## Direção arquitetural

- produto greenfield;
- monólito modular;
- módulos por domínio em `src/modules`;
- recursos compartilhados em `src/shared`;
- UI sem regra de negócio crítica;
- server actions para mutações de domínio;
- persistência oficial local em `storage/greenfield.sqlite`.

## Fonte oficial do produto atual

- arquivo: `storage/greenfield.sqlite`
- bootstrap automático de schema e seed
- tabelas: `teams`, `team_required_skills`, `members`, `member_skills`, `member_teams`, `events`, `event_requirements`, `assignments`, `assignment_confirmations`, `event_assets`, `event_checklist_items`, `audit_logs`
- camadas de acesso em `src/modules/members/server/people-store.ts` e `src/modules/events/server/event-store.ts`

## Escopo já entregue

- shell autenticado com papéis e guards;
- catálogo humano e diretório de equipes com CRUD;
- eventos com requisitos por equipe e montagem de escala;
- confirmação de presença por membro;
- hub operacional por evento com assets e checklist;
- insights de cobertura, confirmação e carga;
- administração com matriz de permissões e auditoria recente.

## Próximas evoluções sugeridas

- trocar `node:sqlite` por banco de produção com estratégia de migrações;
- substituir auth demo por provider real configurado por ambiente;
- adicionar notificações automáticas e convites;
- criar templates de evento e relatórios exportáveis.

## Acesso demo atual

- `admin@greenfield.local`
- `coordinator@greenfield.local`
- `member@greenfield.local`

Senha padrão:
- `demo123`
