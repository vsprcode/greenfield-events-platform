# Production Rollout Roadmap

## Status atual
- Fase 1 entregue: registro de dominios, aliases e trilha de SSL.
- Fase 2 entregue: canais de entrega com provider, remetente e status por tenant.
- Fase 3 entregue: observabilidade de fila, delivery attempts e leitura no admin/insights.
- Fase 4 entregue: timeline de rollout, checklist de onboarding e readiness comercial.

## Fase 1. Domain Registry and SSL Workflow
Entregue:
- tabela dedicada de dominios por tenant;
- papel do host (`primary`, `alias`, `landing`);
- status de verificacao e SSL por host;
- entrada visual para promover dominio até `live`.

## Fase 2. Delivery Providers and Channel Readiness
Entregue:
- canais `email`, `whatsapp` e `internal` por tenant;
- provider, remetente, callback e notas operacionais;
- sandboxes default para rollout sem credenciais externas;
- processamento da fila gerando delivery attempts.

## Fase 3. Observability and Platform Readiness
Entregue:
- health de delivery por tenant;
- leitura de dominios live e canais live;
- timeline de rollout e pulso da fila;
- visao consolidada no admin e em insights.

## Fase 4. Onboarding and Commercial Rollout
Entregue:
- checklist de readiness do tenant;
- timeline recente de milestones;
- alinhamento com starter pack e branding ja existente;
- camada pronta para onboarding comercial guiado.

## Proxima camada sugerida
1. automacao real de DNS e SSL com provider de edge;
2. envio real de email e WhatsApp com credenciais por ambiente;
3. webhooks de entrega e observability externa;
4. analytics de onboarding, conversao e uso por tenant em producao.
