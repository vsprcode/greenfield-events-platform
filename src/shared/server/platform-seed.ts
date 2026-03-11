import "server-only";

import type { Member } from "@/modules/members/model/member";
import { demoMembers } from "@/modules/members/data/demo-members";
import type { SeedAccessProfile } from "@/modules/auth/data/demo-users";
import { seedAccessProfiles } from "@/modules/auth/data/demo-users";
import { demoEventBlueprints, type DemoEventBlueprint } from "@/modules/events/data/demo-events";
import type { Team } from "@/modules/teams/model/team";
import { demoTeams } from "@/modules/teams/data/demo-teams";
import type { OrganizationBranding, OrganizationSettings } from "@/modules/platform/model/organization";
import type { PlatformRole, UserRole } from "@/modules/auth/model/user-role";

export interface SeedAccountRecord extends SeedAccessProfile {
  platformRole?: PlatformRole;
}

export interface EventTemplateBlueprint {
  slug: string;
  name: string;
  eventType: string;
  titlePattern: string;
  defaultLocation: string;
  operationFocus: string;
  notes: string;
  defaultDurationMinutes: number;
  requirements: Array<{
    teamSlug: string;
    requiredCount: number;
    instructions: string;
  }>;
}

export interface RecurringPatternBlueprint {
  name: string;
  weekday: number;
  startTime: string;
  durationMinutes: number;
  location: string;
  eventType: string;
  templateSlug?: string;
  active: boolean;
}

export interface VolunteerTrackBlueprint {
  teamSlug?: string;
  name: string;
  stageLabel: string;
  description: string;
  targetDays: number;
  shadowEventsRequired: number;
}

export interface NotificationJobBlueprint {
  eventSlug?: string;
  channel: "email" | "whatsapp" | "internal";
  kind: "assignment_reminder" | "digest" | "followup" | "announcement";
  status: "queued" | "sent" | "failed" | "cancelled";
  scheduledFor: string;
  payloadSummary: string;
  processedAt?: string;
}

export interface ExportJobBlueprint {
  requestedByAccountId: string;
  kind: "roster" | "event_ops" | "insights" | "audit";
  status: "queued" | "completed" | "failed";
  fileName?: string;
  completedAt?: string;
}

export interface SeedOrganizationBlueprint {
  slug: string;
  name: string;
  segment: string;
  regionLabel: string;
  defaultTimezone: string;
  branding: OrganizationBranding;
  settings: OrganizationSettings;
  memberships: Array<{
    accountId: string;
    role: UserRole;
    isDefault: boolean;
  }>;
  teams: Team[];
  members: Member[];
  events: DemoEventBlueprint[];
  eventTemplates: EventTemplateBlueprint[];
  recurringPatterns: RecurringPatternBlueprint[];
  volunteerTracks: VolunteerTrackBlueprint[];
  notificationJobs: NotificationJobBlueprint[];
  exportJobs: ExportJobBlueprint[];
}

export interface PlatformSeedData {
  accounts: SeedAccountRecord[];
  organizations: SeedOrganizationBlueprint[];
}

const greenfieldBranding: OrganizationBranding = {
  appName: "Greenfield Eventos",
  shortName: "Greenfield",
  logoMark: "GF",
  logoMarkDark: "",
  logoHorizontalMark: "",
  logoHorizontalMarkDark: "",
  faviconMark: "",
  coverImage: "",
  heroTitle: "Operacao central da equipe de midia",
  heroSubtitle: "Planejamento, escala, confirmacao e operacao sobre uma unica base.",
  welcomeMessage:
    "Entre no tenant central para acompanhar o proximo culto, responder sua escala e manter a cobertura da semana em dia.",
  publicBlurb:
    "Plataforma white label para equipes de midia com foco em agenda, escala, confirmacao e operacao de cultos.",
  metadataTitle: "Greenfield Eventos | Operacao de midia",
  metadataDescription:
    "Workspace white label da Greenfield para escalar, confirmar e operar equipes de midia em igrejas.",
  announcementFooter: "Equipe Greenfield Eventos · suporte@greenfield.local",
  exportPrefix: "greenfield",
  presetKey: "mono-coral",
  accentColor: "#e8623a",
  accentStrongColor: "#cf4f2a",
  backgroundColor: "#fafaf8",
  backgroundSoftColor: "#f5f5f2",
  surfaceColor: "rgba(255,255,255,0.82)",
  surfaceStrongColor: "#ffffff",
  foregroundColor: "#1a1a1a",
  foregroundSoftColor: "#585850",
};

