import { ArrowRight, Layers3, LockKeyhole } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hasSupabaseEnv } from "@/lib/supabase/config";

import { signIn } from "./actions";

type LoginPageProps = {
  searchParams: Promise<{ erro?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { erro } = await searchParams;
  const configured = hasSupabaseEnv();

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[minmax(420px,0.85fr)_1.15fr]">
      <section className="flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Layers3 className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-lg font-bold tracking-tight">Inception</p>
              <p className="text-xs text-muted-foreground">Sistema de ofertas MVT</p>
            </div>
          </div>

          <Card className="border-border/80 shadow-[0_18px_60px_-35px_oklch(0.35_0.16_282/0.4)]">
            <CardHeader>
              <CardTitle className="text-2xl">Entre na sua operação</CardTitle>
              <CardDescription>
                Use o e-mail e a senha cadastrados para sua equipe.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={signIn} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="voce@empresa.com"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="senha">Senha</Label>
                    <span className="text-xs text-muted-foreground">
                      Acesso interno
                    </span>
                  </div>
                  <Input
                    id="senha"
                    name="senha"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    minLength={6}
                    required
                  />
                </div>

                {erro ? (
                  <p
                    className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
                    role="alert"
                  >
                    {erro}
                  </p>
                ) : null}

                {!configured ? (
                  <p className="rounded-lg bg-warning/12 px-3 py-2 text-sm text-foreground">
                    Ambiente de demonstração. Configure o Supabase no arquivo
                    <code className="mx-1 font-mono text-xs">.env.local</code>
                    para habilitar o login.
                  </p>
                ) : null}

                <Button className="w-full" type="submit" disabled={!configured}>
                  Entrar
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </form>
            </CardContent>
          </Card>

          <p className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <LockKeyhole className="size-3.5" aria-hidden="true" />
            Acesso restrito à equipe
          </p>
        </div>
      </section>

      <section className="relative hidden overflow-hidden bg-sidebar p-14 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 75% 20%, oklch(0.58 0.22 282 / 0.35), transparent 30%), radial-gradient(circle at 15% 85%, oklch(0.48 0.15 245 / 0.2), transparent 32%)",
          }}
        />
        <div className="relative ml-auto max-w-xl">
          <span className="inline-flex rounded-full border border-sidebar-border bg-sidebar-accent/50 px-3 py-1 text-xs font-medium text-sidebar-foreground">
            Da ideia à operação
          </span>
          <h1 className="mt-6 text-5xl font-semibold leading-[1.08] tracking-[-0.04em]">
            Toda oferta avança com contexto, critério e dono.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-sidebar-foreground/65">
            Concepção MVT, validação e esteira de produção reunidas em um fluxo
            claro para a equipe inteira.
          </p>
        </div>
        <p className="relative text-sm text-sidebar-foreground/45">
          Clareza para decidir. Ritmo para lançar.
        </p>
      </section>
    </main>
  );
}
