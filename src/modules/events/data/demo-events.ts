import type {
  ConfirmationStatus,
  EventAssetAudience,
  EventAssetKind,
  EventStatus,
} from "../model/event";

export interface DemoEventBlueprint {
  slug: string;
  title: string;
  eventType: string;
  status: EventStatus;
  startsAt: string;
  endsAt: string;
  location: string;
  notes: string;
  operationFocus: string;
  requirements: Array<{
    teamSlug: string;
    requiredCount: number;
    instructions: string;
  }>;
  assignments: Array<{
    teamSlug: string;
    memberEmail: string;
    roleLabel: string;
    notes: string;
    confirmationStatus: ConfirmationStatus;
    responseNote?: string;
    respondedAt?: string;
  }>;
  assets: Array<{
    kind: EventAssetKind;
    label: string;
    url: string;
    audience: EventAssetAudience;
  }>;
  checklistItems: Array<{
    section: string;
    label: string;
    done: boolean;
    ownerTeamSlug?: string;
  }>;
}

export const demoEventBlueprints: DemoEventBlueprint[] = [
  {
    slug: "culto-domingo-12-abr",
    title: "Culto Domingo 12/04",
    eventType: "Culto",
    status: "published",
    startsAt: "2026-04-12T18:00:00-03:00",
    endsAt: "2026-04-12T20:15:00-03:00",
    location: "Sede Central",
    notes:
      "Celebração principal do domingo à noite com transmissão completa e participação do coral na abertura.",
    operationFocus: "Fechar transmissão principal com estabilidade de áudio e roteiro enxuto.",
    requirements: [
      {
        teamSlug: "broadcast",
        requiredCount: 3,
        instructions: "Switcher, calls visuais e coordenação de GC.",
      },
      {
        teamSlug: "audio",
        requiredCount: 2,
        instructions: "Mesa digital, retorno e line check antes de 17h.",
      },
      {
        teamSlug: "cameras",
        requiredCount: 2,
        instructions: "Câmera principal e apoio lateral já alinhados com corte.",
      },
      {
        teamSlug: "projection",
        requiredCount: 1,
        instructions: "Lyrics e lower thirds sincronizados com o roteiro.",
      },
      {
        teamSlug: "lighting",
        requiredCount: 1,
        instructions: "Cenas base fechadas até a passagem das 16h30.",
      },
    ],
    assignments: [
      {
        teamSlug: "broadcast",
        memberEmail: "coordinator@greenfield.local",
        roleLabel: "Coordenação geral e switcher",
        notes: "Segura coordenação e plano B de câmeras.",
        confirmationStatus: "confirmed",
        responseNote: "Confirmado e já com roteiro em mãos.",
        respondedAt: "2026-04-08T09:20:00-03:00",
      },
      {
        teamSlug: "broadcast",
        memberEmail: "mariana@greenfield.local",
        roleLabel: "Rundown e GC",
        notes: "Fechar escaleta final com a liturgia.",
        confirmationStatus: "pending",
      },
      {
        teamSlug: "broadcast",
        memberEmail: "debora@greenfield.local",
        roleLabel: "Chamadas e contingência de luz",
        notes: "Entra como apoio híbrido durante a mensagem.",
        confirmationStatus: "confirmed",
        responseNote: "Presença confirmada.",
        respondedAt: "2026-04-08T10:05:00-03:00",
      },
      {
        teamSlug: "audio",
        memberEmail: "rafael@greenfield.local",
        roleLabel: "Mesa digital",
        notes: "Responsável pela mix principal.",
        confirmationStatus: "confirmed",
        responseNote: "Confirmado.",
        respondedAt: "2026-04-08T11:20:00-03:00",
      },
      {
        teamSlug: "audio",
        memberEmail: "priscila@greenfield.local",
        roleLabel: "Monitoração",
        notes: "Fechar retorno com banda e vocal.",
        confirmationStatus: "confirmed",
        responseNote: "Confirmado, chega 16h.",
        respondedAt: "2026-04-08T11:32:00-03:00",
      },
      {
        teamSlug: "cameras",
        memberEmail: "ester@greenfield.local",
        roleLabel: "Câmera 1",
        notes: "Lidera posicionamento e enquadramentos.",
        confirmationStatus: "confirmed",
        responseNote: "Tudo certo.",
        respondedAt: "2026-04-08T08:10:00-03:00",
      },
      {
        teamSlug: "cameras",
        memberEmail: "felipe@greenfield.local",
        roleLabel: "Câmera 2",
        notes: "Monitorar possível conflito no sábado anterior.",
        confirmationStatus: "pending",
      },
      {
        teamSlug: "projection",
        memberEmail: "member@greenfield.local",
        roleLabel: "Lyrics e GC",
        notes: "Operação principal de projeção.",
        confirmationStatus: "confirmed",
        responseNote: "Confirmado.",
        respondedAt: "2026-04-08T12:10:00-03:00",
      },
      {
        teamSlug: "lighting",
        memberEmail: "joao@greenfield.local",
        roleLabel: "Mesa de luz",
        notes: "Validar nova cena da abertura.",
        confirmationStatus: "confirmed",
        responseNote: "Confirmado com antecedência.",
        respondedAt: "2026-04-08T09:48:00-03:00",
      },
    ],
    assets: [
      {
        kind: "document",
        label: "Roteiro do culto",
        url: "https://example.com/roteiro-culto-12-abr",
        audience: "all",
      },
      {
        kind: "lyric",
        label: "Pack de letras",
        url: "https://example.com/letras-culto-12-abr",
        audience: "all",
      },
      {
        kind: "reference",
        label: "Plano de câmeras",
        url: "https://example.com/cameras-culto-12-abr",
        audience: "leaders",
      },
    ],
    checklistItems: [
      {
        section: "Pré-evento",
        label: "Fechar escaleta final com o pastor e a banda",
        done: true,
        ownerTeamSlug: "broadcast",
      },
      {
        section: "Passagem",
        label: "Conferir line check completo da banda",
        done: true,
        ownerTeamSlug: "audio",
      },
      {
        section: "Operação",
        label: "Validar lower thirds da abertura",
        done: false,
        ownerTeamSlug: "projection",
      },
    ],
  },
  {
    slug: "noite-adoracao-19-abr",
    title: "Noite de Adoração 19/04",
    eventType: "Especial",
    status: "scheduled",
    startsAt: "2026-04-19T19:30:00-03:00",
    endsAt: "2026-04-19T22:00:00-03:00",
    location: "Sede Central",
    notes:
      "Evento com repertório estendido, ministrações mais longas e necessidade de atenção a overrun.",
    operationFocus: "Fechar cobertura mínima e pressionar confirmações pendentes até quarta-feira.",
    requirements: [
      {
        teamSlug: "broadcast",
        requiredCount: 2,
        instructions: "Operação mais enxuta, mas com monitoramento constante do roteiro.",
      },
      {
        teamSlug: "audio",
        requiredCount: 2,
        instructions: "Mesa principal e apoio de palco para mudanças rápidas.",
      },
      {
        teamSlug: "cameras",
        requiredCount: 2,
        instructions: "Cobertura principal e câmera móvel para momentos de oração.",
      },
      {
        teamSlug: "projection",
        requiredCount: 1,
        instructions: "Letras com transição suave e marcações de espontâneo.",
      },
      {
        teamSlug: "lighting",
        requiredCount: 1,
        instructions: "Cenas de adoração e transições mais longas.",
      },
    ],
    assignments: [
      {
        teamSlug: "broadcast",
        memberEmail: "coordinator@greenfield.local",
        roleLabel: "Coordenação e switcher",
        notes: "Segura a chamada geral da noite.",
        confirmationStatus: "confirmed",
        responseNote: "Confirmado.",
        respondedAt: "2026-04-11T10:00:00-03:00",
      },
      {
        teamSlug: "broadcast",
        memberEmail: "debora@greenfield.local",
        roleLabel: "Chamadas e apoio híbrido",
        notes: "Ficar próxima da luz para transições mais longas.",
        confirmationStatus: "confirmed",
        responseNote: "Confirmado.",
        respondedAt: "2026-04-11T10:12:00-03:00",
      },
      {
        teamSlug: "audio",
        memberEmail: "rafael@greenfield.local",
        roleLabel: "Mesa principal",
        notes: "Precisa confirmar folga no fim do mês.",
        confirmationStatus: "pending",
      },
      {
        teamSlug: "cameras",
        memberEmail: "ester@greenfield.local",
        roleLabel: "Câmera principal",
        notes: "Lidera cobertura visual.",
        confirmationStatus: "confirmed",
        responseNote: "Confirmado.",
        respondedAt: "2026-04-11T11:40:00-03:00",
      },
      {
        teamSlug: "cameras",
        memberEmail: "livia@greenfield.local",
        roleLabel: "Câmera 2 em sombra",
        notes: "Entra com acompanhamento próximo.",
        confirmationStatus: "pending",
      },
      {
        teamSlug: "projection",
        memberEmail: "carla@greenfield.local",
        roleLabel: "Lyrics e lower thirds",
        notes: "Assume operação principal.",
        confirmationStatus: "confirmed",
        responseNote: "Confirmado.",
        respondedAt: "2026-04-11T13:10:00-03:00",
      },
      {
        teamSlug: "lighting",
        memberEmail: "joao@greenfield.local",
        roleLabel: "Mesa de luz",
        notes: "Ainda avaliando agenda do sábado.",
        confirmationStatus: "declined",
        responseNote: "Não consigo garantir chegada a tempo.",
        respondedAt: "2026-04-11T14:45:00-03:00",
      },
    ],
    assets: [
      {
        kind: "document",
        label: "Roteiro especial",
        url: "https://example.com/roteiro-noite-adoracao",
        audience: "all",
      },
      {
        kind: "reference",
        label: "Mapa de palco",
        url: "https://example.com/mapa-palco-adoracao",
        audience: "leaders",
      },
    ],
    checklistItems: [
      {
        section: "Pré-evento",
        label: "Fechar duração estimada de cada bloco",
        done: false,
        ownerTeamSlug: "broadcast",
      },
      {
        section: "Operação",
        label: "Separar cena de fundo para ministrações",
        done: false,
        ownerTeamSlug: "lighting",
      },
      {
        section: "Pós-evento",
        label: "Salvar observações sobre overrun",
        done: false,
      },
    ],
  },
  {
    slug: "conferencia-jovens-26-abr",
    title: "Conferência Jovens 26/04",
    eventType: "Conferência",
    status: "draft",
    startsAt: "2026-04-26T17:00:00-03:00",
    endsAt: "2026-04-26T22:30:00-03:00",
    location: "Campus Leste",
    notes:
      "Evento de maior duração com equipe ampliada, dinâmica de palco rápida e captação de testemunhos.",
    operationFocus: "Sair do draft com requisitos fechados e pelo menos 70% da escala lançada.",
    requirements: [
      {
        teamSlug: "broadcast",
        requiredCount: 3,
        instructions: "Coordenação, switcher e operação de GC dedicados.",
      },
      {
        teamSlug: "audio",
        requiredCount: 2,
        instructions: "Mesa principal e técnico de palco.",
      },
      {
        teamSlug: "cameras",
        requiredCount: 3,
        instructions: "Uma câmera principal, uma lateral e uma móvel.",
      },
      {
        teamSlug: "projection",
        requiredCount: 1,
        instructions: "Letras, vídeos e inserts de testemunho.",
      },
      {
        teamSlug: "lighting",
        requiredCount: 1,
        instructions: "Cenas de abertura, pregação e louvor.",
      },
    ],
    assignments: [
      {
        teamSlug: "broadcast",
        memberEmail: "coordinator@greenfield.local",
        roleLabel: "Coordenação geral",
        notes: "Reserva inicial, ainda sem publicação.",
        confirmationStatus: "pending",
      },
      {
        teamSlug: "projection",
        memberEmail: "member@greenfield.local",
        roleLabel: "Projeção e inserts",
        notes: "Operação principal já prevista no draft.",
        confirmationStatus: "pending",
      },
    ],
    assets: [
      {
        kind: "link",
        label: "Pasta de referências visuais",
        url: "https://example.com/referencias-conferencia-jovens",
        audience: "all",
      },
    ],
    checklistItems: [
      {
        section: "Planejamento",
        label: "Fechar mapa de cobertura do campus leste",
        done: false,
      },
      {
        section: "Planejamento",
        label: "Definir janela de passagem por equipe",
        done: false,
      },
    ],
  },
  {
    slug: "culto-base-01-mar",
    title: "Culto Base 01/03",
    eventType: "Culto",
    status: "completed",
    startsAt: "2026-03-01T18:00:00-03:00",
    endsAt: "2026-03-01T20:00:00-03:00",
    location: "Sede Central",
    notes: "Evento já concluído e usado como referência de execução estável.",
    operationFocus: "Evento encerrado com boa cobertura e poucas pendências.",
    requirements: [
      {
        teamSlug: "broadcast",
        requiredCount: 3,
        instructions: "Cobertura base.",
      },
      {
        teamSlug: "audio",
        requiredCount: 2,
        instructions: "Operação completa de áudio.",
      },
      {
        teamSlug: "cameras",
        requiredCount: 2,
        instructions: "Cobertura principal e apoio.",
      },
      {
        teamSlug: "projection",
        requiredCount: 1,
        instructions: "Lyrics e GC.",
      },
      {
        teamSlug: "lighting",
        requiredCount: 1,
        instructions: "Mesa de luz.",
      },
    ],
    assignments: [
      {
        teamSlug: "broadcast",
        memberEmail: "coordinator@greenfield.local",
        roleLabel: "Switcher",
        notes: "Execução estável.",
        confirmationStatus: "confirmed",
        responseNote: "Realizado.",
        respondedAt: "2026-02-26T12:00:00-03:00",
      },
      {
        teamSlug: "broadcast",
        memberEmail: "mariana@greenfield.local",
        roleLabel: "GC",
        notes: "Execução estável.",
        confirmationStatus: "confirmed",
        responseNote: "Realizado.",
        respondedAt: "2026-02-26T12:10:00-03:00",
      },
      {
        teamSlug: "broadcast",
        memberEmail: "debora@greenfield.local",
        roleLabel: "Chamadas",
        notes: "Execução estável.",
        confirmationStatus: "confirmed",
        responseNote: "Realizado.",
        respondedAt: "2026-02-26T12:15:00-03:00",
      },
      {
        teamSlug: "audio",
        memberEmail: "rafael@greenfield.local",
        roleLabel: "Mesa principal",
        notes: "Execução estável.",
        confirmationStatus: "confirmed",
        responseNote: "Realizado.",
        respondedAt: "2026-02-26T12:20:00-03:00",
      },
      {
        teamSlug: "audio",
        memberEmail: "priscila@greenfield.local",
        roleLabel: "Monitoração",
        notes: "Execução estável.",
        confirmationStatus: "confirmed",
        responseNote: "Realizado.",
        respondedAt: "2026-02-26T12:25:00-03:00",
      },
      {
        teamSlug: "cameras",
        memberEmail: "ester@greenfield.local",
        roleLabel: "Câmera 1",
        notes: "Execução estável.",
        confirmationStatus: "confirmed",
        responseNote: "Realizado.",
        respondedAt: "2026-02-26T12:30:00-03:00",
      },
      {
        teamSlug: "cameras",
        memberEmail: "felipe@greenfield.local",
        roleLabel: "Câmera 2",
        notes: "Execução estável.",
        confirmationStatus: "confirmed",
        responseNote: "Realizado.",
        respondedAt: "2026-02-26T12:35:00-03:00",
      },
      {
        teamSlug: "projection",
        memberEmail: "member@greenfield.local",
        roleLabel: "Lyrics",
        notes: "Execução estável.",
        confirmationStatus: "confirmed",
        responseNote: "Realizado.",
        respondedAt: "2026-02-26T12:40:00-03:00",
      },
      {
        teamSlug: "lighting",
        memberEmail: "joao@greenfield.local",
        roleLabel: "Mesa de luz",
        notes: "Execução estável.",
        confirmationStatus: "confirmed",
        responseNote: "Realizado.",
        respondedAt: "2026-02-26T12:45:00-03:00",
      },
    ],
    assets: [
      {
        kind: "document",
        label: "Relatório de referência",
        url: "https://example.com/relatorio-culto-base-01-mar",
        audience: "leaders",
      },
    ],
    checklistItems: [
      {
        section: "Pós-evento",
        label: "Registrar aprendizados na reunião de retrospectiva",
        done: true,
      },
    ],
  },
];
