import type { LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";

export function ComingSoon({
  title,
  description,
  icon: Icon,
  phase,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  phase: string;
}) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1500px] flex-col px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header>
        <Badge variant="secondary">{phase}</Badge>
        <h1 className="mt-4 text-3xl font-bold tracking-[-0.035em]">{title}</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      </header>
      <div className="mt-8 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed bg-card/50 px-6 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-base font-semibold">Estrutura preparada</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          Este módulo será implementado na fase correspondente. A rota e a
          navegação já estão prontas para evoluir sem retrabalho.
        </p>
      </div>
    </div>
  );
}
