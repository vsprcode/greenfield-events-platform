import { requirePermission } from "@/modules/auth/server/session";
import {
  countOrganizationAdmins,
  getAuthSessionPolicy,
  listAuthInvites,
  listIdentityProviders,
  listPasswordResetRequests,
} from "@/modules/auth/server/identity-store";
import {
  bootstrapTenantAdminAction,
  createAuthInviteAction,
  createPasswordResetRequestWorkspaceAction,
  revokeAuthInviteAction,
  updateSessionPolicyAction,
  upsertIdentityProviderAction,
} from "@/modules/auth/server/identity-actions";
import {
  updateSecurityGuardrailAction,
} from "@/modules/platform/server/platform-operations-actions";
import {
  getSecurityGuardrail,
  listAccessEvents,
} from "@/modules/platform/server/platform-operations-store";
import { PageIntro } from "@/shared/components/page-intro";
import { Button } from "@/shared/components/ui/button";
import { Field, Input, Select } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";
import { getRuntimeConfig } from "@/shared/server/runtime-config";

interface AccessPageProps {
  searchParams?: Promise<{
    feedback?: string;
    inviteToken?: string;
    resetToken?: string;
    bootstrapToken?: string;
  }>;
}

export default async function WorkspaceAccessPage({ searchParams }: AccessPageProps) {
  const session = await requirePermission("organization.manage");
  const params = searchParams ? await searchParams : undefined;
  const [providers, policy, invites, resets, adminCount, guardrail, accessEvents] = await Promise.all([
    listIdentityProviders(session.organization.id),
    getAuthSessionPolicy(session.organization.id),
    listAuthInvites(session.organization.id, 8),
    listPasswordResetRequests(session.organization.id, 8),
    countOrganizationAdmins(session.organization.id),
    getSecurityGuardrail(session.organization.id),
    listAccessEvents(session.organization.id, 8),
  ]);
  const { appUrl } = getRuntimeConfig();

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Acesso"
        title="Identidade real, convites e política de sessão"
        description="Essa camada substitui o auth demo por lifecycle real de contas: providers por tenant, convites, reset e endurecimento da sessão."
      />

      {params?.feedback ? (
        <Panel className="p-4">
          <p className="text-sm text-[var(--foreground-soft)]">
            Feedback: <span className="font-semibold text-[var(--foreground)]">{params.feedback}</span>
          </p>
        </Panel>
      ) : null}

      {params?.inviteToken || params?.resetToken || params?.bootstrapToken ? (
        <Panel variant="elevated" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Links gerados agora</p>
          <div className="mt-4 grid gap-3">
            {params.inviteToken ? (
              <LinkCard
                label="Convite"
                href={`${appUrl}/accept-invite?token=${params.inviteToken}`}
              />
            ) : null}
            {params.resetToken ? (
              <LinkCard
                label="Reset"
                href={`${appUrl}/reset-password?token=${params.resetToken}`}
              />
            ) : null}
            {params.bootstrapToken ? (
              <LinkCard
                label="Bootstrap admin"
                href={`${appUrl}/accept-invite?token=${params.bootstrapToken}`}
              />
            ) : null}
          </div>
        </Panel>
      ) : null}

      <section className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Providers de identidade</p>
          <div className="mt-4 grid gap-3">
            {providers.map((provider) => (
              <div key={provider.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{provider.label}</p>
                    <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--foreground-soft)]">
                      {provider.providerKey}
                    </p>
                  </div>
                  <span className="status-pill bg-white/82 text-stone-700">{provider.mode}</span>
                </div>
                <form action={upsertIdentityProviderAction} className="mt-4 grid gap-3 md:grid-cols-2">
                  <input type="hidden" name="providerKey" value={provider.providerKey} />
                  <Field label="Label">
                    <Input name="label" defaultValue={provider.label} />
                  </Field>
                  <Field label="Modo">
                    <Select name="mode" defaultValue={provider.mode}>
                      <option value="draft">draft</option>
                      <option value="configured">configured</option>
                      <option value="live">live</option>
                    </Select>
                  </Field>
                  <Field label="Issuer URL">
                    <Input name="issuerUrl" defaultValue={provider.issuerUrl} />
                  </Field>
                  <Field label="Client ID">
                    <Input name="clientId" defaultValue={provider.clientId} />
                  </Field>
                  <Field label="Metadata JSON" className="md:col-span-2">
                    <Input name="metadataJson" defaultValue={provider.metadataJson} />
                  </Field>
                  <div className="md:col-span-2 flex justify-end">
                    <Button type="submit" variant="secondary">Salvar provider</Button>
                  </div>
                </form>
              </div>
            ))}
          </div>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Política de sessão</p>
          <form action={updateSessionPolicyAction} className="mt-4 grid gap-3">
            <Field label="Timeout absoluto (min)">
              <Input name="absoluteTimeoutMinutes" type="number" defaultValue={policy.absoluteTimeoutMinutes} />
            </Field>
            <Field label="Idle timeout (min)">
              <Input name="idleTimeoutMinutes" type="number" defaultValue={policy.idleTimeoutMinutes} />
            </Field>
            <Field label="Secure cookie policy">
              <Select name="secureCookiePolicy" defaultValue={policy.secureCookiePolicy}>
                <option value="environment">environment</option>
                <option value="always">always</option>
              </Select>
            </Field>
            <label className="flex items-center gap-3 text-sm text-[var(--foreground)]">
              <input type="checkbox" name="rotateOnOrganizationSwitch" defaultChecked={policy.rotateOnOrganizationSwitch} />
              Rotacionar sessão na troca de organização
            </label>
            <label className="flex items-center gap-3 text-sm text-[var(--foreground)]">
              <input type="checkbox" name="enforceIpPin" defaultChecked={policy.enforceIpPin} />
              Exigir pin de IP para sessões sensíveis
            </label>
            <div className="flex justify-end">
              <Button type="submit">Atualizar política</Button>
            </div>
          </form>
          <div className="surface-card-muted mt-5 rounded-[1.3rem] px-4 py-4 text-sm text-[var(--foreground-soft)]">
            Admins atuais do tenant: <span className="font-semibold text-[var(--foreground)]">{adminCount}</span>
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.98fr_1.02fr]">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Guardrails de segurança</p>
          <form action={updateSecurityGuardrailAction} className="mt-4 grid gap-3">
            <label className="flex items-center gap-3 text-sm text-[var(--foreground)]">
              <input type="checkbox" name="allowMagicLinks" defaultChecked={guardrail.allowMagicLinks} />
              Permitir magic links para tenants com onboarding assistido
            </label>
            <label className="flex items-center gap-3 text-sm text-[var(--foreground)]">
              <input
                type="checkbox"
                name="requireMfaForAdmins"
                defaultChecked={guardrail.requireMfaForAdmins}
              />
              Exigir MFA para admins do tenant
            </label>
            <label className="flex items-center gap-3 text-sm text-[var(--foreground)]">
              <input
                type="checkbox"
                name="requireMfaForPlatform"
                defaultChecked={guardrail.requireMfaForPlatform}
              />
              Exigir MFA para platform admins
            </label>
            <label className="flex items-center gap-3 text-sm text-[var(--foreground)]">
              <input
                type="checkbox"
                name="webhookSigningRequired"
                defaultChecked={guardrail.webhookSigningRequired}
              />
              Assinatura obrigatória em webhooks
            </label>
            <label className="flex items-center gap-3 text-sm text-[var(--foreground)]">
              <input
                type="checkbox"
                name="strictDomainAllowlist"
                defaultChecked={guardrail.strictDomainAllowlist}
              />
              Restringir acessos sensíveis à allowlist de domínio
            </label>
            <Field label="Allowlist de domínios">
              <Input name="domainAllowlistCsv" defaultValue={guardrail.domainAllowlistCsv} />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" variant="secondary">Salvar guardrails</Button>
            </div>
          </form>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Eventos recentes de acesso</p>
          <div className="mt-4 space-y-3">
            {accessEvents.map((event) => (
              <div key={event.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{event.actorEmail}</p>
                    <p className="mt-1 text-sm text-[var(--foreground-soft)]">{event.summary}</p>
                  </div>
                  <span className="status-pill bg-white/82 text-stone-700">{event.eventType}</span>
                </div>
                <p className="mt-3 text-xs uppercase tracking-[0.14em] text-[var(--foreground-soft)]">
                  risco {event.riskLevel} · {event.ipAddress}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.98fr_1.02fr]">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Convites e bootstrap</p>
          <form action={createAuthInviteAction} className="mt-4 grid gap-3 md:grid-cols-2">
            <Field label="Nome completo">
              <Input name="fullName" placeholder="Nome da pessoa" />
            </Field>
            <Field label="Email">
              <Input name="email" type="email" placeholder="pessoa@tenant.local" />
            </Field>
            <Field label="Papel">
              <Select name="role" defaultValue="member">
                <option value="admin">admin</option>
                <option value="coordinator">coordinator</option>
                <option value="member">member</option>
              </Select>
            </Field>
            <Field label="Provider">
              <Select name="providerKey" defaultValue="local_password">
                {providers.map((provider) => (
                  <option key={provider.id} value={provider.providerKey}>{provider.providerKey}</option>
                ))}
              </Select>
            </Field>
            <Field label="Expira em (horas)" className="md:col-span-2">
              <Input name="expiresInHours" type="number" defaultValue={72} />
            </Field>
            <div className="md:col-span-2 flex justify-end">
              <Button type="submit">Criar convite</Button>
            </div>
          </form>

          <form action={bootstrapTenantAdminAction} className="mt-5 grid gap-3 rounded-[1.3rem] border border-[var(--line)] p-4">
            <p className="text-sm font-semibold text-[var(--foreground)]">Bootstrap do primeiro admin</p>
            <Field label="Nome">
              <Input name="fullName" placeholder="Admin responsável" />
            </Field>
            <Field label="Email">
              <Input name="email" type="email" placeholder="admin@tenant.local" />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" variant="secondary">Gerar bootstrap</Button>
            </div>
          </form>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Convites recentes</p>
          <div className="mt-4 space-y-3">
            {invites.map((invite) => (
              <div key={invite.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">{invite.fullName}</p>
                    <p className="mt-1 text-sm text-[var(--foreground-soft)]">{invite.email}</p>
                  </div>
                  <span className="status-pill bg-white/82 text-stone-700">{invite.status}</span>
                </div>
                <p className="mt-3 text-xs uppercase tracking-[0.14em] text-[var(--foreground-soft)]">
                  {invite.role} · expira em {new Date(invite.expiresAt).toLocaleString("pt-BR")}
                </p>
                {invite.status === "pending" ? (
                  <form action={revokeAuthInviteAction} className="mt-3">
                    <input type="hidden" name="inviteId" value={invite.id} />
                    <Button type="submit" variant="destructive" size="sm">Revogar</Button>
                  </form>
                ) : null}
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Reset de senha</p>
          <form action={createPasswordResetRequestWorkspaceAction} className="mt-4 grid gap-3">
            <Field label="Email da conta">
              <Input name="email" type="email" placeholder="pessoa@tenant.local" />
            </Field>
            <Field label="Expira em (horas)">
              <Input name="expiresInHours" type="number" defaultValue={4} />
            </Field>
            <div className="flex justify-end">
              <Button type="submit">Gerar reset</Button>
            </div>
          </form>
        </Panel>

        <Panel tone="strong" className="p-5">
          <p className="eyebrow text-[var(--accent)]">Resets recentes</p>
          <div className="mt-4 space-y-3">
            {resets.map((reset) => (
              <div key={reset.id} className="surface-card-muted rounded-[1.3rem] px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{reset.requestedByName}</p>
                  <span className="status-pill bg-white/82 text-stone-700">{reset.status}</span>
                </div>
                <p className="mt-2 text-sm text-[var(--foreground-soft)]">
                  expira em {new Date(reset.expiresAt).toLocaleString("pt-BR")}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      </section>
    </div>
  );
}

function LinkCard({ label, href }: { label: string; href: string }) {
  return (
    <div className="surface-card-muted rounded-[1.3rem] px-4 py-4">
      <p className="text-sm font-semibold text-[var(--foreground)]">{label}</p>
      <p className="mt-2 break-all text-sm text-[var(--foreground-soft)]">{href}</p>
    </div>
  );
}
