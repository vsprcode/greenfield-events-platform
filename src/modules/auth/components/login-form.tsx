"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowRight, LockKeyhole, Mail, Sparkles } from "lucide-react";
import { seedAccessProfiles } from "../data/demo-users";
import { signInAction, type SignInState } from "../server/actions";
import { getSegmentContextCards } from "@/modules/platform/lib/branding-governance";
import { resolveBrandAssetByTheme } from "@/shared/lib/organization-branding";
import { isImageLogoMarkSource } from "@/shared/lib/logo-mark";
import { OrganizationLogoMark } from "@/shared/components/organization-logo-mark";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Field, Input } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";

const initialState: SignInState = {};

type LoginPreviewOrganization = {
  slug: string;
  name: string;
  appName: string;
  shortName: string;
  logoMark: string;
  logoMarkDark: string;
  logoHorizontalMark: string;
  logoHorizontalMarkDark: string;
  coverImage: string;
  heroTitle: string;
  heroSubtitle: string;
  welcomeMessage: string;
  publicBlurb: string;
  metadataTitle: string;
  metadataDescription: string;
  announcementFooter: string;
  exportPrefix: string;
  presetKey: string;
  segment: string;
  primaryUseCase: string;
  supportEmail: string;
  primaryDomain: string;
  domainAliases: string;
  starterPack: string;
};

