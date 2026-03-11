import type {
  ExportJob,
  NotificationJob,
  OrganizationBranding,
  OrganizationSettings,
  OrganizationSummary,
} from "@/modules/platform/model/organization";

export type BrandingPresetKey =
  | "mono-coral"
  | "aurora-sage"
  | "conference-night"
  | "chapel-classic"
  | "custom";

export type StarterPackKey =
  | "church-media"
  | "conference-operations"
  | "broadcast-campus"
  | "creative-team";

export interface BrandingPreset {
  key: BrandingPresetKey;
  label: string;
  description: string;
  colors: Pick<
    OrganizationBranding,
    | "accentColor"
    | "accentStrongColor"
    | "backgroundColor"
    | "backgroundSoftColor"
    | "surfaceColor"
    | "surfaceStrongColor"
    | "foregroundColor"
    | "foregroundSoftColor"
  >;
}

export interface StarterPackOption {
  key: StarterPackKey;
  label: string;
  description: string;
  focusPoints: string[];
}

export interface BrandingAuditItem {
  label: string;
  foreground: string;
  background: string;
  ratio: number;
  pass: boolean;
}

export interface BrandingChecklistItem {
  key: string;
  label: string;
  done: boolean;
  detail: string;
}

const MIN_CONTRAST_RATIO = 4.5;

export const brandingPresets: BrandingPreset[] = [
  {
    key: "mono-coral",
    label: "Mono Coral",
    description: "Neutros quentes com destaque coral, base editorial e limpa.",
    colors: {
      accentColor: "#e8623a",
      accentStrongColor: "#cf4f2a",
      backgroundColor: "#fafaf8",
      backgroundSoftColor: "#f5f5f2",
      surfaceColor: "rgba(255,255,255,0.82)",
      surfaceStrongColor: "#ffffff",
      foregroundColor: "#1a1a1a",
      foregroundSoftColor: "#585850",
    },
  },
  {
    key: "aurora-sage",
    label: "Aurora Sage",
    description: "Verde profundo com base clara para times de campus e operação contínua.",
    colors: {
      accentColor: "#2f7f6f",
      accentStrongColor: "#1d5d52",
      backgroundColor: "#f6fbf9",
      backgroundSoftColor: "#eef6f3",
      surfaceColor: "rgba(255,255,255,0.84)",
      surfaceStrongColor: "#ffffff",
      foregroundColor: "#16211d",
      foregroundSoftColor: "#4c5a55",
    },
  },
  {
    key: "conference-night",
    label: "Conference Night",
    description: "Contraste mais alto para eventos especiais, conferências e semana temática.",
    colors: {
      accentColor: "#f39a3c",
      accentStrongColor: "#d87b1d",
      backgroundColor: "#101114",
      backgroundSoftColor: "#191b20",
      surfaceColor: "rgba(29,31,37,0.92)",
      surfaceStrongColor: "#252831",
      foregroundColor: "#f7f4ed",
      foregroundSoftColor: "#c7c1b2",
    },
  },
  {
    key: "chapel-classic",
    label: "Chapel Classic",
    description: "Marfim, vinho e base tradicional para igrejas com comunicação mais sóbria.",
    colors: {
      accentColor: "#8f3d52",
      accentStrongColor: "#72283b",
      backgroundColor: "#faf6f1",
      backgroundSoftColor: "#f2ece4",
      surfaceColor: "rgba(255,255,255,0.88)",
      surfaceStrongColor: "#fffdfa",
      foregroundColor: "#241b1d",
      foregroundSoftColor: "#6a575c",
    },
  },
];

export const starterPackOptions: StarterPackOption[] = [
  {
    key: "church-media",
    label: "Church Media",
    description: "Calendário recorrente, escala voluntária e foco em culto semanal.",
    focusPoints: ["Cultos recorrentes", "Escala de voluntários", "Confirmação rápida"],
  },
  {
    key: "conference-operations",
    label: "Conference Ops",
    description: "Fluxo para temporadas intensas, múltiplos especiais e coordenação diária.",
    focusPoints: ["Eventos especiais", "Operação multi-equipe", "Comunicação intensa"],
  },
  {
    key: "broadcast-campus",
    label: "Broadcast Campus",
    description: "Campus e transmissões com alto peso em broadcast, áudio e redundância.",
    focusPoints: ["Broadcast", "Áudio", "Escala por campus"],
  },
  {
    key: "creative-team",
    label: "Creative Team",
    description: "Uso mais leve para times criativos, conteúdo e operação de estúdio.",
    focusPoints: ["Conteúdo recorrente", "Captação enxuta", "Playbooks criativos"],
  },
];

