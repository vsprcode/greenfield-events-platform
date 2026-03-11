import { headers } from "next/headers";
import { getSession } from "@/modules/auth/server/session";
import { listPublicOrganizationCards } from "@/modules/auth/server/auth-store";
import {
  getSegmentContextCards,
  resolveOrganizationCardByTenantOrHost,
} from "@/modules/platform/lib/branding-governance";
import { OrganizationCover } from "@/shared/components/organization-cover";
import { OrganizationLogoMark } from "@/shared/components/organization-logo-mark";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Panel } from "@/shared/components/ui/panel";

interface HomePageProps {
  searchParams?: Promise<{
    tenant?: string | string[];
  }>;
}

export default async function Home({ searchParams }: HomePageProps) {
  const session = await getSession();
  const params = searchParams ? await searchParams : undefined;
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const requestedTenant =
    typeof params?.tenant === "string"
      ? params.tenant
      : Array.isArray(params?.tenant)
        ? params.tenant[0]
        : undefined;
  const organizations = await listPublicOrganizationCards();
  const selectedOrganization = resolveOrganizationCardByTenantOrHost(organizations, {
    tenant: requestedTenant,
    host,
  });

  if (!selectedOrganization) {
    return (
      <main className="project-shell min-h-screen px-5 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-4xl">
          <Panel className="p-6 sm:p-8">
            <p className="eyebrow text-[var(--accent)]">Sem tenants ativos</p>
            <h1 className="mt-4 text-3xl font-semibold tracking-[-0.05em]">
              A plataforma está pronta, mas ainda não há organizações publicadas.
            </h1>
          </Panel>
        </div>
      </main>
    );
  }

  const contextCards = getSegmentContextCards({
    starterPack: selectedOrganization.starterPack,
  });

  return (
    <main className="project-shell min-h-screen px-5 py-6 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <section className="surface-card-strong overflow-hidden p-6 sm:p-8 lg:p-10">
          <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
            <div className="space-y-6">
              <Badge tone="accent" className="w-fit px-4 py-2 text-[0.72rem]">
                White label pronto para web e mobile
              </Badge>

              <div className="space-y-4">
                <p className="eyebrow text-[var(--accent)]">
                  {selectedOrganization.name}
                </p>
                <OrganizationLogoMark
                  logoMark={
                    selectedOrganization.logoHorizontalMark ||
                    selectedOrganization.logoMark ||
                    selectedOrganization.appName
                  }
                  shortName={selectedOrganization.appName}
                  alt={`Logo de ${selectedOrganization.appName}`}
                  className="h-16 w-full max-w-[18rem]"
                  imageClassName="p-3"
                  fallbackClassName="px-5 text-lg"
                  fallbackUppercase={false}
                />
                <h1 className="max-w-4xl text-4xl leading-[0.98] font-semibold tracking-[-0.06em] sm:text-5xl lg:text-6xl">
                  {selectedOrganization.heroTitle}
                </h1>
                <p className="max-w-2xl text-base leading-8 text-[var(--foreground-soft)] sm:text-lg">
                  {selectedOrganization.welcomeMessage || selectedOrganization.publicBlurb}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {contextCards.map((card) => (
                  <article
                    key={card.title}
                    className="surface-card-muted rounded-[1.35rem] px-4 py-4"
                  >
                    <p className="text-sm font-semibold">{card.title}</p>
                    <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">
                      {card.detail}
                    </p>
                  </article>
                ))}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  asChild
                  variant="accent"
                  size="lg"
                  href={session ? "/workspace" : `/login?tenant=${selectedOrganization.slug}`}
                >
                  {session ? "Abrir workspace" : `Entrar em ${selectedOrganization.appName}`}
                </Button>
                <Button asChild variant="outline" size="lg" href="/workspace/eventos">
                  Ver agenda do produto
                </Button>
              </div>
            </div>

            <div className="space-y-4">
              <OrganizationCover
                coverImage={selectedOrganization.coverImage}
                title={selectedOrganization.heroTitle}
                subtitle={selectedOrganization.publicBlurb || selectedOrganization.heroSubtitle}
              />
              <Panel variant="dark" className="p-5">
                <p className="eyebrow text-white/56">Tenant em foco</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[1.2rem] border border-white/10 bg-white/8 px-4 py-4">
                    <p className="text-xs uppercase tracking-[0.14em] text-white/54">
                      Starter pack
                    </p>
                    <p className="mt-2 text-sm font-semibold text-white">
                      {selectedOrganization.starterPack}
                    </p>
                  </div>
                  <div className="rounded-[1.2rem] border border-white/10 bg-white/8 px-4 py-4">
                    <p className="text-xs uppercase tracking-[0.14em] text-white/54">
                      Domínio
                    </p>
                    <p className="mt-2 text-sm font-semibold text-white">
                      {selectedOrganization.primaryDomain || "Ainda não publicado"}
                    </p>
                  </div>
                </div>
              </Panel>
            </div>
          </div>
        </section>

        <section className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
          <Panel className="p-6 sm:p-8">
            <p className="eyebrow text-[var(--accent)]">Entrada pública</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-[-0.04em] sm:text-3xl">
              Cada organização entra com contexto próprio, sem fork de produto.
            </h2>
            <p className="mt-4 text-sm leading-7 text-[var(--foreground-soft)] sm:text-base">
              Branding, mensagem de boas-vindas, metadata, domínio, assets e comunicação
              ficam configuráveis por tenant sobre a mesma base funcional.
            </p>
            <div className="mt-6 grid gap-3">
              {[
                "Logo, favicon, cover e wordmark por organização",
                "Login público com seleção de tenant e contexto por segmento",
                "Metadata e domínio preparados para publicação white label",
                "Presets visuais, checklist e sandbox antes de publicar",
              ].map((item) => (
                <div key={item} className="surface-card-muted rounded-[1.25rem] px-4 py-4 text-sm">
                  {item}
                </div>
              ))}
            </div>
          </Panel>

          <Panel variant="interactive" className="p-6 sm:p-8">
            <p className="eyebrow text-[var(--accent)]">Tenants ativos</p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {organizations.map((organization) => {
                const isSelected = organization.slug === selectedOrganization.slug;

                return (
                  <article
                    key={organization.slug}
                    className={`rounded-[1.5rem] border p-4 transition-colors ${
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--tone-accent-bg)]"
                        : "border-[var(--line)] bg-[var(--surface)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <OrganizationLogoMark
                        logoMark={organization.logoMark}
                        shortName={organization.shortName}
                        alt={`Logo de ${organization.appName}`}
                        className="h-12 w-12 shrink-0"
                        imageClassName="p-2"
                        fallbackClassName="text-sm"
                      />
                      <Badge tone={isSelected ? "accent" : "neutral"}>
                        {organization.segment}
                      </Badge>
                    </div>
                    <h3 className="mt-4 text-lg font-semibold tracking-[-0.03em]">
                      {organization.appName}
                    </h3>
                    <p className="mt-2 text-sm leading-7 text-[var(--foreground-soft)]">
                      {organization.publicBlurb || organization.heroSubtitle}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-[var(--muted-foreground)]">
                      <span className="rounded-full border border-[var(--line)] px-3 py-1">
                        {organization.primaryDomain || "sem domínio"}
                      </span>
                      <span className="rounded-full border border-[var(--line)] px-3 py-1">
                        {organization.starterPack}
                      </span>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Button
                        asChild
                        size="sm"
                        variant="secondary"
                        href={`/?tenant=${organization.slug}`}
                      >
                        Ver entrada
                      </Button>
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        href={`/login?tenant=${organization.slug}`}
                      >
                        Ir para login
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </Panel>
        </section>
      </div>
    </main>
  );
}
