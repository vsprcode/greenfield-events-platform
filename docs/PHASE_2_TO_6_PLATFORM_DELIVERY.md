# Phase 2 to 6 Platform Delivery

## Escopo entregue

Esta rodada fechou as fases:

- `Fase 2. Real Identity and Access`
- `Fase 3. Real Delivery and Automations`
- `Fase 4. Commercial Onboarding`
- `Fase 5. Integrations and Expansion`
- `Fase 6. Scale and Governance`

## O que entrou

### Fase 2

- providers de identidade por tenant;
- política de sessão por organização;
- convites com token e aceitação real;
- reset de senha com token;
- bootstrap do primeiro admin por tenant;
- página operacional em `/workspace/acesso`;
- páginas públicas `/accept-invite` e `/reset-password`.

### Fase 3

- automações recorrentes por tenant;
- retries de jobs falhos;
- webhooks de delivery recebidos via API;
- trilha de observabilidade para callbacks;
- ampliação do cockpit de `/workspace/rollout`.

### Fase 4

- onboarding guiado por run e steps;
- importação inicial de roster por CSV simples;
- atualização de progresso por etapa;
- página `/workspace/onboarding`.

### Fase 5

- clientes de API pública com token hash;
- endpoints públicos para eventos e membros;
- feed ICS por tenant;
- subscriptions de webhook por tenant;
- snapshots de export para BI;
- página `/workspace/integracoes`.

### Fase 6

- sinais de observability;
- quotas por tenant;
- billing readiness;
- incidentes;
- feature flags;
- release controls;
- cockpit ampliado em `/workspace/admin`.

## Rotas novas

- `/accept-invite`
- `/reset-password`
- `/workspace/acesso`
- `/workspace/onboarding`
- `/workspace/integracoes`
- `/api/public/v1/events`
- `/api/public/v1/members`
- `/api/public/v1/calendar/[feedToken]`
- `/api/webhooks/delivery/[organizationId]`

## Validação executada

- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `GET /api/ready`
- `GET /api/public/v1/events`
- `GET /api/public/v1/members`
- `GET /api/public/v1/calendar/[feedToken]`
- `POST /api/webhooks/delivery/[organizationId]`
- convite aceito com token real
- reset de senha concluído com token real

## Resíduos intencionais

- providers externos ainda estão modelados e preparados, mas sem credenciais reais plugadas;
- delivery continua local-first, com webhook e fila prontos para providers reais;
- billing readiness, quotas e releases estão prontos como governança de produto, não como cobrança financeira real;
- `node:sqlite` continua emitindo warning experimental no Node 22.
