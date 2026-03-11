import type {
  DeliveryAttempt,
  DeliveryChannelConfig,
  NotificationJob,
  OrganizationDomain,
  OrganizationSummary,
  RolloutEvent,
} from "@/modules/platform/model/organization";
import { normalizeDomainHost } from "./branding-governance";

export interface DeliveryProviderOption {
  key: string;
  label: string;
  channel: DeliveryChannelConfig["channel"];
  stage: "sandbox" | "live";
  description: string;
}

export interface RolloutChecklistItem {
  key: string;
  label: string;
  done: boolean;
  detail: string;
}

export const deliveryProviderOptions: DeliveryProviderOption[] = [
  {
    key: "sandbox-email",
    label: "Sandbox Email",
    channel: "email",
    stage: "sandbox",
    description: "Captura o envio para preview e observabilidade sem depender de provider externo.",
  },
  {
    key: "resend",
    label: "Resend",
    channel: "email",
    stage: "live",
    description: "Entrega transacional simples para domínios já autenticados.",
  },
  {
    key: "smtp",
    label: "SMTP",
    channel: "email",
    stage: "live",
    description: "Conector genérico para infra já existente do cliente.",
  },
  {
    key: "sandbox-whatsapp",
    label: "Sandbox WhatsApp",
    channel: "whatsapp",
    stage: "sandbox",
    description: "Simula os lembretes do canal para validar copy, timing e playbooks.",
  },
  {
    key: "meta-cloud-api",
    label: "Meta Cloud API",
    channel: "whatsapp",
    stage: "live",
    description: "Entrega oficial com templates aprovados e webhook de status.",
  },
  {
    key: "twilio-whatsapp",
    label: "Twilio WhatsApp",
    channel: "whatsapp",
    stage: "live",
    description: "Alternativa com número provisionado e trilha de delivery própria.",
  },
  {
    key: "in-app",
    label: "In-app",
    channel: "internal",
    stage: "live",
    description: "Canal interno do produto para avisos e caixa de entrada operacional.",
  },
];

export function getDeliveryProvidersForChannel(channel: DeliveryChannelConfig["channel"]) {
  return deliveryProviderOptions.filter((provider) => provider.channel === channel);
}

export function getDeliveryProviderLabel(providerKey: string) {
  return deliveryProviderOptions.find((provider) => provider.key === providerKey)?.label ?? providerKey;
}

export function buildDomainVerificationValue(
  organization: Pick<OrganizationSummary, "slug">,
  host: string,
  method: OrganizationDomain["verificationMethod"],
) {
  const normalizedHost = normalizeDomainHost(host);

  if (method === "txt") {
    return `greenfield-verify=${organization.slug}:${normalizedHost}`;
  }

  if (method === "manual") {
    return `validar manualmente o host ${normalizedHost} no tenant ${organization.slug}`;
  }

  return `${organization.slug}.edge.greenfield.app`;
}

export function buildDomainSetupSteps(domain: Pick<OrganizationDomain, "host" | "verificationMethod" | "verificationValue">) {
  if (domain.verificationMethod === "txt") {
    return [
      `Crie um registro TXT para ${domain.host}.`,
      `Use o valor ${domain.verificationValue}.`,
      "Depois marque o domínio como verificado e siga para SSL.",
    ];
  }

  if (domain.verificationMethod === "manual") {
    return [
      `Valide manualmente o host ${domain.host}.`,
      "Use este modo apenas para tenants internos, previews ou hosts de laboratório.",
      "Depois promova o host para live quando o tráfego estiver apontando corretamente.",
    ];
  }

  return [
    `Aponte ${domain.host} para ${domain.verificationValue} via CNAME.`,
    "Espere a propagação DNS e marque o host como verificado.",
    "Quando o SSL estiver ativo, promova para live.",
  ];
}

