# Mono Design System Adoption

## Status

Inspecionado em 7 de março de 2026 via Figma MCP local ligado ao Figma Desktop.

Implementação visual concluída em 7 de março de 2026 no app greenfield, preservando
rotas, permissões, server actions e fonte oficial SQLite.

Arquivo-base:
- `https://www.figma.com/make/msfElmFB1HoqbHvz3rsR0w/Mono-Design-System`

Nós relevantes observados:
- `0:1` Page 1
- `0:3` responsive-set `/`
- `0:4` frame `Desktop`
- `0:7` code-instance `App`

Recursos lidos via MCP:
- `src/app/App.tsx`
- `src/styles/theme.css`
- `src/styles/fonts.css`
- `src/app/components/atoms/Typography.tsx`
- `src/app/components/atoms/Button.tsx`
- `src/app/components/atoms/Input.tsx`
- `src/app/components/molecules/Card.tsx`

## Leitura do design

O `Mono` é um design system editorial, limpo e claramente construído sobre:
- superfícies claras com neutros quentes;
- contraste alto entre texto escuro e fundo quase off-white;
- acento principal laranja;
- apoios cromáticos em amarelo e sage;
- tipografia display forte e compacta para headings;
- componentes com borda sutil, radius generoso e sombra leve;
- linguagem visual minimalista, com poucos ornamentos e muita hierarquia tipográfica.

Isso combina com a aplicação de eventos porque:
- mantém a operação legível;
- dá mais sofisticação ao produto sem exigir mudança funcional;
- ajuda a separar prioridade visual por contraste, não por excesso de cor;
- torna painéis, formulários e cards mais consistentes.

## Decisões de UI implementáveis

### 1. Tokens globais

Adotar a base de tokens do `Mono` como nova camada visual do app.

Tokens principais:
- `--background: #FAFAF8`
- `--foreground: #1A1A1A`
- `--card: #FFFFFF`
- `--secondary: #F0F0EC`
- `--muted: #E8E8E4`
- `--muted-foreground: #8A8A82`
- `--accent: #E8623A`
- `--destructive: #D4183D`
- `--border: rgba(0, 0, 0, 0.08)`
- `--input-background: #F5F5F2`

Paletas de apoio a manter:
- neutros quentes `50` a `950`
- orange `50` a `950`
- yellow `50` a `950`
- sage `50` a `950`
- blue, green, amber e red para estados

Decisão prática:
- manter tokens semânticos no projeto atual;
- mapear esses tokens para a paleta `Mono`;
- não espalhar hex codes novos em componentes.

### 2. Tipografia

Adotar:
- `Plus Jakarta Sans` para display e headings
- `Inter` para corpo, labels e inputs

Escala observada:
- `display-xl`: `4rem`, peso `900`, tracking negativo
- `display-lg`: `3.25rem`, peso `800`
- `display`: `2.5rem`, peso `800`
- `heading-lg`: `2rem`, peso `700`
- `heading`: `1.625rem`, peso `700`
- `heading-sm`: `1.3125rem`, peso `600`
- `body-lg`: `1.125rem`
- `body`: `0.9375rem`
- `body-sm`: `0.8125rem`
- `caption` e `overline` pequenos, com `overline` em caixa alta

Decisão prática:
- títulos de páginas, heróis e destaques do dashboard migram para `Plus Jakarta Sans`;
- texto operacional, tabelas, labels e formulários seguem em `Inter`;
- preservar densidade visual e legibilidade mobile.

### 3. Espaçamento e arredondamento

Escala base:
- espaçamento em múltiplos de `4px`
- radius principal entre `8px` e `24px`

Mapeamento recomendado:
- botões e inputs: `12px`
- cards padrão: `20px`
- painéis hero e blocos grandes: `24px`
- chips e badges: pill ou `9999px`

### 4. Componentes base

#### Button

Variantes observadas:
- `primary`
- `secondary`
- `ghost`
- `accent`
- `outline`
- `destructive`

Decisão prática:
- expandir o botão atual para esse conjunto de variantes;
- usar `accent` como CTA principal do produto;
- manter `ghost` e `outline` para ações secundárias;
- aplicar focus ring laranja.

#### Card / Panel