const greenfieldSettings: OrganizationSettings = {
  teamLabel: "Equipe",
  teamLabelPlural: "Equipes",
  memberLabel: "Membro",
  memberLabelPlural: "Membros",
  eventLabel: "Evento",
  eventLabelPlural: "Eventos",
  scheduleLabel: "Escala",
  serviceLabel: "Culto",
  primaryUseCase: "Midia de igreja com calendario recorrente e equipes voluntarias.",
  supportEmail: "suporte@greenfield.local",
  defaultVenue: "Sede Central",
  primaryDomain: "greenfield.local",
  domainAliases: "greenfield-central.local\nlocalhost:3008",
  starterPack: "church-media",
  enableAutomation: true,
  enableNotifications: true,
  enableTrainingTracks: true,
  enableExports: true,
};

const auroraBranding: OrganizationBranding = {
  appName: "Aurora Teams",
  shortName: "Aurora",
  logoMark: "AU",
  logoMarkDark: "",
  logoHorizontalMark: "",
  logoHorizontalMarkDark: "",
  faviconMark: "",
  coverImage: "",
  heroTitle: "Coordene cultos, conferencias e times com menos friccao",
  heroSubtitle: "White label multi-igreja com identidade propria e mesma base funcional.",
  welcomeMessage:
    "A Aurora usa a mesma base do produto com identidade propria, recorrencia forte e contexto de campus unico.",
  publicBlurb:
    "Tenant white label para midia de igreja com linguagem de campus, cobertura recorrente e playbooks de operacao.",
  metadataTitle: "Aurora Teams | Campus e broadcast",
  metadataDescription:
    "Tenant Aurora para organizar times, broadcast e cultos recorrentes com branding proprio.",
  announcementFooter: "Aurora Teams · operacao@aurora.local",
  exportPrefix: "aurora",
  presetKey: "aurora-sage",
  accentColor: "#2f7f6f",
  accentStrongColor: "#1d5d52",
  backgroundColor: "#f6fbf9",
  backgroundSoftColor: "#eef6f3",
  surfaceColor: "rgba(255,255,255,0.84)",
  surfaceStrongColor: "#ffffff",
  foregroundColor: "#16211d",
  foregroundSoftColor: "#4c5a55",
};

const auroraSettings: OrganizationSettings = {
  teamLabel: "Time",
  teamLabelPlural: "Times",
  memberLabel: "Voluntario",
  memberLabelPlural: "Voluntarios",
  eventLabel: "Programacao",
  eventLabelPlural: "Programacoes",
  scheduleLabel: "Escala",
  serviceLabel: "Culto",
  primaryUseCase: "Operacao de midia com campus unico, cultos recorrentes e formacao ativa.",
  supportEmail: "operacao@aurora.local",
  defaultVenue: "Campus Aurora",
  primaryDomain: "aurora.local",
  domainAliases: "aurora-media.local",
  starterPack: "broadcast-campus",
  enableAutomation: true,
  enableNotifications: true,
  enableTrainingTracks: true,
  enableExports: true,
};

function mapGreenfieldLinkedAccount(email: string) {
  if (email === "coordinator@greenfield.local") {
    return "account_greenfield_coordinator";
  }

  if (email === "member@greenfield.local") {
    return "account_greenfield_member";
  }

  return undefined;
}

