# Phase 7 to 12 Growth Delivery

## Entrega

Este ciclo fechou a proxima camada da plataforma:

- `Fase 7`: external production core;
- `Fase 8`: secure identity and tenant security;
- `Fase 9`: real delivery network;
- `Fase 10`: commercial go-live and billing;
- `Fase 11`: ecosystem and mobile productization;
- `Fase 12`: scale, support and enterprise governance.

## O que entrou

### 1. Produção externa

- cockpit novo em `workspace/producao`;
- profiles externos para `database`, `storage`, `queue`, `deploy`, `observability`, `auth`, `email` e `whatsapp`;
- timeline de deploys por tenant;
- leitura de runtime, storage e backups no mesmo fluxo.

Arquivos centrais:
- `src/app/workspace/producao/page.tsx`
- `src/modules/platform/server/platform-operations-store.ts`
- `src/modules/platform/server/platform-operations-actions.ts`
- `src/shared/server/sqlite.ts`

### 2. Segurança e acesso endurecido

- guardrails de segurança no cockpit de acesso;
- trilha de `access_events`;
- login, troca de organização, aceite de convite e reset agora registram eventos de acesso.

Arquivos centrais:
- `src/app/workspace/acesso/page.tsx`
- `src/modules/auth/server/actions.ts`
- `src/modules/auth/server/identity-store.ts`
- `src/modules/platform/server/platform-operations-store.ts`

### 3. Delivery network

- smoke test de webhooks por tenant;
- deliveries outbound persistidos;
- histórico visível em integrações;
- base pronta para rastreabilidade de emissão e falha.

Arquivos centrais:
- `src/app/workspace/integracoes/page.tsx`
- `src/modules/platform/server/platform-growth-store.ts`
- `src/modules/platform/server/platform-operations-store.ts`

### 4. Comercial e go-live

- cockpit novo em `workspace/comercial`;
- `commercial_lifecycles`;
- leitura conjunta de billing, onboarding, domínios, quotas e pressão de capacidade.

Arquivos centrais:
- `src/app/workspace/comercial/page.tsx`
- `src/modules/platform/server/platform-operations-store.ts`

### 5. Ecossistema e mobile productization

- `workspace/inbox` como entrada leve;
- busca transversal;
- quick review operacional;
- `manifest.webmanifest` dinâmico por tenant.

Arquivos centrais:
- `src/app/workspace/inbox/page.tsx`
- `src/app/manifest.ts`

### 6. Suporte e governança

- cockpit novo em `workspace/suporte`;
- `support_playbooks`;
- `support_cases`;
- leitura de saturação e sinais de observability.

Arquivos centrais:
- `src/app/workspace/suporte/page.tsx`
- `src/modules/platform/server/platform-operations-store.ts`

## Novas entidades

- `external_service_profiles`
- `deployment_runs`
- `security_guardrails`
- `access_events`
- `commercial_lifecycles`
- `outbound_webhook_deliveries`
- `support_playbooks`
- `support_cases`

## Navegação nova

- `Inbox`
- `Produção`
- `Comercial`
- `Suporte`

## Validação

- `npm run lint` OK
- `npm run typecheck` OK
- `npm run build` OK
- `GET /api/ready` OK
- `GET /manifest.webmanifest` OK

## Resíduos conhecidos

- ainda é baseline local-first com abstrações prontas para providers reais;
- quotas foram endurecidas para `API clients` e `webhooks`, mas ainda não para todo tipo de recurso;
- `node:sqlite` continua emitindo warning experimental no build.