const segmentContextByPack: Record<StarterPackKey, Array<{ title: string; detail: string }>> = {
  "church-media": [
    {
      title: "Próximo culto em foco",
      detail: "Entrada preparada para cair direto em agenda, escala e confirmação prioritária.",
    },
    {
      title: "Escala sem ruído",
      detail: "Operadores e voluntários enxergam função, horário e contexto do evento logo no primeiro olhar.",
    },
    {
      title: "Cobertura contínua",
      detail: "Recorrência, onboarding e follow-up mantêm a operação viva durante a semana inteira.",
    },
  ],
  "conference-operations": [
    {
      title: "Janelas de operação",
      detail: "Visão rápida do que acontece hoje, amanhã e no pico da conferência.",
    },
    {
      title: "Times em camadas",
      detail: "Coordenação por frente, com comunicação e exports preparados para volume alto.",
    },
    {
      title: "Ritmo de produção",
      detail: "A plataforma organiza anúncio, confirmação e checklist de execução em bloco.",
    },
  ],
  "broadcast-campus": [
    {
      title: "Broadcast primeiro",
      detail: "Entrada destacando direção, áudio e ativos críticos antes do restante da operação.",
    },
    {
      title: "Escala por campus",
      detail: "Branding e comunicação ajustados para estruturas multi-local e repetição semanal.",
    },
    {
      title: "SLA operacional",
      detail: "Alertas e playbooks preservam previsibilidade para transmissões e especiais.",
    },
  ],
  "creative-team": [
    {
      title: "Conteúdo visível",
      detail: "Agenda e operação organizam gravações, roteiros e ativos recorrentes em um fluxo leve.",
    },
    {
      title: "Menos peso administrativo",
      detail: "Experiência prioriza listas curtas, atalhos rápidos e acesso ao que precisa ser entregue.",
    },
    {
      title: "Criar e publicar",
      detail: "Comunicação, exports e branded assets ficam alinhados desde a entrada pública até a operação.",
    },
  ],
};

export function getBrandingPreset(key?: string | null) {
  return brandingPresets.find((preset) => preset.key === key) ?? null;
}

export function applyBrandingPreset(
  branding: OrganizationBranding,
  presetKey: string | null | undefined,
) {
  const preset = getBrandingPreset(presetKey);

  if (!preset) {
    return branding;
  }

  return {
    ...branding,
    ...preset.colors,
    presetKey: preset.key,
  };
}

export function getStarterPackOption(key?: string | null) {
  return starterPackOptions.find((option) => option.key === key) ?? starterPackOptions[0];
}

export function getSegmentContextCards(settings: Pick<OrganizationSettings, "starterPack">) {
  return segmentContextByPack[getStarterPackOption(settings.starterPack).key];
}

export function normalizeDomainHost(value?: string | null) {
  return value?.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "") ?? "";
}

export function normalizeDomainList(value?: string | null) {
  return (value ?? "")
    .split(/[\n,]+/)
    .map((entry) => normalizeDomainHost(entry))
    .filter(Boolean);
}

export function matchesOrganizationDomain(
  settings: Pick<OrganizationSettings, "primaryDomain" | "domainAliases">,
  host?: string | null,
) {
  const normalizedHost = normalizeDomainHost(host);

  if (!normalizedHost) {
    return false;
  }

  const domains = [settings.primaryDomain, ...normalizeDomainList(settings.domainAliases)];
  return domains.map((domain) => normalizeDomainHost(domain)).includes(normalizedHost);
}

export function resolveOrganizationCardByTenantOrHost<T extends {
  slug: string;
  primaryDomain?: string;
  domainAliases?: string;
}>(
  cards: T[],
  options?: {
    tenant?: string | null;
    host?: string | null;
  },
) {
  if (!cards.length) {
    return undefined;
  }

  if (options?.tenant) {
    const byTenant = cards.find((card) => card.slug === options.tenant);

    if (byTenant) {
      return byTenant;
    }
  }

  if (options?.host) {
    const normalizedHost = normalizeDomainHost(options.host);
    const byHost = cards.find((card) =>
      matchesOrganizationDomain(
        {
          primaryDomain: card.primaryDomain ?? "",
          domainAliases: card.domainAliases ?? "",
        },
        normalizedHost,
      ),
    );

    if (byHost) {
      return byHost;
    }
  }

  return cards[0];
}

