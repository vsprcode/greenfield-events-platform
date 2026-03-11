import { ShieldAlert } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Panel } from "@/shared/components/ui/panel";

export default function UnauthorizedPage() {
  return (
    <main className="project-shell min-h-screen px-5 py-6 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-3xl items-center justify-center py-12">
        <Panel variant="elevated" className="w-full p-7 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[rgba(248,221,212,0.72)]">
            <ShieldAlert size={28} className="text-[var(--accent)]" />
          </div>
          <h1 className="mt-5 text-3xl font-semibold tracking-[-0.04em]">
            Acesso não autorizado
          </h1>
          <p className="mt-4 text-sm leading-7 text-stone-600 sm:text-base">
            Seu papel atual não possui permissão para acessar esta área. Volte ao
            workspace ou entre com uma conta demo diferente.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild href="/workspace" variant="accent">
              Voltar ao workspace
            </Button>
            <Button variant="outline" asChild href="/login">
              Trocar de conta
            </Button>
          </div>
        </Panel>
      </div>
    </main>
  );
}
