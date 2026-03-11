import type { MemberDirectoryEntry } from "../lib/member-insights";
import type { TeamOption } from "../server/people-store";
import { Button } from "@/shared/components/ui/button";
import { Field, Input, Select, Textarea } from "@/shared/components/ui/input";

interface MemberCrudFormProps {
  action: (formData: FormData) => Promise<void>;
  member?: MemberDirectoryEntry;
  returnTo: string;
  submitLabel: string;
  teamOptions: TeamOption[];
}

export function MemberCrudForm({
  action,
  member,
  returnTo,
  submitLabel,
  teamOptions,
}: MemberCrudFormProps) {
  const selectedTeamIds = new Set(member?.teamIds ?? []);
  const primaryTeamId = member?.primaryTeamId ?? teamOptions[0]?.id ?? "";

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="redirectTo" value={returnTo} />
      {member ? <input type="hidden" name="memberId" value={member.id} /> : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <Field label="Nome">
          <Input name="name" defaultValue={member?.name ?? ""} required />
        </Field>
        <Field label="Email">
          <Input name="email" type="email" defaultValue={member?.email ?? ""} required />
        </Field>
        <Field label="Telefone">
          <Input name="phone" defaultValue={member?.phone ?? ""} required />
        </Field>
        <Field label="Cargo operacional">
          <Input name="roleLabel" defaultValue={member?.roleLabel ?? ""} required />
        </Field>
        <Field label="Vínculo com auth">
          <Input
            name="linkedUserId"
            defaultValue={member?.linkedUserId ?? ""}
            placeholder="Opcional"
          />
        </Field>
        <Field label="Equipe principal">
          <Select name="primaryTeamId" defaultValue={primaryTeamId} required>
            {teamOptions.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Status">
          <Select name="status" defaultValue={member?.status ?? "active"} required>
            <option value="active">Ativo</option>
            <option value="ramp_up">Ramp-up</option>
            <option value="inactive">Inativo</option>
          </Select>
        </Field>
        <Field label="Prontidão">
          <Select name="readiness" defaultValue={member?.readiness ?? "ready"} required>
            <option value="ready">Pronto para escala</option>
            <option value="shadow">Em sombra</option>
            <option value="paused">Pausado</option>
          </Select>
        </Field>
        <Field label="Disponibilidade">
          <Select name="availability" defaultValue={member?.availability ?? "available"} required>
            <option value="available">Disponível</option>
            <option value="attention">Atenção</option>
            <option value="restricted">Restrito</option>
          </Select>
        </Field>
        <Field label="Carga 30 dias">
          <Input
            name="assignmentsLast30Days"
            type="number"
            min="0"
            max="99"
            defaultValue={member?.assignmentsLast30Days ?? 0}
            required
          />
        </Field>
        <Field label="Taxa de confirmação">
          <Input
            name="confirmationRate"
            type="number"
            min="0"
            max="100"
            defaultValue={member?.confirmationRate ?? 100}
            required
          />
        </Field>
        <Field label="Última atuação">
          <Input
            name="lastServedLabel"
            defaultValue={member?.lastServedLabel ?? ""}
            required
          />
        </Field>
        <Field label="Próxima janela">
          <Input
            name="nextAvailabilityLabel"
            defaultValue={member?.nextAvailabilityLabel ?? ""}
            required
          />
        </Field>
      </div>

      <Field label="Skills (CSV)">
        <Input
          name="skills"
          defaultValue={member?.skills.join(", ") ?? ""}
          placeholder="Switcher, Roteiro visual, Escala"
          required
        />
      </Field>

      <Field label="Equipes vinculadas">
        <div className="surface-card-muted grid gap-3 rounded-[1.35rem] p-4 sm:grid-cols-2">
          {teamOptions.map((team) => (
            <label key={team.id} className="flex items-center gap-3 text-sm text-stone-700">
              <input
                type="checkbox"
                name="teamIds"
                value={team.id}
                defaultChecked={member ? selectedTeamIds.has(team.id) : team.id === primaryTeamId}
              />
              <span>{team.name}</span>
            </label>
          ))}
        </div>
      </Field>

      <Field label="Nota operacional">
        <Textarea name="note" defaultValue={member?.note ?? ""} required />
      </Field>

      <Field label="Próximo passo de formação">
        <Textarea
          name="trainingFocus"
          defaultValue={member?.trainingFocus ?? ""}
          placeholder="Opcional"
        />
      </Field>

      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}