Variantes observadas:
- `default`
- `elevated`
- `outlined`
- `glass`
- `dark`
- `interactive`

Decisão prática:
- `Panel` atual passa a ser o `Card` do sistema;
- dashboards e módulos usam `default` e `elevated`;
- `interactive` para blocos clicáveis;
- `glass` deve ser usado com moderação, não como base do app inteiro.

#### Input

Variantes observadas:
- `default`
- `ghost`
- `underline`

Decisão prática:
- usar `default` como padrão do sistema;
- `ghost` só em busca e microinterações;
- `underline` apenas onde houver ganho claro de densidade.

#### Badge / Tag / Status

Decisão prática:
- usar pills mais limpas, com fundo suave e texto de contraste alto;
- estados do domínio devem usar:
- `success` para confirmado e concluído
- `warning` para pendência e atenção
- `destructive` para recusa e risco
- `info` para contexto neutro

### 5. Shell do produto

Sem mudar funcionalidade nem IA:
- manter as rotas atuais;
- manter a estrutura de módulos;
- manter auth, permissões e fluxo operacional.

Mudanças visuais:
- sidebar mais limpa, menos “glass-card-strong” como linguagem dominante;
- hero e títulos com mais peso tipográfico e menos ruído decorativo;
- fundos mais planos e elegantes;
- painéis com hierarquia por superfície, borda e sombra leve;
- navegação ativa marcada por contraste e acento laranja, não por excesso de efeitos.

### 6. Aplicação no produto atual

Mapeamento direto:
- `workspace shell`: adota a linguagem principal do `Mono`
- `dashboard`: ganha tipografia editorial e cards `elevated`
- `eventos`: cards de evento e blocos de requisito passam para a lógica de `Card`
- `membros`: roster, filtros e forms ganham inputs, badges e cards novos
- `operacao`: hub do evento usa superfícies limpas, checklist mais enxuto e destaque claro de confirmação
- `insights`: métricas e blocos comparativos usam cards suaves e legenda cromática consistente
- `admin`: manter sobriedade máxima, com acento apenas no que exigir ação

## Não mudar

Este trabalho é de re-skin e refinamento visual.

Não mudar:
- domínio;
- rotas;
- fluxos funcionais;
- regras de negócio;
- estrutura de permissões;
- fonte oficial de dados;
- server actions;
- módulos de domínio.

## Ordem recomendada de implementação

### Fase 1. Foundation visual
- importar fontes;
- atualizar tokens globais;
- ajustar primitives base;
- validar contraste e responsividade.

### Fase 2. Componentes compartilhados
- `Button`
- `Badge`
- `Panel/Card`
- `Input`
- `PageIntro`
- navegação e sessão

### Fase 3. Shell e dashboard
- landing
- sidebar
- header
- dashboard

### Fase 4. Módulos operacionais
- `eventos`
- `membros`
- `operacao`
- `insights`
- `admin`

### Fase 5. Polish
- estados hover/focus/disabled;
- consistência de spacing;
- QA visual desktop e mobile;
- pequenos ajustes de contraste e densidade.

## Critério de aceite

A migração visual estará correta quando:
- o app continuar com exatamente as mesmas capacidades;
- a leitura geral remeter claramente ao `Mono Design System`;
- os tokens estiverem centralizados e reutilizáveis;
- a UI parecer um produto único, não uma colagem de componentes novos e antigos.

## Execução concluída

Fases executadas:
- `Fase 1`: foundation visual, fontes e tokens globais
- `Fase 2`: `Button`, `Badge`, `Panel`, `Input`, `PageIntro`
- `Fase 3`: landing, login, unauthorized e workspace shell
- `Fase 4`: `dashboard`, `membros`, `eventos`, `operacao`, `insights`, `admin`
- `Fase 5`: polish, smoke visual e validação técnica

Validação final:
- `npm run check` OK
- `npm run build` OK
- smoke visual OK em `/`, `/workspace`, `/workspace/membros`, `/workspace/eventos`, `/workspace/operacao`, `/workspace/insights` e `/workspace/admin`
- console do navegador sem erros nem warnings na navegação validada

Resíduos conhecidos:
- warning experimental de `node:sqlite` no build em Node 22
- aviso de `Open Next.js Dev Tools` visível no ambiente de desenvolvimento local
