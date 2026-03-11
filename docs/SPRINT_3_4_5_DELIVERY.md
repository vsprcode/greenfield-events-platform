# Sprint 3, 4 e 5 Delivery

## Status

Concluídas em 7 de março de 2026.

## Sprint 3. Eventos e Escala

Entregas concluídas:
- cadastro e edição de eventos na fonte oficial;
- requisitos por equipe com quantidade alvo;
- alocação de membros por evento;
- leitura de cobertura e gaps por evento;
- navegação entre planejamento e operação.

## Sprint 4. Confirmação e Operação

Entregas concluídas:
- confirmação de presença ligada à alocação;
- leitura do próprio membro no hub operacional;
- assets operacionais por evento;
- checklist operacional por evento;
- recalculo de pendências após resposta.

## Sprint 5. Insights, Admin e Hardening

Entregas concluídas:
- dashboard final alinhado ao ciclo do produto;
- insights de cobertura, confirmação e carga;
- administração com matriz de permissões;
- auditoria recente persistida em banco;
- validação por lint, typecheck, build e smoke visual.

## Validação de aceite

- `npm run lint` aprovado
- `npm run typecheck` aprovado
- `npm run build` aprovado
- fluxo visual validado em `login`, `workspace`, `eventos`, `operacao`, `insights` e `admin`
- confirmação de presença validada com auditoria registrada

## Riscos residuais

- `node:sqlite` ainda gera warning experimental no Node 22;
- ambiente atual usa autenticação demo, não provider definitivo;
- warning conhecido de `scroll-behavior: smooth` aparece no navegador em modo dev.
