# Adaptive Product Structure

## Objetivo

Redefinir a estrutura do produto para que `web` e `mobile` tenham boa usabilidade sem forçar a mesma arquitetura visual em todos os breakpoints.

O problema encontrado na revisão anterior não era apenas de responsividade CSS. A raiz era estrutural:

- shell mobile muito pesado antes do conteúdo;
- home pouco orientada por papel;
- módulos como `Membros` e `Eventos` concentrando leitura, analytics e CRUD no mesmo scroll;
- ausência de navegação local entre blocos extensos em telas compactas.

## Referências públicas usadas

- Android Developers, `Design for all screen sizes`
  - <https://developer.android.com/design/ui/mobile/guides/foundations/design-for-all-screen-sizes>
- Android Developers, `Build adaptive navigation`
  - <https://developer.android.com/develop/ui/compose/layouts/adaptive/build-adaptive-navigation>
- Apple Human Interface Guidelines, `Designing for iOS`
  - <https://developer.apple.com/design/human-interface-guidelines/designing-for-ios#UI-bars>
- Nielsen Norman Group, `Mobile Navigation Patterns`
  - <https://www.nngroup.com/articles/mobile-navigation-patterns/>
- Nielsen Norman Group, `Menu Design Checklist`
  - <https://media.nngroup.com/media/reports/free/Menu-Design-Checklist.pdf>

## Leitura de produto

As fontes convergem em um ponto importante: produtos bons não precisam insistir na mesma navegação em todos os tamanhos de tela. O correto é manter consistência de modelo mental, não de layout literal.

Isso levou às seguintes decisões:

## Decisões adotadas

### 1. Navegação global adaptativa

- `Desktop`: sidebar persistente com navegação ampla.
- `Mobile`: top bar compacta + bottom navigation para destinos primários.
- itens secundários ficam em drawer/menu adicional no mobile.

Motivo:

- destinos primários precisam estar sempre acessíveis com pouco esforço;
- destinos administrativos não devem competir com a ação principal diária;
- bottom navigation funciona melhor para poucos fluxos recorrentes do que uma lista longa empilhada.

## 2. Home orientada por papel

- `member`: foco em `próximo evento`, `minha escala`, `confirmar agora` e `informações essenciais`.
- `coordinator/admin`: foco em agenda, pendências, cobertura e times em atenção.

Motivo:

- a primeira tela precisa responder primeiro `o que eu preciso fazer agora?`;
- conteúdo institucional, analytics profundos e CRUD ficam em segundo nível.

## 3. Estrutura local por módulo no mobile

Módulos densos passam a ter navegação própria em telas compactas.

Exemplo aplicado:

- `Membros`: `Resumo`, `Pessoas`, `Equipes`

Motivo:

- scrolling infinito não substitui arquitetura de navegação;
- em telas compactas, blocos longos devem ser quebrados em visões curtas e intencionais.

## 4. Conteúdo progressivo

- leitura principal sempre visível;
- detalhes, histórico, contato, onboarding e gestão pesada ficam em expansão progressiva (`details`, drawers, formulários recolhidos).

Motivo:

- mobile precisa priorizar leitura imediata;
- o restante continua acessível sem poluir a dobra inicial.

## 5. Divergência controlada entre web e mobile

O produto passa a aceitar diferenças entre experiências:

- `web`: visão mais analítica e simultânea;
- `mobile`: visão mais operacional e sequencial.

Isso não é fragmentação. É adaptação deliberada de UX.

## Estrutura recomendada daqui para frente

### Mobile

- `Bottom nav`: `Hoje`, `Agenda`, `Equipes`, `Evento`, `Mais`
- `Hoje`: tela principal operacional por papel
- `Agenda`: leitura rápida de próximos eventos
- `Equipes`: diretório humano em seções curtas
- `Evento`: foco na execução do evento selecionado
- `Mais`: insights, organização, admin e ações menos frequentes

### Web

- sidebar persistente com todos os destinos permitidos pelo papel
- home com painéis paralelos
- módulos com listas, filtros e gestão simultânea
- formulários e painéis de gestão visíveis com mais liberdade

## Implicações para as próximas refatorações

- qualquer módulo que ultrapasse a leitura prática no mobile deve ganhar navegação local;
- não forçar dashboards extensos em uma única página para telas compactas;
- manter a regra `home = decisão imediata`, `módulo = aprofundamento`, `admin = camada secundária`;
- preferir `arquitetura adaptativa` a `mesma página comprimida`.
