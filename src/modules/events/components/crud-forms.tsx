import { Button } from "@/shared/components/ui/button";
import { Field, Input, Select, Textarea } from "@/shared/components/ui/input";
import type { TeamOption } from "@/modules/members/server/people-store";
import type { EventDirectoryEntry } from "../lib/event-insights";
import type { MemberOption } from "../server/event-store";

export function EventCrudForm({
  action,
  event,
  returnTo,
  submitLabel,
}: {
  action: (formData: FormData) => Promise<void>;
  event?: EventDirectoryEntry;
  returnTo: string;
  submitLabel: string;
}) {
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="redirectTo" value={returnTo} />
      {event ? <input type="hidden" name="eventId" value={event.id} /> : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <Field label="Título">
          <Input name="title" defaultValue={event?.title ?? ""} required />
        </Field>
        <Field label="Slug">
          <Input name="slug" defaultValue={event?.slug ?? ""} required />
        </Field>
        <Field label="Tipo">
          <Input name="eventType" defaultValue={event?.eventType ?? ""} required />
        </Field>
        <Field label="Status">
          <Select name="status" defaultValue={event?.status ?? "draft"} required>
            <option value="draft">Draft</option>
            <option value="scheduled">Planejado</option>
            <option value="published">Publicado</option>
            <option value="completed">Concluído</option>
          </Select>
        </Field>
        <Field label="Início">
          <Input
            name="startsAt"
            type="datetime-local"
            defaultValue={formatDateTimeLocal(event?.startsAt)}
            required
          />
        </Field>
        <Field label="Fim">
          <Input
            name="endsAt"
            type="datetime-local"
            defaultValue={formatDateTimeLocal(event?.endsAt)}
            required
          />
        </Field>
        <Field label="Local">
          <Input name="location" defaultValue={event?.location ?? ""} required />
        </Field>
        <Field label="Foco operacional">
          <Input
            name="operationFocus"
            defaultValue={event?.operationFocus ?? ""}
            required
          />
        </Field>
      </div>

      <Field label="Notas do evento">
        <Textarea name="notes" defaultValue={event?.notes ?? ""} required />
      </Field>

      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}

export function RequirementCrudForm({
  action,
  requirement,
  returnTo,
  submitLabel,
  eventId,
  eventTitle,
  teamOptions,
}: {
  action: (formData: FormData) => Promise<void>;
  requirement?: EventDirectoryEntry["requirements"][number];
  returnTo: string;
  submitLabel: string;
  eventId: string;
  eventTitle: string;
  teamOptions: TeamOption[];
}) {
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="redirectTo" value={returnTo} />
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="eventTitle" value={eventTitle} />
      {requirement ? <input type="hidden" name="requirementId" value={requirement.id} /> : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <Field label="Equipe">
          <Select
            name="teamId"
            defaultValue={requirement?.team.id ?? teamOptions[0]?.id ?? ""}
            required
          >
            {teamOptions.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Qtd. necessária">
          <Input
            name="requiredCount"
            type="number"
            min="1"
            max="20"
            defaultValue={requirement?.requiredCount ?? 1}
            required
          />
        </Field>
      </div>

      <Field label="Instruções">
        <Textarea name="instructions" defaultValue={requirement?.instructions ?? ""} required />
      </Field>

      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}

export function AssignmentCrudForm({
  action,
  assignment,
  returnTo,
  submitLabel,
  eventId,
  eventTitle,
  teamOptions,
  memberOptions,
}: {
  action: (formData: FormData) => Promise<void>;
  assignment?: EventDirectoryEntry["assignments"][number];
  returnTo: string;
  submitLabel: string;
  eventId: string;
  eventTitle: string;
  teamOptions: TeamOption[];
  memberOptions: MemberOption[];
}) {
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="redirectTo" value={returnTo} />
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="eventTitle" value={eventTitle} />
      {assignment ? <input type="hidden" name="assignmentId" value={assignment.id} /> : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <Field label="Equipe">
          <Select
            name="teamId"
            defaultValue={assignment?.team.id ?? teamOptions[0]?.id ?? ""}
            required
          >
            {teamOptions.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Pessoa">
          <Select
            name="memberId"
            defaultValue={assignment?.member.id ?? memberOptions[0]?.id ?? ""}
            required
          >
            {memberOptions.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name} · {member.roleLabel}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Função no evento">
          <Input name="roleLabel" defaultValue={assignment?.roleLabel ?? ""} required />
        </Field>
      </div>

      <Field label="Notas da alocação">
        <Textarea name="notes" defaultValue={assignment?.notes ?? ""} required />
      </Field>

      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}

export function EventAssetForm({
  action,
  returnTo,
  eventId,
  eventTitle,
}: {
  action: (formData: FormData) => Promise<void>;
  returnTo: string;
  eventId: string;
  eventTitle: string;
}) {
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="redirectTo" value={returnTo} />
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="eventTitle" value={eventTitle} />

      <div className="grid gap-4 xl:grid-cols-2">
        <Field label="Tipo">
          <Select name="kind" defaultValue="link" required>
            <option value="link">Link</option>
            <option value="document">Documento</option>
            <option value="lyric">Letras</option>
            <option value="reference">Referência</option>
          </Select>
        </Field>
        <Field label="Audiência">
          <Select name="audience" defaultValue="all" required>
            <option value="all">Todos</option>
            <option value="leaders">Liderança</option>
            <option value="team">Equipe</option>
          </Select>
        </Field>
        <Field label="Rótulo">
          <Input name="label" required />
        </Field>
        <Field label="URL">
          <Input name="url" type="url" required />
        </Field>
      </div>

      <Button type="submit">Adicionar material</Button>
    </form>
  );
}

export function ChecklistItemForm({
  action,
  returnTo,
  eventId,
  eventTitle,
  teamOptions,
}: {
  action: (formData: FormData) => Promise<void>;
  returnTo: string;
  eventId: string;
  eventTitle: string;
  teamOptions: TeamOption[];
}) {
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="redirectTo" value={returnTo} />
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="eventTitle" value={eventTitle} />

      <div className="grid gap-4 xl:grid-cols-2">
        <Field label="Seção">
          <Input name="section" required />
        </Field>
        <Field label="Equipe dona">
          <Select name="ownerTeamId" defaultValue="">
            <option value="">Sem equipe fixa</option>
            {teamOptions.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Item">
        <Input name="label" required />
      </Field>

      <Button type="submit">Adicionar checklist</Button>
    </form>
  );
}

function formatDateTimeLocal(value?: string) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}
