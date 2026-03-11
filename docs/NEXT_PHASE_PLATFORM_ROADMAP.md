# Next Phase Platform Roadmap

## Ponto de partida

O produto ja tem:
- MVP operacional completo;
- UX mobile/web refatorada;
- white label por tenant;
- branding engine;
- rollout base com dominios, canais e observabilidade local.

O que falta agora e sair de `plataforma pronta para demonstracao` para `plataforma pronta para operacao real e escala comercial`.

## Fase 1. Production Infrastructure

Status:
- entregue na baseline atual.

Objetivo:
- trocar a base local por infraestrutura de producao e ambientes reais.

Escopo:
- banco de producao com migracoes;
- estrategia de ambientes `dev`, `staging` e `prod`;
- storage persistente para branding e exports;
- secrets por ambiente;
- deploy pipeline e rollback;
- healthcheck e backup.

Checkpoint de saida:
- tenant sobe em ambiente real sem depender de SQLite local.

## Fase 2. Real Identity and Access

Status:
- entregue na baseline atual.

Objetivo:
- substituir o auth demo por identidade real.

Escopo:
- provider real de autenticacao;
- reset de senha e convite;
- sessao endurecida por ambiente;
- onboarding do primeiro admin por tenant;
- permissao de platform admin fora da seed local.

Checkpoint de saida:
- login, convite e troca de organizacao funcionando com contas reais.

## Fase 3. Real Delivery and Automations

Status:
- entregue na baseline atual.

Objetivo:
- transformar os canais sandbox em entrega real.

Escopo:
- email transacional real;
- WhatsApp real com templates;
- webhooks de entrega e status;
- retries e fila assíncrona;
- automacoes recorrentes por tenant;
- SLA de envio e painel de falhas.

Checkpoint de saida:
- lembretes, digests e follow-ups chegando em canais reais.

## Fase 4. Commercial Onboarding

Status:
- entregue na baseline atual.

Objetivo:
- reduzir atrito para ativar novas igrejas e novos segmentos.

Escopo:
- onboarding guiado do tenant;
- wizard de branding e dominio;
- starter packs por segmento;
- importacao inicial de membros/equipes;
- checklist de go-live;
- analytics de onboarding e conversao.

Checkpoint de saida:
- novo tenant consegue sair do zero ao primeiro evento sem apoio manual intenso.

## Fase 5. Integrations and Expansion

Status:
- entregue na baseline atual.

Objetivo:
- ampliar o ecossistema do produto sem quebrar a base principal.

Escopo:
- API publica inicial;
- webhooks por tenant;
- integracoes com calendarios;
- integracoes com tools de comunicacao e formularios;
- exports estruturados para BI;
- estrutura para novos segmentos alem de igreja/midia.

Checkpoint de saida:
- plataforma consegue operar conectada ao stack do cliente.

## Fase 6. Scale and Governance

Status:
- entregue na baseline atual.

Objetivo:
- preparar o produto para operar em varios tenants com governanca de plataforma.

Escopo:
- observability externa;
- auditoria ampliada;
- limites e quotas por tenant;
- billing readiness;
- suporte operacional;
- incident response e playbooks;
- governanca de feature flags e releases.

Checkpoint de saida:
- operacao multi-tenant sustentavel com visao de negocio e plataforma.

## Ordem recomendada

1. `Production Infrastructure`
2. `Real Identity and Access`
3. `Real Delivery and Automations`
4. `Commercial Onboarding`
5. `Integrations and Expansion`
6. `Scale and Governance`

## Estimativa macro

- `Fase 1 a 3`: fundacao de producao
- `Fase 4 a 6`: crescimento e operacao de escala
- janela sugerida: `12 a 20 sprints`, dependendo de integrações reais e stack escolhida

## Regra de produto

Seguir com:
- uma base de codigo;
- configuracao por tenant;
- zero fork por cliente;
- aceleradores por segmento;
- infraestrutura real so depois da camada de governanca estar clara.
