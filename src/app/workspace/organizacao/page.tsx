import { Layers3, Paintbrush, RefreshCcw, Sparkles } from "lucide-react";
import { requirePermission, requireSession } from "@/modules/auth/server/session";
import {
  applyBrandingPresetAction,
  createEventTemplateAction,
  createRecurringPatternAction,
  createVolunteerTrackAction,
  completeExportJobsAction,
  generateRecurringEventAction,
  processNotificationJobsAction,
  requestExportJobAction,
  rollbackBrandingRevisionAction,
  updateOrganizationBrandingAction,
  updateOrganizationSettingsAction,
} from "@/modules/platform/server/actions";
import {
  getOrganizationSummary,
  listBrandingRevisions,
  listEventTemplates,
  listExportJobs,
  listNotificationJobs,
  listOrganizationsOverview,
  listRecurringPatterns,
  listVolunteerTracks,
} from "@/modules/platform/server/organization-store";
import { listTeamOptions } from "@/modules/members/server/people-store";
import {
  auditBrandingContrast,
  brandingPresets,
  buildBrandingChecklist,
  buildCommunicationPreview,
  getStarterPackOption,
  starterPackOptions,
} from "@/modules/platform/lib/branding-governance";
import { OrganizationCover } from "@/shared/components/organization-cover";
import { PageIntro } from "@/shared/components/page-intro";
import { OrganizationLogoMark } from "@/shared/components/organization-logo-mark";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Field, Input, Select, Textarea } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";
import { cn } from "@/shared/lib/cn";

const feedbackMessages: Record<
  string,
  { title: string; description: string; tone: "success" | "error" }
> = {
  "branding-updated": {
    title: "Branding atualizada",
    description: "A identidade visual do tenant foi persistida e a sessao ativa foi sincronizada.",
    tone: "success",
  },
  "preset-applied": {
    title: "Preset aplicado",
    description: "A paleta e os tokens principais foram ajustados para o tenant.",
    tone: "success",
  },
  "branding-rolled-back": {
    title: "Checkpoint restaurado",
    description: "O branding voltou para uma versão anterior e a sessão foi sincronizada.",
    tone: "success",
  },
  "branding-contrast-error": {
    title: "Contraste insuficiente",
    description: "A combinação de cores não passou na auditoria mínima de contraste. Ajuste a paleta antes de publicar.",
    tone: "error",
  },
  "settings-updated": {
    title: "Configuracao salva",
    description: "Terminologia, flags e parametros do tenant foram atualizados.",
    tone: "success",
  },
  "template-created": {
    title: "Template criado",
    description: "Acelerador operacional disponivel para novos eventos.",
    tone: "success",
  },
  "pattern-created": {
    title: "Padrao recorrente criado",
    description: "O tenant agora pode gerar eventos futuros a partir desse padrao.",
    tone: "success",
  },
  "pattern-generated": {
    title: "Evento gerado",
    description: "Um novo evento recorrente foi criado no modulo de eventos.",
    tone: "success",
  },
  "track-created": {
    title: "Trilha criada",
    description: "O onboarding operacional ganhou uma nova trilha de formacao.",
    tone: "success",
  },
  "jobs-processed": {
    title: "Jobs processados",
    description: "A fila de notificacoes foi marcada como enviada.",
    tone: "success",
  },
  "export-requested": {
    title: "Export solicitado",
    description: "O job de export entrou na fila operacional.",
    tone: "success",
  },
  "export-completed": {
    title: "Exports concluidos",
    description: "Os exports pendentes foram fechados com nome de arquivo gerado.",
    tone: "success",
  },
  "organization-error": {
    title: "Nao foi possivel concluir a acao",
    description: "Verifique os campos e tente novamente. Se persistir, ajuste o payload da acao.",
    tone: "error",
  },
};

interface OrganizationPageProps {
  searchParams?: Promise<{
    feedback?: string | string[];
  }>;
}

