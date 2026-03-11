import type { TeamDirectoryEntry } from "../lib/member-insights";
import { Button } from "@/shared/components/ui/button";
import { Field, Input, Textarea } from "@/shared/components/ui/input";

interface TeamCrudFormProps {
  action: (formData: FormData) => Promise<void>;
  team?: TeamDirectoryEntry;
  returnTo: string;
  submitLabel: string;
}

export function TeamCrudForm({
  action,
  team,
  returnTo,
  submitLabel,
}: TeamCrudFormProps) {
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="redirectTo" value={returnTo} />
      {team ? <input type="hidden" name="teamId" value={team.id} /> : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <Field label="Nome">
          <Input name="name" defaultValue={team?.name ?? ""} required />
        </Field>
        <Field label="Slug">
          <Input name="slug" defaultValue={team?.slug ?? ""} required />
        </Field>
        <Field label="Liderança">
          <Input name="lead" defaultValue={team?.lead ?? ""} required />
        </Field>
        <Field label="Capacidade alvo">
          <Input
            name="targetCapacity"
            type="number"
            min="1"
            max="100"
            defaultValue={team?.targetCapacity ?? 3}
            required
          />
        </Field>
        <Field label="Mínimo por evento">
          <Input
            name="minimumPerEvent"
            type="number"
            min="1"
            max="20"
            defaultValue={team?.minimumPerEvent ?? 1}
            required
          />
        </Field>
        <Field label="Foco">
          <Input name="focusLabel" defaultValue={team?.focusLabel ?? ""} required />
        </Field>
      </div>

      <Field label="Missão">
        <Textarea name="mission" defaultValue={team?.mission ?? ""} required />
      </Field>

      <Field label="Onboarding">
        <Textarea name="onboardingTrack" defaultValue={team?.onboardingTrack ?? ""} required />
      </Field>

      <Field label="Skills requeridas (CSV)">
        <Input
          name="requiredSkills"
          defaultValue={team?.requiredSkills.join(", ") ?? ""}
          placeholder="Mesa digital, Monitoração, Line check"
          required
        />
      </Field>

      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}
