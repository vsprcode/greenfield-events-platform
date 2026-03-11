# Dark Mode Contrast Audit

Data: 8 de março de 2026

## Resumo

O dark mode anterior tinha dois problemas centrais:

- contraste insuficiente em tons semânticos usados como texto e badge;
- desarmonia visual entre uma base fria azulada e um sistema de acento quente derivado do `Mono Design System`.

## Referências públicas usadas

- W3C WCAG 2.1, SC 1.4.3 Contrast (Minimum):
  - https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum
- web.dev, Color and contrast accessibility:
  - https://web.dev/articles/color-and-contrast-accessibility
- web.dev, Building a color scheme:
  - https://web.dev/articles/building/a-color-scheme

## Achados antes da correção

Contrastes medidos sobre a base anterior do dark mode:

- `accentStrong on surface`: `3.95`
- `info on surface`: `3.87`
- `success on surface`: `3.54`
- `destructive on surface`: `3.29`
- `accentStrong on accentSoft`: `3.39`
- `info on infoSoft`: `3.61`
- `warning on warningSoft`: `3.92`

Leitura: havia vários estados abaixo do mínimo AA de `4.5:1` para texto regular.

## Correções aplicadas

- base escura recalibrada para um carvão quente, em vez de azul-preto frio;
- separação entre `accent` para leitura e `accent-fill` para botões com contraste suficiente;
- tokens semânticos de badge e estado (`neutral`, `accent`, `info`, `success`, `warning`, `destructive`, `sage`);
- correção de componentes centrais: `Badge`, `Button`, `PageIntro`, `WorkspaceShell`, `MemberCard`, `TeamHealthCard`;
- override de utilitários claros recorrentes no dark mode para evitar “ilhas brancas” e feedbacks lavados.

## Validação depois da correção

Contrastes medidos no DOM renderizado:

- `foreground on background`: `16.49`
- `foregroundSoft on surface`: `8.59`
- `accent tone`: `6.46`
- `neutral tone`: `7.34`
- `success tone`: `6.77`
- `warning tone`: `6.81`
- `destructive tone`: `5.50`
- `accent button`: `4.82`

Leitura: os pares centrais passaram para faixa AA ou melhor.

## Estado final

- dark mode persistido por usuário/tenant;
- contraste principal dentro do mínimo AA;
- linguagem visual mais coerente com a identidade quente do produto;
- smoke visual validado em `Opções`, `Eventos` e `Membros`.