export default async function WorkspaceOrganizationPage({
  searchParams,
}: OrganizationPageProps) {
  const session = await requirePermission("organization.manage");
  const currentSession = await requireSession();
  const params = searchParams ? await searchParams : undefined;
  const feedback = getSingleValue(params?.feedback);
  const message = feedback ? feedbackMessages[feedback] : null;
  const organization = await getOrganizationSummary(session.organization.id);
  const templates = await listEventTemplates(session.organization.id);
  const recurringPatterns = await listRecurringPatterns(session.organization.id);
  const volunteerTracks = await listVolunteerTracks(session.organization.id);
  const notificationJobs = await listNotificationJobs({
    organizationId: session.organization.id,
    limit: 8,
  });
  const exportJobs = await listExportJobs({
    organizationId: session.organization.id,
    limit: 8,
  });
  const brandingRevisions = await listBrandingRevisions(session.organization.id);
  const teamOptions = await listTeamOptions(session.organization.id);
  const checklist = buildBrandingChecklist(organization);
  const contrastAudit = auditBrandingContrast(organization.branding);
  const emailPreview = buildCommunicationPreview(organization, "announcement", "email");
  const whatsappPreview = buildCommunicationPreview(
    organization,
    "assignment_reminder",
    "whatsapp",
  );
  const activeStarterPack = getStarterPackOption(organization.settings.starterPack);
  const manualLogoMarkValue = organization.branding.logoMark;
  const manualLogoMarkDarkValue = organization.branding.logoMarkDark;
  const manualLogoHorizontalValue = organization.branding.logoHorizontalMark;
  const manualLogoHorizontalDarkValue = organization.branding.logoHorizontalMarkDark;
  const manualFaviconMarkValue = organization.branding.faviconMark;
  const manualCoverImageValue = organization.branding.coverImage;
  const organizationsOverview =
    currentSession.user.platformRole === "platform_admin"
      ? await listOrganizationsOverview()
      : [];

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Organizacao"
        title="White label engine, recorrencia e aceleradores do tenant"
        description="As Releases 2 e 3 moram aqui: identidade, terminologia, templates, recorrencia, trilhas e a camada de operacao configuravel por organizacao."
      />

      {message ? (
        <section
          className={cn(
            "rounded-[1.5rem] border px-5 py-4",
            message.tone === "success"
              ? "border-emerald-200 bg-emerald-50/90 text-emerald-800"
              : "border-rose-200 bg-rose-50/90 text-rose-800",
          )}
        >
          <p className="text-sm font-semibold">{message.title}</p>
          <p className="mt-2 text-sm leading-7">{message.description}</p>
        </section>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-4">
        <MetricCard
          label="Templates"
          value={`${templates.length}`}
          description="Pacotes operacionais reutilizaveis por tenant."
        />
        <MetricCard
          label="Padroes recorrentes"
          value={`${recurringPatterns.length}`}
          description="Geradores de eventos futuros baseados em rotina."
        />
        <MetricCard
          label="Trilhas"
          value={`${volunteerTracks.length}`}
          description="Onboarding e shadowing por contexto operacional."
        />
        <MetricCard
          label="Jobs na fila"
          value={`${notificationJobs.filter((job) => job.status === "queued").length + exportJobs.filter((job) => job.status === "queued").length}`}
          description="Comunicacao e exports ainda pendentes para este tenant."
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <Paintbrush size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Branding do tenant</p>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            {organization.branding.appName}
          </h2>
          <p className="mt-3 text-sm leading-7 text-stone-600">
            Ajuste a identidade do tenant sem tocar na regra de negocio nem nas funcionalidades do produto.
          </p>
          <div className="surface-card-muted mt-5 rounded-[1.35rem] p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Presets visuais e readiness
                </p>
                <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">
                  Use presets para acelerar a paleta e publique só quando checklist e contraste estiverem saudáveis.
                </p>
              </div>
              <Badge tone={checklist.percent >= 80 ? "success" : "warning"}>
                {checklist.percent}% completo
              </Badge>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {brandingPresets.map((preset) => (
                <form key={preset.key} action={applyBrandingPresetAction}>
                  <input type="hidden" name="presetKey" value={preset.key} />
                  <button
                    type="submit"
                    className="w-full rounded-[1.2rem] border border-[var(--line)] bg-[var(--surface-strong)] p-4 text-left transition-colors hover:border-[var(--accent)]"
                  >
                    <div className="flex gap-2">
                      {[
                        preset.colors.accentColor,
                        preset.colors.backgroundColor,
                        preset.colors.surfaceStrongColor,
                        preset.colors.foregroundColor,
                      ].map((color) => (
                        <span
                          key={color}
                          className="h-6 w-6 rounded-full border border-black/10"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">
                      {preset.label}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-[var(--foreground-soft)]">
                      {preset.description}
                    </p>
                  </button>
                </form>
              ))}
            </div>
          </div>
          <form action={updateOrganizationBrandingAction} className="mt-5 grid gap-4">
            <input
              type="hidden"
              name="currentLogoMark"
              value={organization.branding.logoMark}
            />
            <input
              type="hidden"
              name="currentFaviconMark"
              value={organization.branding.faviconMark}
            />
            <input
              type="hidden"
              name="currentLogoMarkDark"
              value={organization.branding.logoMarkDark}
            />
            <input
              type="hidden"
              name="currentLogoHorizontalMark"
              value={organization.branding.logoHorizontalMark}
            />
            <input
              type="hidden"
              name="currentLogoHorizontalMarkDark"
              value={organization.branding.logoHorizontalMarkDark}
            />
            <input
              type="hidden"
              name="currentCoverImage"
              value={organization.branding.coverImage}
            />
            <div className="surface-card-muted rounded-[1.35rem] p-4">
              <div className="grid gap-4">
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Assets de marca atuais
                  </p>
                  <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">
                    Prefira SVG para logos e favicon. Também aceitamos PNG, JPG, WEBP e ICO.
                    Os arquivos ficam servidos pela plataforma e passam a valer para shell,
                    login, favicon e próximos pontos de entrada do tenant.
                  </p>
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  <BrandPreviewTile
                    label="Logo mark"
                    description="Versão principal para navegação e shell."
                    preview={
                      <OrganizationLogoMark
                        logoMark={organization.branding.logoMark}
                        shortName={organization.branding.shortName}
                        alt={`Logo de ${organization.branding.appName}`}
                        className="h-16 w-16 shrink-0"
                        imageClassName="p-2"
                        fallbackClassName="text-base"
                      />
                    }
                  />
                  <BrandPreviewTile
                    label="Logo mark dark"
                    description="Variação usada em superfícies escuras."
                    surfaceClassName="bg-[#141412] text-white"
                    preview={
                      <OrganizationLogoMark
                        logoMark={
                          organization.branding.logoMarkDark || organization.branding.logoMark
                        }
                        shortName={organization.branding.shortName}
                        alt={`Logo dark de ${organization.branding.appName}`}
                        className="h-16 w-16 shrink-0 border-white/10 bg-white/96"
                        imageClassName="p-2"
                        fallbackClassName="text-base text-stone-900"
                      />
                    }
                  />
                  <BrandPreviewTile
                    label="Logo horizontal"
                    description="Wordmark para login, cabeçalhos e comunicação."
                    preview={
                      <OrganizationLogoMark
                        logoMark={
                          organization.branding.logoHorizontalMark || organization.branding.logoMark
                        }
                        shortName={organization.branding.appName}
                        alt={`Logo horizontal de ${organization.branding.appName}`}
                        className="h-14 w-full max-w-[15rem]"
                        imageClassName="p-2"
                        fallbackClassName="px-4 text-base"
                        fallbackUppercase={false}
                      />
                    }
                  />
                  <BrandPreviewTile
                    label="Logo horizontal dark"
                    description="Wordmark para dark mode e composições escuras."
                    surfaceClassName="bg-[#141412] text-white"
                    preview={
                      <OrganizationLogoMark
                        logoMark={
                          organization.branding.logoHorizontalMarkDark ||
                          organization.branding.logoHorizontalMark ||
                          organization.branding.logoMarkDark ||
                          organization.branding.logoMark
                        }
                        shortName={organization.branding.appName}
                        alt={`Logo horizontal dark de ${organization.branding.appName}`}
                        className="h-14 w-full max-w-[15rem] border-white/10 bg-white/96"
                        imageClassName="p-2"
                        fallbackClassName="px-4 text-base text-stone-900"
                        fallbackUppercase={false}
                      />
                    }
                  />
                  <BrandPreviewTile
                    label="Favicon"
                    description="Aba, atalhos e favoritos."
                    preview={
                      <OrganizationLogoMark
                        logoMark={organization.branding.faviconMark}
                        shortName={organization.branding.shortName.slice(0, 1)}
                        alt={`Favicon de ${organization.branding.appName}`}
                        className="h-12 w-12 shrink-0"
                        imageClassName="p-2"
                        fallbackClassName="text-sm"
                      />
                    }
                  />
                </div>
                <OrganizationCover
                  coverImage={organization.branding.coverImage}
                  title={organization.branding.heroTitle}
                  subtitle={organization.branding.heroSubtitle}
                />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="App name">
                <Input name="appName" defaultValue={organization.branding.appName} />
              </Field>
              <Field label="Short name">
                <Input name="shortName" defaultValue={organization.branding.shortName} />
              </Field>
              <Field label="Preset key">
                <Select name="presetKey" defaultValue={organization.branding.presetKey}>
                  <option value="custom">custom</option>
                  {brandingPresets.map((preset) => (
                    <option key={preset.key} value={preset.key}>
                      {preset.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Export prefix">
                <Input name="exportPrefix" defaultValue={organization.branding.exportPrefix} />
              </Field>
              <Field label="Logo mark upload">
                <Input
                  type="file"
                  name="logoMarkFile"
                  accept="image/svg+xml,image/png,image/jpeg,image/webp,.svg,.png,.jpg,.jpeg,.webp"
                />
              </Field>
              <Field label="Logo mark fallback / URL">
                <Input
                  name="logoMarkText"
                  defaultValue={manualLogoMarkValue}
                  placeholder={organization.branding.shortName}
                />
              </Field>
              <Field label="Logo mark dark upload">
                <Input
                  type="file"
                  name="logoMarkDarkFile"
                  accept="image/svg+xml,image/png,image/jpeg,image/webp,.svg,.png,.jpg,.jpeg,.webp"
                />
              </Field>
              <Field label="Logo mark dark URL / fallback">
                <Input
                  name="logoMarkDarkText"
                  defaultValue={manualLogoMarkDarkValue}
                  placeholder="/api/branding/... ou initials"
                />
              </Field>
              <Field label="Logo horizontal upload">
                <Input
                  type="file"
                  name="logoHorizontalMarkFile"
                  accept="image/svg+xml,image/png,image/jpeg,image/webp,.svg,.png,.jpg,.jpeg,.webp"
                />
              </Field>
              <Field label="Logo horizontal URL / fallback">
                <Input
                  name="logoHorizontalMarkText"
                  defaultValue={manualLogoHorizontalValue}
                  placeholder="/api/branding/... ou nome da marca"
                />
              </Field>
              <Field label="Logo horizontal dark upload">
                <Input
                  type="file"
                  name="logoHorizontalMarkDarkFile"
                  accept="image/svg+xml,image/png,image/jpeg,image/webp,.svg,.png,.jpg,.jpeg,.webp"
                />
              </Field>
              <Field label="Logo horizontal dark URL / fallback">
                <Input
                  name="logoHorizontalMarkDarkText"
                  defaultValue={manualLogoHorizontalDarkValue}
                  placeholder="/api/branding/... ou nome da marca"
                />
              </Field>
              <Field label="Favicon upload">
                <Input
                  type="file"
                  name="faviconMarkFile"
                  accept="image/svg+xml,image/png,image/x-icon,image/vnd.microsoft.icon,image/jpeg,image/webp,.svg,.png,.ico,.jpg,.jpeg,.webp"
                />
              </Field>
              <Field label="Favicon URL">
                <Input
                  name="faviconMarkText"
                  defaultValue={manualFaviconMarkValue}
                  placeholder="/api/branding/... ou https://..."
                />
              </Field>
              <Field label="Cover image upload">
                <Input
                  type="file"
                  name="coverImageFile"
                  accept="image/svg+xml,image/png,image/jpeg,image/webp,.svg,.png,.jpg,.jpeg,.webp"
                />
              </Field>
              <Field label="Cover image URL">
                <Input
                  name="coverImageText"
                  defaultValue={manualCoverImageValue}
                  placeholder="/api/branding/... ou https://..."
                />
              </Field>
              <Field label="Accent">
                <Input name="accentColor" defaultValue={organization.branding.accentColor} />
              </Field>
              <Field label="Accent strong">
                <Input
                  name="accentStrongColor"
                  defaultValue={organization.branding.accentStrongColor}
                />
              </Field>
              <Field label="Background">
                <Input
                  name="backgroundColor"
                  defaultValue={organization.branding.backgroundColor}
                />
              </Field>
              <Field label="Background soft">
                <Input
                  name="backgroundSoftColor"
                  defaultValue={organization.branding.backgroundSoftColor}
                />
              </Field>
              <Field label="Surface">
                <Input name="surfaceColor" defaultValue={organization.branding.surfaceColor} />
              </Field>
              <Field label="Surface strong">
                <Input
                  name="surfaceStrongColor"
                  defaultValue={organization.branding.surfaceStrongColor}
                />
              </Field>
              <Field label="Foreground">
                <Input
                  name="foregroundColor"
                  defaultValue={organization.branding.foregroundColor}
                />
              </Field>
              <Field label="Foreground soft">
                <Input
                  name="foregroundSoftColor"
                  defaultValue={organization.branding.foregroundSoftColor}
                />
              </Field>
            </div>
            <Field label="Hero title">
              <Input name="heroTitle" defaultValue={organization.branding.heroTitle} />
            </Field>
            <Field label="Hero subtitle">
              <Textarea
                name="heroSubtitle"
                defaultValue={organization.branding.heroSubtitle}
              />
            </Field>
            <Field label="Welcome message">
              <Textarea
                name="welcomeMessage"
                defaultValue={organization.branding.welcomeMessage}
              />
            </Field>
            <Field label="Public blurb">
              <Textarea name="publicBlurb" defaultValue={organization.branding.publicBlurb} />
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Metadata title">
                <Input
                  name="metadataTitle"
                  defaultValue={organization.branding.metadataTitle}
                />
              </Field>
              <Field label="Metadata description">
                <Textarea
                  name="metadataDescription"
                  defaultValue={organization.branding.metadataDescription}
                />
              </Field>
            </div>
            <Field label="Communication footer">
              <Textarea
                name="announcementFooter"
                defaultValue={organization.branding.announcementFooter}
              />
            </Field>
            <Button type="submit">Salvar branding</Button>
          </form>
        </Panel>

        <Panel variant="elevated" className="p-5">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Configuracao funcional</p>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            Terminologia e modulos
          </h2>
          <form action={updateOrganizationSettingsAction} className="mt-5 grid gap-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Label singular">
                <Input name="teamLabel" defaultValue={organization.settings.teamLabel} />
              </Field>
              <Field label="Label plural">
                <Input
                  name="teamLabelPlural"
                  defaultValue={organization.settings.teamLabelPlural}
                />
              </Field>
              <Field label="Member singular">
                <Input name="memberLabel" defaultValue={organization.settings.memberLabel} />
              </Field>
              <Field label="Member plural">
                <Input
                  name="memberLabelPlural"
                  defaultValue={organization.settings.memberLabelPlural}
                />
              </Field>
              <Field label="Event singular">
                <Input name="eventLabel" defaultValue={organization.settings.eventLabel} />
              </Field>
              <Field label="Event plural">
                <Input
                  name="eventLabelPlural"
                  defaultValue={organization.settings.eventLabelPlural}
                />
              </Field>
              <Field label="Schedule label">
                <Input name="scheduleLabel" defaultValue={organization.settings.scheduleLabel} />
              </Field>
              <Field label="Service label">
                <Input name="serviceLabel" defaultValue={organization.settings.serviceLabel} />
              </Field>
              <Field label="Support email">
                <Input name="supportEmail" defaultValue={organization.settings.supportEmail} />
              </Field>
              <Field label="Default venue">
                <Input name="defaultVenue" defaultValue={organization.settings.defaultVenue} />
              </Field>
              <Field label="Primary domain">
                <Input name="primaryDomain" defaultValue={organization.settings.primaryDomain} />
              </Field>
              <Field label="Starter pack">
                <Select name="starterPack" defaultValue={organization.settings.starterPack}>
                  {starterPackOptions.map((option) => (
                    <option key={option.key} value={option.key}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Primary use case">
              <Textarea
                name="primaryUseCase"
                defaultValue={organization.settings.primaryUseCase}
              />
            </Field>
            <Field label="Domain aliases (uma por linha ou separadas por vírgula)">
              <Textarea
                name="domainAliases"
                defaultValue={organization.settings.domainAliases}
              />
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <CheckboxField
                name="enableAutomation"
                label="Automation"
                defaultChecked={organization.settings.enableAutomation}
              />
              <CheckboxField
                name="enableNotifications"
                label="Notifications"
                defaultChecked={organization.settings.enableNotifications}
              />
              <CheckboxField
                name="enableTrainingTracks"
                label="Training tracks"
                defaultChecked={organization.settings.enableTrainingTracks}
              />
              <CheckboxField
                name="enableExports"
                label="Exports"
                defaultChecked={organization.settings.enableExports}
              />
            </div>
            <Button type="submit" variant="secondary">
              Salvar configuracao
            </Button>
          </form>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel className="p-5">
          <p className="eyebrow text-[var(--accent)]">Entrada e comunicacao</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            Preview do tenant em pontos públicos
          </h2>
          <div className="mt-5 grid gap-4">
            <OrganizationCover
              coverImage={organization.branding.coverImage}
              title={organization.branding.heroTitle}
              subtitle={organization.branding.welcomeMessage || organization.branding.heroSubtitle}
            />
            <article className="surface-card-muted rounded-[1.35rem] p-4">
              <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
                Metadata
              </p>
              <p className="mt-3 text-lg font-semibold text-[var(--foreground)]">
                {organization.branding.metadataTitle || organization.branding.appName}
              </p>
              <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">
                {organization.branding.metadataDescription || organization.branding.publicBlurb}
              </p>
            </article>
            <div className="grid gap-4 md:grid-cols-2">
              <CommunicationPreviewCard
                title={`${emailPreview.channelLabel} · ${emailPreview.subject}`}
                headline={emailPreview.headline}
                body={emailPreview.body}
                footer={emailPreview.footer}
              />
              <CommunicationPreviewCard
                title={`${whatsappPreview.channelLabel} · ${whatsappPreview.subject}`}
                headline={whatsappPreview.headline}
                body={whatsappPreview.body}
                footer={whatsappPreview.footer}
              />
            </div>
          </div>
        </Panel>

        <Panel className="p-5">
          <p className="eyebrow text-[var(--accent)]">Governanca visual</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            Checklist, contraste e rollback
          </h2>
          <div className="mt-5 grid gap-4">
            <article className="surface-card-muted rounded-[1.35rem] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Starter pack ativo
                  </p>
                  <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">
                    {activeStarterPack.description}
                  </p>
                </div>
                <Badge tone="accent">{activeStarterPack.label}</Badge>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {activeStarterPack.focusPoints.map((point) => (
                  <Badge key={point} tone="neutral">
                    {point}
                  </Badge>
                ))}
              </div>
            </article>

            <div className="grid gap-4 md:grid-cols-2">
              <article className="surface-card-muted rounded-[1.35rem] p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Checklist de onboarding
                  </p>
                  <Badge tone={checklist.percent >= 80 ? "success" : "warning"}>
                    {checklist.completed}/{checklist.total}
                  </Badge>
                </div>
                <div className="mt-4 space-y-3">
                  {checklist.items.map((item) => (
                    <div key={item.key} className="rounded-[1.15rem] border border-[var(--line)] px-3 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-[var(--foreground)]">
                          {item.label}
                        </p>
                        <Badge tone={item.done ? "success" : "warning"}>
                          {item.done ? "OK" : "Pendente"}
                        </Badge>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-[var(--foreground-soft)]">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </article>

              <article className="surface-card-muted rounded-[1.35rem] p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Auditoria de contraste
                  </p>
                  <Badge tone={contrastAudit.allPass ? "success" : "warning"}>
                    {contrastAudit.allPass ? "AA base" : "Ajuste necessário"}
                  </Badge>
                </div>
                <div className="mt-4 space-y-3">
                  {contrastAudit.items.map((item) => (
                    <div key={item.label} className="rounded-[1.15rem] border border-[var(--line)] px-3 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-[var(--foreground)]">
                          {item.label}
                        </p>
                        <Badge tone={item.pass ? "success" : "warning"}>
                          {item.ratio}:1
                        </Badge>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <span
                          className="h-7 w-7 rounded-full border border-black/10"
                          style={{ backgroundColor: item.foreground }}
                        />
                        <span
                          className="h-7 w-7 rounded-full border border-black/10"
                          style={{ backgroundColor: item.background }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </div>

            <article className="surface-card-muted rounded-[1.35rem] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Sandbox e checkpoints
                  </p>
                  <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">
                    Revise cards, botões e versões antes de publicar novos assets ou domínios.
                  </p>
                </div>
                <Badge tone="neutral">{brandingRevisions.length} checkpoints</Badge>
              </div>
              <div className="mt-4 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                <BrandSandbox organization={organization} />
                <div className="space-y-3">
                  {brandingRevisions.map((revision) => (
                    <div key={revision.id} className="rounded-[1.2rem] border border-[var(--line)] px-4 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-[var(--foreground)]">
                            {revision.summary}
                          </p>
                          <p className="mt-1 text-xs uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                            {revision.actorName} · {new Date(revision.createdAt).toLocaleString("pt-BR")}
                          </p>
                        </div>
                        <form action={rollbackBrandingRevisionAction}>
                          <input type="hidden" name="revisionId" value={revision.id} />
                          <Button type="submit" variant="outline" size="sm">
                            Restaurar
                          </Button>
                        </form>
                      </div>
                    </div>
                  ))}
                  {!brandingRevisions.length ? (
                    <div className="rounded-[1.2rem] border border-dashed border-[var(--line)] px-4 py-4 text-sm text-[var(--foreground-soft)]">
                      Os checkpoints aparecem depois da primeira alteração de branding.
                    </div>
                  ) : null}
                </div>
              </div>
            </article>
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel className="p-5">
          <div className="flex items-center gap-2">
            <Layers3 size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Templates de evento</p>
          </div>
          <div className="mt-4 space-y-3">
            {templates.map((template) => (
              <article key={template.id} className="surface-card-muted rounded-[1.3rem] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold tracking-[-0.03em]">{template.name}</h3>
                    <p className="mt-1 text-sm text-stone-600">
                      {template.eventType} · {template.defaultLocation} · {template.defaultDurationMinutes} min
                    </p>
                  </div>
                  <Badge tone="neutral">{template.slug}</Badge>
                </div>
                <p className="mt-3 text-sm leading-7 text-stone-600">
                  {template.operationFocus}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {template.teamRequirements.map((requirement) => (
                    <Badge key={requirement.id} tone="sage">
                      {requirement.teamName} · {requirement.requiredCount}
                    </Badge>
                  ))}
                </div>
              </article>
            ))}
          </div>

          <form action={createEventTemplateAction} className="surface-dashed mt-5 grid gap-4 p-4">
            <p className="action-link text-sm">Novo template</p>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Slug">
                <Input name="slug" placeholder="culto-jovem" />
              </Field>
              <Field label="Nome">
                <Input name="name" placeholder="Culto jovem" />
              </Field>
              <Field label="Event type">
                <Input name="eventType" placeholder="Culto" />
              </Field>
              <Field label="Title pattern">
                <Input name="titlePattern" placeholder="Culto Jovem" />
              </Field>
              <Field label="Default location">
                <Input name="defaultLocation" defaultValue={organization.settings.defaultVenue} />
              </Field>
              <Field label="Duracao (min)">
                <Input name="defaultDurationMinutes" type="number" defaultValue="120" />
              </Field>
            </div>
            <Field label="Operation focus">
              <Textarea name="operationFocus" />
            </Field>
            <Field label="Notes">
              <Textarea name="notes" />
            </Field>
            <Field label="Requirements (teamId|requiredCount|instructions)">
              <Textarea
                name="requirements"
                placeholder={teamOptions
                  .slice(0, 2)
                  .map((team) => `${team.id}|1|Cobertura base ${team.name}`)
                  .join("\n")}
              />
            </Field>
            <Button type="submit">Criar template</Button>
          </form>
        </Panel>

        <Panel className="p-5">
          <div className="flex items-center gap-2">
            <RefreshCcw size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Recorrencia e onboarding</p>
          </div>
          <div className="mt-4 space-y-3">
            {recurringPatterns.map((pattern) => (
              <article key={pattern.id} className="surface-card-muted rounded-[1.3rem] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold tracking-[-0.03em]">{pattern.name}</h3>
                    <p className="mt-1 text-sm text-stone-600">
                      Dia {pattern.weekday} · {pattern.startTime} · {pattern.durationMinutes} min
                    </p>
                  </div>
                  <Badge tone={pattern.active ? "success" : "neutral"}>
                    {pattern.active ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
                <p className="mt-3 text-sm leading-7 text-stone-600">
                  {pattern.templateName ? `Template: ${pattern.templateName}. ` : ""}
                  {pattern.location}
                </p>
                <form action={generateRecurringEventAction} className="mt-4">
                  <input type="hidden" name="patternId" value={pattern.id} />
                  <Button type="submit" variant="secondary" size="sm">
                    Gerar proximo evento
                  </Button>
                </form>
              </article>
            ))}

            {volunteerTracks.map((track) => (
              <article key={track.id} className="surface-card-muted rounded-[1.3rem] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold tracking-[-0.03em]">{track.name}</h3>
                    <p className="mt-1 text-sm text-stone-600">
                      {track.teamName ? `${track.teamName} · ` : ""}
                      {track.stageLabel}
                    </p>
                  </div>
                  <Badge tone="warning">{track.shadowEventsRequired} sombras</Badge>
                </div>
                <p className="mt-3 text-sm leading-7 text-stone-600">{track.description}</p>
              </article>
            ))}
          </div>

          <form action={createRecurringPatternAction} className="surface-dashed mt-5 grid gap-4 p-4">
            <p className="action-link text-sm">Novo padrao recorrente</p>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Nome">
                <Input name="name" placeholder="Domingos 19h" />
              </Field>
              <Field label="Weekday">
                <Select name="weekday" defaultValue="0">
                  <option value="0">Domingo</option>
                  <option value="1">Segunda</option>
                  <option value="2">Terca</option>
                  <option value="3">Quarta</option>
                  <option value="4">Quinta</option>
                  <option value="5">Sexta</option>
                  <option value="6">Sabado</option>
                </Select>
              </Field>
              <Field label="Start time">
                <Input name="startTime" defaultValue="19:00" />
              </Field>
              <Field label="Duracao (min)">
                <Input name="durationMinutes" type="number" defaultValue="120" />
              </Field>
              <Field label="Location">
                <Input name="location" defaultValue={organization.settings.defaultVenue} />
              </Field>
              <Field label="Event type">
                <Input name="eventType" defaultValue={organization.settings.serviceLabel} />
              </Field>
            </div>
            <Field label="Template">
              <Select name="templateId" defaultValue="">
                <option value="">Sem template vinculado</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </Select>
            </Field>
            <CheckboxField name="active" label="Ativo" defaultChecked />
            <Button type="submit">Criar padrao</Button>
          </form>

          <form action={createVolunteerTrackAction} className="surface-dashed mt-5 grid gap-4 p-4">
            <p className="action-link text-sm">Nova trilha</p>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Team">
                <Select name="teamId" defaultValue="">
                  <option value="">Sem equipe fixa</option>
                  {teamOptions.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Nome">
                <Input name="name" placeholder="Broadcast Starter" />
              </Field>
              <Field label="Stage label">
                <Input name="stageLabel" placeholder="Sombra orientada" />
              </Field>
              <Field label="Target days">
                <Input name="targetDays" type="number" defaultValue="21" />
              </Field>
              <Field label="Shadow events">
                <Input name="shadowEventsRequired" type="number" defaultValue="2" />
              </Field>
            </div>
            <Field label="Descricao">
              <Textarea name="description" />
            </Field>
            <Button type="submit">Criar trilha</Button>
          </form>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel className="p-5">
          <p className="eyebrow text-[var(--accent)]">Jobs</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
            Automacao e export
          </h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <form action={processNotificationJobsAction}>
              <Button type="submit" variant="secondary">
                Processar notificacoes
              </Button>
            </form>
            <form action={completeExportJobsAction}>
              <Button type="submit" variant="outline">
                Concluir exports
              </Button>
            </form>
          </div>
          <div className="mt-5 grid gap-3">
            {notificationJobs.map((job) => (
              <article key={job.id} className="surface-card-muted rounded-[1.25rem] p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">{job.kind}</p>
                  <Badge tone={job.status === "queued" ? "warning" : "success"}>
                    {job.status}
                  </Badge>
                </div>
                <p className="mt-2 text-sm leading-7 text-stone-600">{job.payloadSummary}</p>
              </article>
            ))}
          </div>

          <form action={requestExportJobAction} className="surface-dashed mt-5 grid gap-4 p-4">
            <Field label="Novo export">
              <Select name="kind" defaultValue="insights">
                <option value="insights">Insights</option>
                <option value="roster">Roster</option>
                <option value="event_ops">Event ops</option>
                <option value="audit">Audit</option>
              </Select>
            </Field>
            <Button type="submit">Solicitar export</Button>
          </form>
        </Panel>

        <Panel className="p-5">
          <p className="eyebrow text-[var(--accent)]">Exports recentes</p>
          <div className="mt-4 space-y-3">
            {exportJobs.map((job) => (
              <article key={job.id} className="surface-card-muted rounded-[1.25rem] p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">{job.kind}</p>
                  <Badge tone={job.status === "completed" ? "success" : "warning"}>
                    {job.status}
                  </Badge>
                </div>
                <p className="mt-2 text-sm leading-7 text-stone-600">
                  {job.fileName ?? "Arquivo ainda nao gerado"}
                </p>
              </article>
            ))}
          </div>

          {organizationsOverview.length ? (
            <div className="surface-dashed mt-5 rounded-[1.4rem] p-4">
              <p className="action-link text-sm">Visao global do platform admin</p>
              <div className="mt-4 space-y-3">
                {organizationsOverview.map((item) => (
                  <div key={item.id} className="surface-card-muted rounded-[1.2rem] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold">{item.appName}</p>
                      <Badge tone="neutral">{item.queuedJobs} jobs</Badge>
                    </div>
                    <p className="mt-2 text-sm text-stone-600">
                      {item.teamCount} equipes · {item.memberCount} membros · {item.eventCount} eventos
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </Panel>
      </section>
    </div>
  );
}

function BrandPreviewTile({
  label,
  description,
  preview,
  surfaceClassName,
}: {
  label: string;
  description: string;
  preview: React.ReactNode;
  surfaceClassName?: string;
}) {
  return (
    <article className={cn("rounded-[1.35rem] border border-[var(--line)] p-4", surfaceClassName)}>
      <div className="flex min-h-[5rem] items-center justify-center rounded-[1.15rem] bg-[var(--surface)] p-4">
        {preview}
      </div>
      <p className="mt-4 text-xs uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
        {label}
      </p>
      <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">{description}</p>
    </article>
  );
}

function CommunicationPreviewCard({
  title,
  headline,
  body,
  footer,
}: {
  title: string;
  headline: string;
  body: string;
  footer: string;
}) {
  return (
    <article className="rounded-[1.35rem] border border-[var(--line)] bg-[var(--surface-strong)] p-4">
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
        {title}
      </p>
      <h3 className="mt-3 text-lg font-semibold tracking-[-0.03em] text-[var(--foreground)]">
        {headline}
      </h3>
      <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">{body}</p>
      <div className="mt-4 rounded-[1.1rem] border border-[var(--line)] bg-[var(--surface)] px-3 py-3 text-sm text-[var(--foreground-soft)]">
        {footer}
      </div>
    </article>
  );
}

function BrandSandbox({
  organization,
}: {
  organization: Awaited<ReturnType<typeof getOrganizationSummary>>;
}) {
  return (
    <div className="rounded-[1.35rem] border border-[var(--line)] bg-[var(--surface-strong)] p-4">
      <div className="flex items-center justify-between gap-3">
        <OrganizationLogoMark
          logoMark={organization.branding.logoHorizontalMark || organization.branding.logoMark}
          shortName={organization.branding.appName}
          alt={`Sandbox de ${organization.branding.appName}`}
          className="h-12 w-full max-w-[14rem]"
          imageClassName="p-2"
          fallbackClassName="px-4 text-base"
          fallbackUppercase={false}
        />
        <Badge tone="accent">{organization.branding.presetKey}</Badge>
      </div>
      <div className="mt-4 grid gap-3">
        <div className="rounded-[1.2rem] border border-[var(--line)] bg-[var(--surface)] p-4">
          <p className="text-sm font-semibold text-[var(--foreground)]">Card operacional</p>
          <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">
            Próximo evento, minha escala e ativos críticos continuam legíveis dentro da paleta escolhida.
          </p>
          <div className="mt-4 flex gap-2">
            <Button type="button" variant="accent" size="sm">
              Confirmar agora
            </Button>
            <Button type="button" variant="outline" size="sm">
              Ver agenda
            </Button>
          </div>
        </div>
        <div className="rounded-[1.2rem] border border-[var(--line)] bg-[var(--surface)] p-4">
          <p className="text-sm font-semibold text-[var(--foreground)]">Host publicado</p>
          <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">
            {organization.settings.primaryDomain || "Configure o domínio primário para resolver branding e metadata automaticamente."}
          </p>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <article className="metric-card">
      <p className="eyebrow metric-kicker">{label}</p>
      <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">{value}</h2>
      <p className="mt-3 text-sm leading-7 text-stone-600">{description}</p>
    </article>
  );
}

function CheckboxField({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="surface-card-muted flex items-center gap-3 rounded-[1.2rem] px-4 py-3 text-sm text-stone-700">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-4 w-4" />
      <span>{label}</span>
    </label>
  );
}

function getSingleValue(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}
