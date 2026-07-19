"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hasSupabaseEnv } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.email("Informe um e-mail válido."),
  senha: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),
});

export async function signIn(formData: FormData) {
  const result = loginSchema.safeParse({
    email: formData.get("email"),
    senha: formData.get("senha"),
  });

  if (!result.success) {
    redirect(`/login?erro=${encodeURIComponent(result.error.issues[0].message)}`);
  }

  if (!hasSupabaseEnv()) {
    redirect(
      `/login?erro=${encodeURIComponent("Conecte o projeto ao Supabase para entrar.")}`,
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: result.data.email,
    password: result.data.senha,
  });

  if (error) {
    redirect(`/login?erro=${encodeURIComponent("E-mail ou senha incorretos.")}`);
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signOut() {
  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }

  revalidatePath("/", "layout");
  redirect("/login");
}