export function buildCommunicationPreview(
  organization: Pick<OrganizationSummary, "branding" | "settings">,
  kind: NotificationJob["kind"],
  channel: NotificationJob["channel"],
) {
  const kindLabel =
    kind === "announcement"
      ? "Anúncio"
      : kind === "assignment_reminder"
        ? "Lembrete de escala"
        : kind === "digest"
          ? "Digest da coordenação"
          : "Follow-up";
  const subject = `${organization.branding.appName} · ${kindLabel}`;
  const headline =
    kind === "assignment_reminder"
      ? "Sua confirmação precisa avançar hoje"
      : kind === "digest"
        ? "Pulso operacional da semana"
        : kind === "followup"
          ? "Seu próximo passo está pronto"
          : organization.branding.heroTitle;
  const body =
    organization.branding.welcomeMessage ||
    organization.branding.heroSubtitle ||
    organization.settings.primaryUseCase;
  const footer =
    organization.branding.announcementFooter ||
    `Suporte ${organization.settings.supportEmail} · ${organization.branding.appName}`;

  return {
    channelLabel: channel === "whatsapp" ? "WhatsApp" : channel === "internal" ? "Interno" : "Email",
    subject,
    headline,
    body,
    footer,
  };
}

export function buildExportFileName(options: {
  kind: ExportJob["kind"];
  organization: Pick<OrganizationSummary, "slug" | "branding">;
  jobId: string;
}) {
  const prefix = normalizeSlug(
    options.organization.branding.exportPrefix || options.organization.branding.shortName || options.organization.slug,
  );
  const kind = options.kind.replace("_", "-");
  const suffix = options.jobId.replace(/^xjob_/, "");

  return `${prefix}-${kind}-${suffix}.csv`;
}

export function auditBrandingContrast(branding: Pick<
  OrganizationBranding,
  | "accentColor"
  | "accentStrongColor"
  | "backgroundColor"
  | "backgroundSoftColor"
  | "surfaceColor"
  | "surfaceStrongColor"
  | "foregroundColor"
  | "foregroundSoftColor"
>) {
  const audit: BrandingAuditItem[] = [
    measureContrast("Texto principal sobre fundo", branding.foregroundColor, branding.backgroundColor),
    measureContrast("Texto principal sobre surface forte", branding.foregroundColor, branding.surfaceStrongColor, branding.backgroundColor),
    measureContrast("Texto suave sobre fundo soft", branding.foregroundSoftColor, branding.backgroundSoftColor, branding.backgroundColor),
    measureContrast("Accent forte sobre fundo", branding.accentStrongColor, branding.backgroundColor),
    measureContrast("Accent sobre surface", branding.accentColor, branding.surfaceStrongColor, branding.backgroundColor),
  ];

  return {
    items: audit,
    minRatio: Math.min(...audit.map((item) => item.ratio)),
    allPass: audit.every((item) => item.pass),
  };
}

