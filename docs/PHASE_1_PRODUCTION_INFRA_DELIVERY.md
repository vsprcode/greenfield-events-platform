# Phase 1 Production Infrastructure Delivery

## O que entrou

- runtime config centralizado por ambiente;
- caminhos configuraveis para banco, branding, exports e backups;
- healthcheck em `/api/health`;
- readiness em `/api/ready`;
- snapshots de backup da base via interface;
- leitura de infraestrutura em `Rollout`, `Admin` e `Insights`.

## Variaveis principais

- `NEXT_PUBLIC_APP_ENV`
- `NEXT_PUBLIC_APP_URL`
- `AUTH_SESSION_SECRET`
- `GREENFIELD_STORAGE_ROOT`
- `GREENFIELD_DATABASE_PATH`
- `GREENFIELD_BRANDING_STORAGE_ROOT`
- `GREENFIELD_EXPORT_STORAGE_ROOT`
- `GREENFIELD_BACKUP_ROOT`
- `GREENFIELD_DEPLOY_DEV_URL`
- `GREENFIELD_DEPLOY_STAGING_URL`
- `GREENFIELD_DEPLOY_PRODUCTION_URL`

## Critério de aceite desta fase

- aplicação sobe em `dev`, `staging` ou `production` com runtime definido por env;
- healthcheck responde com snapshot de infraestrutura;
- readiness sinaliza degradação quando o secret ainda é de desenvolvimento;
- backup consistente da base pode ser gerado pela UI;
- admin e rollout exibem status de ambiente, storage e snapshots.

## Resíduo intencional

Esta fase ainda não conecta:
- banco gerenciado externo;
- storage externo;
- pipeline real de deploy;
- DNS/SSL automáticos;
- provider real de email e WhatsApp.

Ela fecha a fundação operacional para esses passos.