function mapAuroraLinkedAccount(email: string) {
  if (email === "coordinator@aurora.local") {
    return "account_aurora_coordinator";
  }

  if (email === "member@aurora.local") {
    return "account_aurora_member";
  }

  return undefined;
}

function replaceEmailDomain(email: string, domain: string) {
  const [localPart] = email.split("@");
  return `${localPart}@${domain}`;
}

function cloneAuroraTeams() {
  return demoTeams.map<Team>((team) => ({
    ...team,
    id: `aurora_${team.id}`,
    lead:
      team.slug === "broadcast"
        ? "Daniela Prado"
        : team.slug === "audio"
          ? "Murilo Campos"
          : team.slug === "cameras"
            ? "Bianca Salles"
            : team.slug === "projection"
              ? "Marcos Vidal"
              : "Guilherme Teixeira",
    focusLabel:
      team.slug === "broadcast"
        ? "Cobertura recorrente de cultos e especiais da Aurora"
        : `${team.focusLabel} em ritmo de campus unico`,
  }));
}

function cloneAuroraMembers() {
  return demoMembers.map<Member>((member) => {
    const email = replaceEmailDomain(member.email, "aurora.local");

    return {
      ...member,
      id: `aurora_${member.id}`,
      email,
      primaryTeamId: `aurora_${member.primaryTeamId}`,
      teamIds: member.teamIds.map((teamId) => `aurora_${teamId}`),
      linkedUserId: mapAuroraLinkedAccount(email),
      note:
        member.email === "coordinator@greenfield.local"
          ? "Coordena a operacao central da Aurora e fecha o plano semanal."
          : member.email === "member@greenfield.local"
            ? "Base confiavel para lyrics, GC e apoio de palco na Aurora."
            : member.note,
      nextAvailabilityLabel:
        member.email === "coordinator@greenfield.local"
          ? "Livre para os proximos dois cultos e conferencias da casa"
          : member.nextAvailabilityLabel,
    };
  });
}

function cloneAuroraEvents() {
  return demoEventBlueprints.map<DemoEventBlueprint>((event, index) => ({
    ...event,
    slug: `aurora-${event.slug}`,
    title: event.title.replace("Culto", "Culto Aurora").replace("Noite", "Noite Aurora"),
    startsAt: shiftIsoDate(event.startsAt, 7 + index * 2),
    endsAt: shiftIsoDate(event.endsAt, 7 + index * 2),
    location: event.location.replace("Sede Central", "Campus Aurora"),
    notes: `${event.notes} Operacao adaptada para o contexto Aurora.`,
    operationFocus: `${event.operationFocus} Priorizar comunicacao enxuta entre palco e broadcast.`,
    assignments: event.assignments.map((assignment) => ({
      ...assignment,
      memberEmail: replaceEmailDomain(assignment.memberEmail, "aurora.local"),
    })),
  }));
}