export function buildBrandingChecklist(organization: Pick<OrganizationSummary, "branding" | "settings">) {
  const items: BrandingChecklistItem[] = [
    {
      key: "logoMark",
      label: "Logo mark principal",
      done: Boolean(organization.branding.logoMark.trim().length),
      detail: "Marca básica aplicada no shell e na navegação.",
    },
    {
      key: "logoHorizontalMark",
      label: "Logo horizontal",
      done: Boolean(organization.branding.logoHorizontalMark.trim().length),
      detail: "Wordmark para login, cabeçalhos e comunicação.",
    },
    {
      key: "faviconMark",
      label: "Favicon",
      done: Boolean(organization.branding.faviconMark.trim().length),
      detail: "Ícone de aba, atalhos e domínio publicado.",
    },
    {
      key: "coverImage",
      label: "Cover de entrada",
      done: Boolean(organization.branding.coverImage.trim().length),
      detail: "Imagem para login e entrada pública.",
    },
    {
      key: "welcomeMessage",
      label: "Mensagem de boas-vindas",
      done: Boolean(organization.branding.welcomeMessage.trim().length),
      detail: "Contexto rápido do tenant para a tela de entrada.",
    },
    {
      key: "metadata",
      label: "Metadata pública",
      done:
        Boolean(organization.branding.metadataTitle.trim().length) &&
        Boolean(organization.branding.metadataDescription.trim().length),
      detail: "Título e descrição para host, compartilhamento e indexação.",
    },
    {
      key: "communicationFooter",
      label: "Rodapé de comunicação",
      done: Boolean(organization.branding.announcementFooter.trim().length),
      detail: "Assinatura padrão de anúncios, lembretes e follow-ups.",
    },
    {
      key: "exportPrefix",
      label: "Prefixo de export",
      done: Boolean(organization.branding.exportPrefix.trim().length),
      detail: "Nomenclatura padrão para arquivos entregues pelo tenant.",
    },
    {
      key: "domain",
      label: "Domínio primário",
      done: Boolean(normalizeDomainHost(organization.settings.primaryDomain)),
      detail: "Host principal para resolver branding e metadata automaticamente.",
    },
    {
      key: "starterPack",
      label: "Starter pack",
      done: Boolean(organization.settings.starterPack.trim().length),
      detail: "Segmento operacional padrão para onboarding comercial.",
    },
  ];

  const completed = items.filter((item) => item.done).length;
  const total = items.length;

  return {
    items,
    completed,
    total,
    percent: Math.round((completed / total) * 100),
  };
}

export function buildBrandingMetadata(organization?: Pick<OrganizationSummary, "branding" | "settings"> | null) {
  if (!organization) {
    return {
      title: "White Label Events Platform",
      description:
        "Plataforma white label para operacao de eventos, escalas e equipes com foco em midia de igrejas.",
    };
  }

  return {
    title:
      organization.branding.metadataTitle ||
      organization.branding.appName ||
      "White Label Events Platform",
    description:
      organization.branding.metadataDescription ||
      organization.branding.publicBlurb ||
      organization.settings.primaryUseCase,
  };
}

function measureContrast(
  label: string,
  foreground: string,
  background: string,
  fallbackBase = "#ffffff",
) {
  const foregroundRgb = parseColor(foreground, fallbackBase);
  const backgroundRgb = parseColor(background, fallbackBase);
  const ratio = contrastRatio(foregroundRgb, backgroundRgb);

  return {
    label,
    foreground,
    background,
    ratio,
    pass: ratio >= MIN_CONTRAST_RATIO,
  };
}

function contrastRatio(a: RGB, b: RGB) {
  const lighter = Math.max(relativeLuminance(a), relativeLuminance(b));
  const darker = Math.min(relativeLuminance(a), relativeLuminance(b));
  return Number.parseFloat(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

function relativeLuminance({ r, g, b }: RGB) {
  const channels = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

function parseColor(input: string, baseColor: string): RGB {
  const normalized = input.trim().toLowerCase();

  if (normalized.startsWith("#")) {
    return parseHex(normalized);
  }

  const rgbaMatch = normalized.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+))?\s*\)$/,
  );

  if (rgbaMatch) {
    const color = {
      r: Number.parseInt(rgbaMatch[1], 10),
      g: Number.parseInt(rgbaMatch[2], 10),
      b: Number.parseInt(rgbaMatch[3], 10),
    };
    const alpha = rgbaMatch[4] ? Number.parseFloat(rgbaMatch[4]) : 1;

    if (alpha >= 1) {
      return color;
    }

    return blendColor(color, parseColor(baseColor, "#ffffff"), alpha);
  }

  return parseHex("#ffffff");
}

function parseHex(value: string): RGB {
  const hex = value.replace("#", "");
  const expanded =
    hex.length === 3
      ? hex
          .split("")
          .map((char) => `${char}${char}`)
          .join("")
      : hex;

  if (expanded.length !== 6) {
    return { r: 255, g: 255, b: 255 };
  }

  return {
    r: Number.parseInt(expanded.slice(0, 2), 16),
    g: Number.parseInt(expanded.slice(2, 4), 16),
    b: Number.parseInt(expanded.slice(4, 6), 16),
  };
}

function blendColor(foreground: RGB, background: RGB, alpha: number): RGB {
  return {
    r: Math.round(foreground.r * alpha + background.r * (1 - alpha)),
    g: Math.round(foreground.g * alpha + background.g * (1 - alpha)),
    b: Math.round(foreground.b * alpha + background.b * (1 - alpha)),
  };
}

function normalizeSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
