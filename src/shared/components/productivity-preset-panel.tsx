import Link from "next/link";
import {
  deleteModuleViewAction,
  saveModuleDefaultViewAction,
  saveModuleViewAction,
} from "@/modules/productivity/server/actions";
import type { ProductivityModuleKey, SavedModuleView } from "@/modules/productivity/model/productivity";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Field, Input } from "./ui/input";

export function ProductivityPresetPanel({
  moduleKey,
  currentHref,
  redirectTo,
  savedViews,
  title,
  description,
}: {
  moduleKey: ProductivityModuleKey;
  currentHref: string;
  redirectTo: string;
  savedViews: SavedModuleView[];
  title: string;
  description: string;
}) {
  return (
    <details className="surface-card-strong p-4">
      <summary className="action-link cursor-pointer text-sm">Gerenciar atalhos</summary>
      <div className="mt-4 space-y-4">
        <div>
          <p className="eyebrow text-[var(--accent)]">{title}</p>
          <p className="mt-2 text-sm leading-7 text-stone-600">{description}</p>
        </div>

        <form action={saveModuleViewAction} className="grid gap-3 md:grid-cols-[1fr_auto]">
          <input type="hidden" name="moduleKey" value={moduleKey} />
          <input type="hidden" name="href" value={currentHref} />
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <Field label="Nome do atalho" className="md:col-span-1">
            <Input name="label" placeholder="Ex.: Pendências da noite" maxLength={36} />
          </Field>
          <Button type="submit" variant="secondary" className="md:self-end">
            Salvar atalho
          </Button>
        </form>

        <form action={saveModuleDefaultViewAction} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="moduleKey" value={moduleKey} />
          <input type="hidden" name="href" value={currentHref} />
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <Button type="submit" variant="outline" size="sm">
            Tornar esta visão o padrão
          </Button>
          <p className="text-sm leading-7 text-stone-600">
            Ao abrir o módulo sem filtros na URL, esta visão será retomada.
          </p>
        </form>

        {savedViews.length ? (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-stone-900">Atalhos persistidos</p>
            {savedViews.map((view) => (
              <div
                key={view.id}
                className="surface-card-muted flex flex-wrap items-center justify-between gap-3 rounded-[1.2rem] px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={view.href} className="text-sm font-semibold text-stone-900">
                      {view.label}
                    </Link>
                    {view.isDefault ? <Badge tone="accent">Padrão</Badge> : null}
                  </div>
                  <p className="mt-1 truncate text-sm text-stone-600">{view.href}</p>
                </div>
                <form action={deleteModuleViewAction}>
                  <input type="hidden" name="moduleKey" value={moduleKey} />
                  <input type="hidden" name="viewId" value={view.id} />
                  <input type="hidden" name="redirectTo" value={redirectTo} />
                  <Button type="submit" variant="ghost" size="sm">
                    Remover
                  </Button>
                </form>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </details>
  );
}