function shiftIsoDate(value: string, days: number) {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

const greenfieldTemplates: EventTemplateBlueprint[] = [
  {
    slug: "culto-domingo",
    name: "Culto de domingo",
    eventType: "Culto",
    titlePattern: "Culto Domingo",
    defaultLocation: "Sede Central",
    operationFocus: "Garantir estabilidade de broadcast, audio e roteiro visual.",
    notes: "Template base para cultos regulares com equipe completa.",
    defaultDurationMinutes: 135,
    requirements: [
      { teamSlug: "broadcast", requiredCount: 3, instructions: "Switcher, GC e coordenacao." },
      { teamSlug: "audio", requiredCount: 2, instructions: "Mesa principal e monitoracao." },
      { teamSlug: "cameras", requiredCount: 2, instructions: "Camera 1 e camera 2." },
      { teamSlug: "projection", requiredCount: 1, instructions: "Lyrics e GC." },
      { teamSlug: "lighting", requiredCount: 1, instructions: "Cenas base e transicoes." },
    ],
  },
  {
    slug: "podcast-semanal",
    name: "Podcast semanal",
    eventType: "Conteudo",
    titlePattern: "Podcast Midia",
    defaultLocation: "Sala de conteudo",
    operationFocus: "Captacao enxuta, roteiro claro e fechamento rapido de assets.",
    notes: "Modelo para gravacoes internas, devocionais e conteudo recorrente.",
    defaultDurationMinutes: 60,
    requirements: [
      { teamSlug: "broadcast", requiredCount: 1, instructions: "Direcao e gravacao." },
      { teamSlug: "audio", requiredCount: 1, instructions: "Capitacao e limpeza basica." },
      { teamSlug: "cameras", requiredCount: 1, instructions: "Frame e apoio visual." },
    ],
  },
];

const auroraTemplates: EventTemplateBlueprint[] = [
  {
    slug: "culto-campus",
    name: "Culto campus",
    eventType: "Culto",
    titlePattern: "Culto Aurora",
    defaultLocation: "Campus Aurora",
    operationFocus: "Operacao com playbook padrao, time reduzido e resposta rapida.",
    notes: "Template base do campus com linguagem Aurora.",
    defaultDurationMinutes: 120,
    requirements: [
      { teamSlug: "broadcast", requiredCount: 2, instructions: "Direcao central e GC." },
      { teamSlug: "audio", requiredCount: 2, instructions: "Mesa e monitoracao." },
      { teamSlug: "cameras", requiredCount: 2, instructions: "Cobranca principal do palco." },
      { teamSlug: "projection", requiredCount: 1, instructions: "Lyrics e conteudos." },
    ],
  },
  {
    slug: "noite-especial",
    name: "Noite especial",
    eventType: "Especial",
    titlePattern: "Noite Aurora",
    defaultLocation: "Campus Aurora",
    operationFocus: "Cuidar de pacing, cues e follow-up de confirmacao.",
    notes: "Template para adocao rapida em conferencias, vigilia e adocao especial.",
    defaultDurationMinutes: 150,
    requirements: [
      { teamSlug: "broadcast", requiredCount: 2, instructions: "Direcao e contingencia." },
      { teamSlug: "audio", requiredCount: 2, instructions: "Mesa principal e palco." },
      { teamSlug: "cameras", requiredCount: 2, instructions: "Camera fixa e movel." },
      { teamSlug: "lighting", requiredCount: 1, instructions: "Cena base da casa." },
    ],
  },
];

export function buildPlatformSeed(): PlatformSeedData {
  const accounts: SeedAccountRecord[] = seedAccessProfiles.map((profile) => ({
    ...profile,
    platformRole:
      profile.id === "account_platform_admin" ? "platform_admin" : undefined,
  }));

  const greenfieldMembers = demoMembers.map<Member>((member) => ({
    ...member,
    linkedUserId: mapGreenfieldLinkedAccount(member.email),
  }));
  const auroraMembers = cloneAuroraMembers();

  return {
    accounts,
    organizations: [
      {
        slug: "greenfield-central",
        name: "Greenfield Central",
        segment: "church-media",
        regionLabel: "Sao Paulo",
        defaultTimezone: "America/Sao_Paulo",
        branding: greenfieldBranding,
        settings: greenfieldSettings,
        memberships: [
          { accountId: "account_platform_admin", role: "admin", isDefault: true },
          { accountId: "account_greenfield_coordinator", role: "coordinator", isDefault: true },
          { accountId: "account_greenfield_member", role: "member", isDefault: true },
        ],
        teams: demoTeams,
        members: greenfieldMembers,
        events: demoEventBlueprints,
        eventTemplates: greenfieldTemplates,
        recurringPatterns: [
          {
            name: "Domingos 18h",
            weekday: 0,
            startTime: "18:00",
            durationMinutes: 135,
            location: "Sede Central",
            eventType: "Culto",
            templateSlug: "culto-domingo",
            active: true,
          },
          {
            name: "Podcast de quarta",
            weekday: 3,
            startTime: "20:00",
            durationMinutes: 60,
            location: "Sala de conteudo",
            eventType: "Conteudo",
            templateSlug: "podcast-semanal",
            active: true,
          },
        ],
        volunteerTracks: [
          {
            teamSlug: "broadcast",
            name: "Broadcast Starter",
            stageLabel: "Sombra orientada",
            description: "Dois cultos ao lado do switcher e um checklist completo de cues.",
            targetDays: 21,
            shadowEventsRequired: 2,
          },
          {
            teamSlug: "audio",
            name: "Audio Ramp-up",
            stageLabel: "Operacao assistida",
            description: "Treino de line check, patch e monitoracao com lider do time.",
            targetDays: 30,
            shadowEventsRequired: 3,
          },
        ],
        notificationJobs: [
          {
            eventSlug: "culto-domingo-12-abr",
            channel: "whatsapp",
            kind: "assignment_reminder",
            status: "queued",
            scheduledFor: "2026-04-09T10:00:00-03:00",
            payloadSummary: "Lembrete automatico para pendencias do culto de domingo.",
          },
          {
            channel: "email",
            kind: "digest",
            status: "sent",
            scheduledFor: "2026-04-07T08:00:00-03:00",
            payloadSummary: "Digest semanal de cobertura enviado para coordenacao.",
            processedAt: "2026-04-07T08:01:00-03:00",
          },
        ],
        exportJobs: [
          {
            requestedByAccountId: "account_platform_admin",
            kind: "audit",
            status: "completed",
            fileName: "greenfield-audit-apr.csv",
            completedAt: "2026-04-07T09:10:00-03:00",
          },
        ],
      },
      {
        slug: "aurora-media",
        name: "Comunidade Aurora",
        segment: "church-media",
        regionLabel: "Campinas",
        defaultTimezone: "America/Sao_Paulo",
        branding: auroraBranding,
        settings: auroraSettings,
        memberships: [
          { accountId: "account_platform_admin", role: "admin", isDefault: false },
          { accountId: "account_aurora_coordinator", role: "coordinator", isDefault: true },
          { accountId: "account_aurora_member", role: "member", isDefault: true },
        ],
        teams: cloneAuroraTeams(),
        members: auroraMembers,
        events: cloneAuroraEvents(),
        eventTemplates: auroraTemplates,
        recurringPatterns: [
          {
            name: "Culto campus 19h",
            weekday: 0,
            startTime: "19:00",
            durationMinutes: 120,
            location: "Campus Aurora",
            eventType: "Culto",
            templateSlug: "culto-campus",
            active: true,
          },
          {
            name: "Noite de adocao",
            weekday: 4,
            startTime: "20:00",
            durationMinutes: 150,
            location: "Campus Aurora",
            eventType: "Especial",
            templateSlug: "noite-especial",
            active: true,
          },
        ],
        volunteerTracks: [
          {
            teamSlug: "projection",
            name: "Lyrics Express",
            stageLabel: "Operador guiado",
            description: "Dois ensaios guiados e um culto completo em dupla.",
            targetDays: 14,
            shadowEventsRequired: 2,
          },
          {
            teamSlug: "cameras",
            name: "Camera Lead",
            stageLabel: "Cobertura principal",
            description: "Formacao para camera fixa e leitura de cue do switcher.",
            targetDays: 28,
            shadowEventsRequired: 3,
          },
        ],
        notificationJobs: [
          {
            eventSlug: "aurora-culto-domingo-12-abr",
            channel: "whatsapp",
            kind: "assignment_reminder",
            status: "queued",
            scheduledFor: "2026-04-16T10:30:00-03:00",
            payloadSummary: "Lembrete de confirmacao para o culto Aurora do proximo domingo.",
          },
        ],
        exportJobs: [
          {
            requestedByAccountId: "account_platform_admin",
            kind: "insights",
            status: "queued",
          },
        ],
      },
    ],
  };
}
