import { Library, Search } from "lucide-react";

import { ReferenceCard } from "@/components/modeling/reference-card";
import { ReferenceFormDialog } from "@/components/modeling/reference-form-dialog";
import { Input } from "@/components/ui/input";
import { getSwipeReferences } from "@/lib/data/modeling";

type SwipeFilePageProps = {
  searchParams: Promise<{ busca?: string }>;
};

export default async function SwipeFilePage({
  searchParams,
}: SwipeFilePageProps) {
  const [{ busca = "" }, references] = await Promise.all([
    searchParams,
    getSwipeReferences(),
  ]);
  const query = busca.trim().toLocaleLowerCase("pt-BR");
  const filtered = references.filter((reference) =>
    [
      reference.nome,
      reference.nicho,
      reference.notas,
      reference.tags.join(" "),
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase("pt-BR")
      .includes(query),
  );

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-primary">
            <Library className="size-4" aria-hidden="true" />
            Inteligência de mercado
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em]">
            Swipe File
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {references.length}{" "}
            {references.length === 1
              ? "referência catalogada"
              : "referências catalogadas"}
          </p>
        </div>
        <ReferenceFormDialog />
      </header>

      <div className="relative mt-7 max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <form>
          <Input
            name="busca"
            defaultValue={busca}
            placeholder="Buscar por oferta, nicho ou tag"
            className="pl-9"
          />
        </form>
      </div>

      {filtered.length ? (
        <section className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((reference) => (
            <ReferenceCard key={reference.id} reference={reference} />
          ))}
        </section>
      ) : (
        <section className="mt-6 flex min-h-96 flex-col items-center justify-center rounded-xl border border-dashed bg-card/50 px-6 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
            <Library className="size-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-semibold">
            {references.length
              ? "Nenhuma referência encontrada"
              : "Seu Swipe File está vazio"}
          </h2>
          <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">
            {references.length
              ? "Tente outra busca para localizar uma oferta concorrente."
              : "Salve páginas, anúncios e aprendizados para usar nas próximas modelagens."}
          </p>
        </section>
      )}
    </div>
  );
}
