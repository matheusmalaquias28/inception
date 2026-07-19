import { Columns3, ListChecks, Settings2 } from "lucide-react";

import { ColumnManager } from "@/components/settings/column-manager";
import { PipelineTemplateManager } from "@/components/settings/pipeline-template-manager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getKanbanColumns } from "@/lib/data/offers";
import { getPipelineTemplates } from "@/lib/data/pipeline";

export default async function SettingsPage() {
  const [columns, pipelineTemplates] = await Promise.all([
    getKanbanColumns(),
    getPipelineTemplates(),
  ]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header>
        <div className="flex items-center gap-2 text-sm font-medium text-primary">
          <Settings2 className="size-4" aria-hidden="true" />
          Administração
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em]">
          Configurações
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ajuste a estrutura operacional usada por toda a equipe.
        </p>
      </header>

      <Card className="mt-7">
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
              <Columns3 className="size-4" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>Colunas do kanban</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Crie, renomeie, reordene ou remova etapas do pipeline.
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ColumnManager initialColumns={columns} />
        </CardContent>
      </Card>

      <Card className="mt-7">
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
              <ListChecks className="size-4" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>Template da esteira</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Novas ofertas recebem estas tarefas na ordem definida.
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <PipelineTemplateManager initialTasks={pipelineTemplates} />
        </CardContent>
      </Card>
    </div>
  );
}