export function buildRolloutChecklist(options: {
  organization: Pick<OrganizationSummary, "branding" | "settings">;
  domains: OrganizationDomain[];
  channels: DeliveryChannelConfig[];
}) {
  const primaryDomain = options.domains.find((domain) => domain.role === "primary");
  const liveDomain = options.domains.find((domain) => domain.status === "live");
  const liveSslDomain = options.domains.find((domain) => domain.sslStatus === "active");
  const emailChannel = options.channels.find((channel) => channel.channel === "email");
  const whatsappChannel = options.channels.find((channel) => channel.channel === "whatsapp");
  const internalChannel = options.channels.find((channel) => channel.channel === "internal");

  const items: RolloutChecklistItem[] = [
    {
      key: "primary-domain",
      label: "Domínio principal configurado",
      done: Boolean(options.organization.settings.primaryDomain && primaryDomain),
      detail: primaryDomain?.host || "Defina o domínio principal do tenant.",
    },
    {
      key: "live-domain",
      label: "Entrada pública publicada",
      done: Boolean(liveDomain),
      detail: liveDomain?.host || "Publique ao menos um domínio ou alias em live.",
    },
    {
      key: "ssl",
      label: "SSL ativo",
      done: Boolean(liveSslDomain),
      detail: liveSslDomain?.host || "Ative SSL no host que receberá o tráfego principal.",
    },
    {
      key: "email",
      label: "Canal de e-mail pronto",
      done: Boolean(emailChannel && emailChannel.status !== "draft" && emailChannel.fromAddress),
      detail: emailChannel
        ? `${getDeliveryProviderLabel(emailChannel.providerKey)} · ${emailChannel.status}`
        : "Configure um provedor de e-mail.",
    },
    {
      key: "whatsapp",
      label: "Canal de WhatsApp pronto",
      done: Boolean(
        whatsappChannel &&
          whatsappChannel.status !== "draft" &&
          whatsappChannel.fromAddress,
      ),
      detail: whatsappChannel
        ? `${getDeliveryProviderLabel(whatsappChannel.providerKey)} · ${whatsappChannel.status}`
        : "Configure o canal de WhatsApp.",
    },
    {
      key: "internal",
      label: "Canal interno operacional",
      done: Boolean(internalChannel && internalChannel.status !== "draft"),
      detail: internalChannel
        ? `${getDeliveryProviderLabel(internalChannel.providerKey)} · ${internalChannel.status}`
        : "Configure o canal interno.",
    },
    {
      key: "metadata",
      label: "Metadados públicos preenchidos",
      done: Boolean(
        options.organization.branding.metadataTitle &&
          options.organization.branding.metadataDescription,
      ),
      detail:
        options.organization.branding.metadataTitle || "Defina título e descrição pública do tenant.",
    },
    {
      key: "exports",
      label: "Prefixo de export configurado",
      done: Boolean(options.organization.branding.exportPrefix),
      detail:
        options.organization.branding.exportPrefix || "Defina o prefixo de arquivos exportados.",
    },
  ];

  const completed = items.filter((item) => item.done).length;
  const total = items.length;
  const percent = total ? Math.round((completed / total) * 100) : 0;

  return {
    items,
    completed,
    total,
    percent,
  };
}

export function buildDeliveryHealthSnapshot(options: {
  jobs: NotificationJob[];
  attempts: DeliveryAttempt[];
  channels: DeliveryChannelConfig[];
}) {
  const queued = options.jobs.filter((job) => job.status === "queued").length;
  const sentJobs = options.jobs.filter((job) => job.status === "sent").length;
  const failedJobs = options.jobs.filter((job) => job.status === "failed").length;
  const sandboxAttempts = options.attempts.filter((attempt) => attempt.status === "sandbox").length;
  const sentAttempts = options.attempts.filter((attempt) => attempt.status === "sent").length;
  const failedAttempts = options.attempts.filter((attempt) => attempt.status === "failed").length;
  const processedAttempts = sentAttempts + failedAttempts + sandboxAttempts;
  const successRate = processedAttempts
    ? Math.round(((sentAttempts + sandboxAttempts) / processedAttempts) * 100)
    : 0;

  return {
    queued,
    sentJobs,
    failedJobs,
    sandboxAttempts,
    successRate,
    liveChannels: options.channels.filter((channel) => channel.status === "live").length,
    readyChannels: options.channels.filter((channel) => channel.status === "ready").length,
    byChannel: (["email", "whatsapp", "internal"] as const).map((channel) => ({
      channel,
      attempts: options.attempts.filter((attempt) => attempt.channel === channel).length,
      queued: options.jobs.filter((job) => job.channel === channel && job.status === "queued").length,
      failures: options.attempts.filter(
        (attempt) => attempt.channel === channel && attempt.status === "failed",
      ).length,
    })),
  };
}

export function buildOnboardingMoments(options: {
  organization: Pick<OrganizationSummary, "branding" | "settings">;
  domains: OrganizationDomain[];
  channels: DeliveryChannelConfig[];
  rolloutEvents: RolloutEvent[];
}) {
  const baseMoments = options.rolloutEvents.slice(0, 8).map((event) => ({
    id: event.id,
    title: event.summary,
    detail: event.eventKey,
    createdAt: event.createdAt,
  }));

  if (baseMoments.length) {
    return baseMoments;
  }

  return [
    {
      id: "starter-pack",
      title: `Starter pack ${options.organization.settings.starterPack}`,
      detail: options.organization.settings.primaryUseCase,
      createdAt: new Date().toISOString(),
    },
    {
      id: "domain",
      title: options.domains.length
        ? `Domínios preparados: ${options.domains.map((domain) => domain.host).join(", ")}`
        : "Nenhum domínio configurado ainda",
      detail: "Acompanhe domínio, SSL e publicação para começar o rollout.",
      createdAt: new Date().toISOString(),
    },
    {
      id: "channels",
      title: `${options.channels.length} canal(is) de entrega configurado(s)`,
      detail: "E-mail, WhatsApp e interno podem ser ativados gradualmente.",
      createdAt: new Date().toISOString(),
    },
  ];
}
