import type { ComponentType } from "react";
import { CalendarRange, Mail, Phone, Settings2, Sparkles, UserRound } from "lucide-react";
import { requireSession } from "@/modules/auth/server/session";
import { listPeopleData } from "@/modules/members/server/people-store";
import { getUserExperiencePreferences } from "@/modules/preferences/server/user-experience-store";
import {
  updateOwnProfileAction,
  updateThemeModeAction,
} from "@/modules/preferences/server/actions";
import { userExperienceFeedbackMessages } from "@/modules/preferences/model/user-experience";
import { getModuleDefaultHref, listSavedModuleViews } from "@/modules/productivity/server/user-preferences";
import { PageIntro } from "@/shared/components/page-intro";
import { ThemeModeToggle } from "@/shared/components/theme-mode-toggle";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Field, Input, Select, Textarea } from "@/shared/components/ui/input";
import { Panel } from "@/shared/components/ui/panel";
import { cn } from "@/shared/lib/cn";

interface WorkspaceOptionsPageProps {
  searchParams?: Promise<{
    feedback?: string | string[];
  }>;
}

export default async function WorkspaceOptionsPage({
  searchParams,
}: WorkspaceOptionsPageProps) {
  const session = await requireSession();
  const params = searchParams ? await searchParams : undefined;
  const feedback = getSingleValue(params?.feedback);
  const message = feedback ? userExperienceFeedbackMessages[feedback] : null;
  const preferences = await getUserExperiencePreferences(session.user.id, session.organization.id);
  const { members } = await listPeopleData(session.organization.id);
  const ownProfile = members.find((member) => member.linkedUserId === session.user.id) ?? null;
  const eventDefaultHref = await getModuleDefaultHref(
    session.user.id,
    session.organization.id,
    "events",
  );
  const memberDefaultHref = await getModuleDefaultHref(
    session.user.id,
    session.organization.id,
    "members",
  );
  const savedEventViews = await listSavedModuleViews(
    session.user.id,
    session.organization.id,
    "events",
  );
  const savedMemberViews = await listSavedModuleViews(
    session.user.id,
    session.organization.id,
    "members",
  );

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Opções"
        title="Perfil, aparência e preferências pessoais do workspace"
        description="Aqui ficam as configurações do próprio usuário: leitura da conta, perfil operacional vinculado, modo visual e atalhos que moldam a experiência diária."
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

      <section className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <UserRound size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Conta</p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-semibold tracking-[-0.03em] text-stone-900">
              {session.user.name}
            </h2>
            <Badge tone="sage">{session.user.role}</Badge>
            {session.user.platformRole ? <Badge tone="neutral">{session.user.platformRole}</Badge> : null}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <InfoTile label="E-mail da conta" value={session.user.email} icon={Mail} />
            <InfoTile label="Tenant ativo" value={session.organization.branding.appName} icon={Sparkles} />
            <InfoTile label="Organização" value={session.organization.name} />
            <InfoTile label="Suporte" value={session.organization.settings.supportEmail} />
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild variant="secondary" size="sm" href="/workspace/eventos?view=agenda&quick=mine">
              <CalendarRange size={16} />
              Minha agenda
            </Button>
            <Button asChild variant="outline" size="sm" href="/workspace/membros?view=roster&quick=mine">
              <UserRound size={16} />
              Meu perfil operacional
            </Button>
          </div>
        </Panel>

        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <Settings2 size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Aparência</p>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-stone-900">
            Tema rápido no topo e persistido por usuário
          </h2>
          <p className="mt-3 text-sm leading-7 text-stone-600">
            O toggle superior agora salva o tema neste tenant. Aqui você também pode revisar e alterar esse modo quando quiser.
          </p>
          <div className="mt-5">
            <ThemeModeToggle currentTheme={preferences.themeMode} redirectTo="/workspace/opcoes" />
          </div>
          <form action={updateThemeModeAction} className="mt-5 surface-card-muted rounded-[1.3rem] p-4">
            <input type="hidden" name="redirectTo" value="/workspace/opcoes" />
            <Field label="Modo atual">
              <Select name="themeMode" defaultValue={preferences.themeMode}>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </Select>
            </Field>
            <Button type="submit" variant="secondary" size="sm" className="mt-4">
              Salvar aparência
            </Button>
          </form>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <Phone size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Perfil operacional</p>
          </div>

          {ownProfile ? (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-semibold tracking-[-0.03em] text-stone-900">
                  {ownProfile.name}
                </h2>
                <Badge tone="info">{ownProfile.primaryTeam.name}</Badge>
                <Badge tone="neutral">{ownProfile.roleLabel}</Badge>
              </div>
              <p className="mt-3 text-sm leading-7 text-stone-600">
                Atualize o contato e a disponibilidade que a coordenação usa para escalar e acompanhar sua atuação.
              </p>
              <form action={updateOwnProfileAction} className="mt-5 grid gap-4">
                <input type="hidden" name="redirectTo" value="/workspace/opcoes" />
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Telefone operacional">
                    <Input name="phone" defaultValue={ownProfile.phone} required />
                  </Field>
                  <Field label="Disponibilidade">
                    <Select name="availability" defaultValue={ownProfile.availability}>
                      <option value="available">Disponível</option>
                      <option value="attention">Em atenção</option>
                      <option value="restricted">Restrito</option>
                    </Select>
                  </Field>
                </div>
                <Field label="Próxima disponibilidade">
                  <Input
                    name="nextAvailabilityLabel"
                    defaultValue={ownProfile.nextAvailabilityLabel}
                    required
                  />
                </Field>
                <Field label="Nota para coordenação">
                  <Textarea name="note" defaultValue={ownProfile.note} />
                </Field>
                <div className="surface-card-muted rounded-[1.3rem] p-4">
                  <p className="text-sm font-semibold text-stone-900">Competências em destaque</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {ownProfile.skills.map((skill) => (
                      <Badge key={skill} tone="neutral">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
                <Button type="submit" className="w-full sm:w-fit">
                  Salvar meu perfil operacional
                </Button>
              </form>
            </>
          ) : (
            <div className="surface-card-muted mt-4 rounded-[1.3rem] p-4 text-sm leading-7 text-stone-600">
              Seu usuário ainda não está vinculado a um membro do roster. Quando esse vínculo existir, esta área passa a controlar contato e disponibilidade pessoal.
            </div>
          )}
        </Panel>

        <Panel variant="interactive" className="p-5">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[var(--accent)]" />
            <p className="eyebrow text-[var(--accent)]">Minha experiência</p>
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-stone-900">
            Atalhos e pontos de retorno
          </h2>
          <div className="mt-4 space-y-3">
            <PreferenceSummary
              label="Abertura padrão em eventos"
              value={eventDefaultHref ?? "Ainda usa a rota base do módulo"}
            />
            <PreferenceSummary
              label="Abertura padrão em membros"
              value={memberDefaultHref ?? "Ainda usa a rota base do módulo"}
            />
            <PreferenceSummary
              label="Atalhos salvos"
              value={`${savedEventViews.length + savedMemberViews.length} atalhos pessoais`}
            />
          </div>
          <div className="mt-5 grid gap-3">
            <Button asChild variant="secondary" size="sm" href="/workspace/eventos">
              Abrir Eventos e revisar visão padrão
            </Button>
            <Button asChild variant="outline" size="sm" href="/workspace/membros">
              Abrir Membros e revisar atalhos
            </Button>
          </div>
          <p className="mt-5 text-sm leading-7 text-stone-600">
            Esta página passa a ser o ponto central para preferências pessoais. Próximas evoluções podem entrar aqui sem espalhar controles pela navegação.
          </p>
        </Panel>
      </section>
    </div>
  );
}

function InfoTile({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: ComponentType<{ size?: number; className?: string }>;
}) {
  return (
    <article className="surface-card-muted rounded-[1.3rem] px-4 py-4">
      <div className="flex items-center gap-2">
        {Icon ? <Icon size={14} className="text-[var(--accent)]" /> : null}
        <p className="field-label">{label}</p>
      </div>
      <p className="mt-3 text-sm leading-7 text-stone-700">{value}</p>
    </article>
  );
}

function PreferenceSummary({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <article className="surface-card-muted rounded-[1.3rem] px-4 py-4">
      <p className="field-label">{label}</p>
      <p className="mt-3 text-sm leading-7 text-stone-700">{value}</p>
    </article>
  );
}

function getSingleValue(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}