export function LoginForm({
  organization,
  publicOrganizations = [],
}: {
  organization?: LoginPreviewOrganization;
  publicOrganizations?: LoginPreviewOrganization[];
}) {
  const [email, setEmail] = useState(seedAccessProfiles[0].email);
  const [password, setPassword] = useState(seedAccessProfiles[0].password);
  const [state, formAction, pending] = useActionState(signInAction, initialState);
  const resolvedWordmark = resolveBrandAssetByTheme({
    defaultAsset: organization?.logoHorizontalMark || organization?.logoMark || organization?.appName,
    darkAsset: organization?.logoHorizontalMarkDark || organization?.logoMarkDark,
    themeMode: "dark",
  });
  const resolvedMark = resolveBrandAssetByTheme({
    defaultAsset: organization?.logoMark || organization?.shortName,
    darkAsset: organization?.logoMarkDark,
    themeMode: "dark",
  });
  const hasCoverImage = isImageLogoMarkSource(organization?.coverImage);
  const contextCards = getSegmentContextCards({
    starterPack: organization?.starterPack ?? "church-media",
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
      <Panel variant="dark" className="relative overflow-hidden p-6 sm:p-7">
        {hasCoverImage ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={organization?.coverImage}
              alt={organization?.heroTitle ?? "Cover do tenant"}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,11,9,0.26)_0%,rgba(11,11,9,0.78)_38%,rgba(11,11,9,0.92)_100%)]" />
          </>
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(232,98,58,0.28),transparent_28%),radial-gradient(circle_at_center_right,rgba(255,255,255,0.1),transparent_34%),linear-gradient(135deg,#151513_0%,#1b1b17_100%)]" />
        )}

        <div className="relative">
          <Badge tone="warning" className="w-fit bg-white/12 text-white">
            {organization?.name ?? "Acesso protegido"}
          </Badge>
          <OrganizationLogoMark
            logoMark={resolvedWordmark}
            shortName={organization?.appName ?? "Greenfield Eventos"}
            alt={`Logo de ${organization?.appName ?? "Greenfield Eventos"}`}
            className="mt-6 h-16 w-full max-w-[18rem] border-white/12 bg-white/96"
            imageClassName="p-3"
            fallbackClassName="px-5 text-lg text-stone-900"
            fallbackUppercase={false}
          />
          <div className="mt-6 flex items-center gap-3">
            <OrganizationLogoMark
              logoMark={resolvedMark}
              shortName={organization?.shortName ?? "APP"}
              alt={`Marca de ${organization?.appName ?? "Greenfield Eventos"}`}
              className="h-11 w-11 border-white/12 bg-white/96"
              imageClassName="p-2"
              fallbackClassName="text-sm text-stone-900"
            />
            <p className="text-sm uppercase tracking-[0.18em] text-white/62">
              Workspace tenant-aware
            </p>
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.05em] sm:text-4xl">
            {organization?.heroTitle ?? "Entrar no workspace greenfield"}
          </h1>
          <p className="mt-4 text-sm leading-7 text-white/74 sm:text-base">
            {(organization?.welcomeMessage || organization?.heroSubtitle) ??
              "O produto usa contas reais persistidas em banco local, sessão assinada e troca de organização ativa."}
          </p>

          {publicOrganizations.length > 1 ? (
            <div className="mt-6 flex flex-wrap gap-2">
              {publicOrganizations.map((item) => {
                const isActive = item.slug === organization?.slug;

                return (
                  <Link
                    key={item.slug}
                    href={`/login?tenant=${item.slug}`}
                    className={`rounded-full border px-3 py-2 text-xs font-semibold tracking-[0.02em] transition-colors ${
                      isActive
                        ? "border-white/22 bg-white/14 text-white"
                        : "border-white/10 bg-white/6 text-white/72 hover:bg-white/10"
                    }`}
                  >
                    {item.appName}
                  </Link>
                );
              })}
            </div>
          ) : null}

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {contextCards.map((card) => (
              <div
                key={card.title}
                className="rounded-[1.35rem] border border-white/10 bg-white/8 px-4 py-4"
              >
                <p className="eyebrow text-white/52">{card.title}</p>
                <p className="mt-2 text-sm leading-7 text-white/82">{card.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-[1.4rem] border border-white/10 bg-white/8 p-4">
            <p className="eyebrow text-white/56">Entrada pública</p>
            <p className="mt-3 text-sm leading-7 text-white/82">
              {organization?.publicBlurb || organization?.primaryUseCase}
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-white/68">
              <span className="rounded-full border border-white/10 px-3 py-1">
                {organization?.primaryDomain || "domínio não configurado"}
              </span>
              <span className="rounded-full border border-white/10 px-3 py-1">
                {organization?.starterPack || "starter pack"}
              </span>
              <span className="rounded-full border border-white/10 px-3 py-1">
                {organization?.supportEmail || "sem suporte"}
              </span>
            </div>
          </div>

          <form action={formAction} className="mt-6 space-y-4">
            <Field label="Email" labelClassName="text-white/56">
              <div className="flex items-center gap-3 rounded-[1rem] border border-white/10 bg-white/10 px-4 py-1 backdrop-blur-sm">
                <Mail size={18} className="text-[var(--accent-strong)]" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="border-0 bg-transparent px-0 text-white placeholder:text-white/40 focus-visible:ring-0"
                  variant="ghost"
                />
              </div>
            </Field>

            <Field label="Senha" labelClassName="text-white/56">
              <div className="flex items-center gap-3 rounded-[1rem] border border-white/10 bg-white/10 px-4 py-1 backdrop-blur-sm">
                <LockKeyhole size={18} className="text-[var(--accent-strong)]" />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="border-0 bg-transparent px-0 text-white placeholder:text-white/40 focus-visible:ring-0"
                  variant="ghost"
                />
              </div>
            </Field>

            {state.error ? (
              <div className="rounded-[1rem] border border-[rgba(255,255,255,0.12)] bg-white/10 px-4 py-3 text-sm text-white">
                {state.error}
              </div>
            ) : null}

            <Button
              type="submit"
              pending={pending}
              className="w-full justify-center"
              size="lg"
            >
              Entrar no workspace
              <ArrowRight size={16} />
            </Button>

            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-white/68">
              <Link href="/reset-password" className="hover:text-white">
                Esqueci a senha
              </Link>
              <Link href="/accept-invite" className="hover:text-white">
                Tenho um convite
              </Link>
            </div>
          </form>
        </div>
      </Panel>

      <div className="space-y-4">
        <Panel variant="elevated" className="p-5">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Tenant em preview</p>
          </div>
          <p className="mt-3 text-sm leading-7 text-stone-600">
            {organization?.metadataDescription ||
              "Entrada pública com contexto, assets e comunicação própria por organização."}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <PreviewInfo label="Preset" value={organization?.presetKey || "custom"} />
            <PreviewInfo label="Export prefix" value={organization?.exportPrefix || "auto"} />
            <PreviewInfo
              label="Rodapé"
              value={organization?.announcementFooter || "Equipe / suporte"}
            />
          </div>
        </Panel>

        <Panel variant="outlined" className="p-5">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Contas demo</p>
          </div>
          <p className="mt-3 text-sm leading-7 text-stone-600">
            Use uma das contas seed abaixo para navegar com tenancy, branding por
            organizacao, assets por tenant e perfis diferentes.
          </p>
        </Panel>

        {seedAccessProfiles.map((user) => (
          <Panel key={user.email} variant="interactive" className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold tracking-[-0.03em]">
                  {user.name}
                </h2>
                <p className="mt-1 text-sm leading-6 text-stone-600">
                  {user.description}
                </p>
                <p className="mt-2 text-xs uppercase tracking-[0.16em] text-stone-500">
                  {user.organizationLabel}
                </p>
              </div>
              <Badge tone="sage">{user.role}</Badge>
            </div>

            <dl className="mt-4 space-y-2 text-sm text-stone-700">
              <div className="surface-card-muted flex items-center justify-between gap-4 rounded-xl px-3 py-2">
                <dt>Email</dt>
                <dd className="font-mono text-xs">{user.email}</dd>
              </div>
              <div className="surface-card-muted flex items-center justify-between gap-4 rounded-xl px-3 py-2">
                <dt>Senha</dt>
                <dd className="font-mono text-xs">{user.password}</dd>
              </div>
            </dl>

            <Button
              type="button"
              variant="secondary"
              className="mt-4 w-full justify-center"
              onClick={() => {
                setEmail(user.email);
                setPassword(user.password);
              }}
            >
              Preencher esta conta
            </Button>
          </Panel>
        ))}
      </div>
    </div>
  );
}

function PreviewInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card-muted rounded-[1.15rem] px-3 py-3">
      <p className="text-[0.68rem] uppercase tracking-[0.14em] text-stone-500">{label}</p>
      <p className="mt-2 text-sm font-semibold text-stone-900">{value}</p>
    </div>
  );
}
