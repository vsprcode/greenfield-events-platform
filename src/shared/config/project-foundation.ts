export const sprintSummary = {
  current: "Sprint 5",
  status: "Concluída",
  goal:
    "Fechar o produto com eventos, confirmação, operação, insights e governança mínima.",
  checkpoint: "29 de maio de 2026",
  window: "18 a 29 de maio de 2026",
  objective: "Release candidate",
};

export const productPillars = [
  {
    title: "Planejar",
    description:
      "Criar eventos com contexto claro, necessidade operacional e estrutura previsível.",
  },
  {
    title: "Escalar",
    description:
      "Montar a equipe certa com menos atrito, menos conflito e visão real da cobertura.",
  },
  {
    title: "Confirmar",
    description:
      "Permitir resposta rápida do membro e leitura imediata das pendências pela coordenação.",
  },
  {
    title: "Operar",
    description:
      "Concentrar links, roteiro, notas e referências em um hub único por evento.",
  },
  {
    title: "Analisar",
    description:
      "Transformar cobertura, presença e carga da equipe em indicadores acionáveis.",
  },
];

export const architectureDecisions = [
  "Greenfield total: sem reaproveitar banco, conexões ou lógica legada.",
  "Next.js com TypeScript e App Router como base única de frontend e backend web.",
  "Monólito modular com domínio separado por módulos, não por camadas soltas.",
  "SQLite local como fonte oficial da foundation e do produto atual, sem persistência crítica no navegador.",
  "Validação tipada de fronteira e regras de negócio fora da interface.",
];

export const squad = [
  { role: "Product Owner", focus: "priorização, aceites e decisões de negócio" },
  { role: "Scrum Master", focus: "cadência, impedimentos e checkpoints" },
  { role: "Tech Lead", focus: "arquitetura, padrões e revisão técnica" },
  { role: "Frontend Engineer", focus: "UX, fluxos e app shell" },
  { role: "Full Stack Engineer A", focus: "eventos, escalas e domínio central" },
  { role: "Full Stack Engineer B", focus: "auth, pessoas, admin e relatórios" },
  { role: "Product Designer", focus: "jornadas, wireframes e consistência visual" },
  { role: "QA Engineer", focus: "critérios de aceite, regressão e smoke tests" },
];

export const sprintRoadmap = [
  {
    name: "Sprint 0",
    window: "9 a 20 mar 2026",
    goal: "Foundation, arquitetura, design base e backlog executável.",
  },
  {
    name: "Sprint 1",
    window: "23 mar a 3 abr 2026",
    goal: "Autenticação, papéis, layout base e ambiente de staging.",
  },
  {
    name: "Sprint 2",
    window: "6 a 17 abr 2026",
    goal: "Pessoas, equipes e operação básica de cadastro.",
  },
  {
    name: "Sprint 3",
    window: "20 abr a 1 mai 2026",
    goal: "Eventos, requisitos por equipe e montagem de escala.",
  },
  {
    name: "Sprint 4",
    window: "4 a 15 mai 2026",
    goal: "Confirmação de presença e hub operacional por evento.",
  },
  {
    name: "Sprint 5",
    window: "18 a 29 mai 2026",
    goal: "Dashboard, admin, hardening e preparação de release.",
  },
];

export const engineeringPrinciples = [
  "UI sem regra de negócio embutida.",
  "Uma única fonte oficial de dados por fluxo.",
  "Módulos de domínio com fronteiras explícitas.",
  "Histórias só fecham com teste, review e aceite.",
];
