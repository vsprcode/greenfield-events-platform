# External Production and Growth Roadmap

## Ponto de partida

O produto ja tem:
- MVP completo;
- UX adaptativa web/mobile;
- white label multi-tenant;
- branding engine;
- rollout local com dominios, canais, onboarding, integracoes e governanca.

O proximo ciclo ja nao e mais de fundacao de produto. Ele passa a ser de `producao real, operacao comercial e escala de plataforma`.

## Objetivo do ciclo

Levar a plataforma de:

`baseline forte de demonstracao e operacao local`

para:

`plataforma pronta para clientes reais, canais reais, seguranca operacional e rollout comercial`

## Fase 7. External Production Core

Status:
- entregue na baseline atual.

Objetivo:
- trocar o runtime local-first por stack externa real.

Escopo:
- banco externo de producao com migracoes versionadas;
- object storage para branding, exports e assets;
- filas assíncronas reais para jobs;
- ambientes `dev`, `staging` e `production` isolados;
- deploy automatizado com rollback;
- observability tecnica basica desde o deploy.

Checkpoint de saida:
- tenant consegue operar em ambiente hospedado sem dependencia de SQLite local.

## Fase 8. Secure Identity and Tenant Security

Status:
- entregue na baseline atual.

Objetivo:
- endurecer identidade, sessao e acesso para operacao real.

Escopo:
- provider real de autenticacao;
- magic link, reset, convite e MFA opcional;
- sessao por tenant com expiracao, refresh e revogacao;
- trilha de auditoria de acesso;
- segregacao mais forte de platform admin e tenant admin;
- baseline de seguranca para dominios e webhooks.

Checkpoint de saida:
- acesso real endurecido, auditavel e pronto para tenant real.

## Fase 9. Real Delivery Network

Status:
- entregue na baseline atual.

Objetivo:
- substituir conectores sandbox por entregas reais e mensuraveis.

Escopo:
- email transacional real;
- WhatsApp real via provider homologado;
- templates aprovados e versionados;
- webhooks de status;
- fila com retry, dead-letter e alertas;
- SLA por canal e painel de falhas operacionais.

Checkpoint de saida:
- convites, lembretes e follow-ups chegam em canais reais com rastreabilidade.

## Fase 10. Commercial Go-Live and Billing

Status:
- entregue na baseline atual.

Objetivo:
- transformar onboarding tecnico em onboarding comercial repetivel.

Escopo:
- wizard de go-live por tenant;
- automacao de dominio e SSL;
- billing readiness e planos;
- trial, ativacao, upgrade e suspensao;
- checklist operacional do CSM/implantacao;
- analytics de ativacao e conversao.

Checkpoint de saida:
- novo cliente consegue sair do trial para operacao paga com fluxo definido.

## Fase 11. Ecosystem and Mobile Productization

Status:
- entregue na baseline atual.

Objetivo:
- consolidar o produto como plataforma conectada e mais forte em uso recorrente.

Escopo:
- PWA mais robusta ou empacotamento mobile posterior, se validado;
- integracoes com Google Calendar, Outlook e formularios;
- webhooks outbound por tenant;
- API publica amadurecida;
- busca global e inbox operacional;
- notificacoes push/equivalente, se o canal fizer sentido.

Checkpoint de saida:
- produto opera bem no stack do cliente e melhora uso recorrente em mobile.

## Fase 12. Scale, Support and Enterprise Governance

Status:
- entregue na baseline atual.

Objetivo:
- preparar a plataforma para operar com mais tenants e mais exigencia comercial.

Escopo:
- observability externa completa;
- incident management com playbooks e SLA;
- quotas e limites enforcement;
- governanca de releases e feature flags por cohort;
- suporte operacional interno;
- readiness para compliance basica, contratos e auditorias.

Checkpoint de saida:
- plataforma sustentavel para escala comercial com governanca previsivel.

## Ordem recomendada

1. `External Production Core`
2. `Secure Identity and Tenant Security`
3. `Real Delivery Network`
4. `Commercial Go-Live and Billing`
5. `Ecosystem and Mobile Productization`
6. `Scale, Support and Enterprise Governance`

## Janela sugerida

- `Fases 7 a 9`: fundacao de operacao real
- `Fases 10 a 12`: crescimento comercial e escala
- estimativa sugerida: `10 a 18 sprints`, dependendo dos providers escolhidos

## Squad recomendada

- `Product Lead`
- `Tech Lead`
- `1 Frontend`
- `2 Full Stack`
- `1 Product Designer`
- `1 QA`
- `DevOps/SRE` parcial

## Regra de decisao

Seguir com:
- uma base de codigo;
- configuracao por tenant;
- sem fork por cliente;
- mais automacao, menos setup manual;
- mobile tratado como produto de primeira linha;
- conectores reais somente onde houver observability e fallback operacional.
