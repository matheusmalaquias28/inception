"use client";

import {
  ExternalLink,
  File,
  FileUp,
  Link2,
  LoaderCircle,
  Paperclip,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Attachment } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/client";

function safeFileName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .toLowerCase();
}

export function AttachmentManager({
  offerId = null,
  referenceId = null,
  elementId = null,
  taskId = null,
  initialAttachments,
  compact = false,
}: {
  offerId?: string | null;
  referenceId?: string | null;
  elementId?: string | null;
  taskId?: string | null;
  initialAttachments?: Attachment[];
  compact?: boolean;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const inputRef = useRef<HTMLInputElement>(null);
  const [attachments, setAttachments] = useState(initialAttachments ?? []);
  const [loading, setLoading] = useState(initialAttachments === undefined);
  const [uploading, setUploading] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkName, setLinkName] = useState("");
  const [linkUrl, setLinkUrl] = useState("");

  useEffect(() => {
    if (initialAttachments !== undefined) return;
    let active = true;

    async function load() {
      let query = supabase.from("attachments").select("*");
      query = elementId
        ? query.eq("element_id", elementId)
        : referenceId
          ? query.eq("reference_id", referenceId)
          : taskId
            ? query.eq("task_id", taskId)
            : query.eq("offer_id", offerId!);
      const { data, error } = await query.order("created_at", {
        ascending: false,
      });

      if (!active) return;
      if (error) {
        toast.error("Não foi possível carregar os anexos", {
          description: error.message,
        });
      } else {
        setAttachments(data);
      }
      setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, [elementId, initialAttachments, offerId, referenceId, supabase, taskId]);

  async function getUserId() {
    const { data, error } = await supabase.auth.getClaims();
    const userId = data?.claims?.sub;
    if (error || !userId) throw new Error("Sessão inválida.");
    return userId;
  }

  async function uploadFile(file: globalThis.File) {
    if (file.size > 50 * 1024 * 1024) {
      toast.error("O arquivo deve ter no máximo 50 MB.");
      return;
    }

    setUploading(true);
    try {
      const userId = await getUserId();
      const folder = offerId
        ? `offers/${offerId}`
        : `references/${referenceId}`;
      const path = `${folder}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
      const { error: uploadError } = await supabase.storage
        .from("inception-files")
        .upload(path, file, {
          contentType: file.type || undefined,
          upsert: false,
        });
      if (uploadError) throw uploadError;

      const { data, error } = await supabase
        .from("attachments")
        .insert({
          offer_id: offerId,
          element_id: elementId,
          reference_id: referenceId,
          task_id: taskId,
          tipo: "arquivo",
          storage_path: path,
          nome: file.name,
          created_by: userId,
        })
        .select("*")
        .single();

      if (error) {
        await supabase.storage.from("inception-files").remove([path]);
        throw error;
      }

      setAttachments((items) => [data, ...items]);
      toast.success("Arquivo enviado");
      router.refresh();
    } catch (error) {
      toast.error("Não foi possível enviar o arquivo", {
        description: error instanceof Error ? error.message : "Tente novamente.",
      });
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function addLink() {
    try {
      const parsedUrl = new URL(linkUrl);
      const userId = await getUserId();
      const { data, error } = await supabase
        .from("attachments")
        .insert({
          offer_id: offerId,
          element_id: elementId,
          reference_id: referenceId,
          task_id: taskId,
          tipo: "link",
          url: parsedUrl.toString(),
          nome: linkName.trim() || parsedUrl.hostname,
          created_by: userId,
        })
        .select("*")
        .single();

      if (error) throw error;
      setAttachments((items) => [data, ...items]);
      setLinkName("");
      setLinkUrl("");
      setLinkOpen(false);
      toast.success("Link adicionado");
      router.refresh();
    } catch (error) {
      toast.error("Não foi possível adicionar o link", {
        description:
          error instanceof Error ? error.message : "Verifique o endereço.",
      });
    }
  }

  async function openAttachment(attachment: Attachment) {
    if (attachment.tipo === "link" && attachment.url) {
      window.open(attachment.url, "_blank", "noopener,noreferrer");
      return;
    }
    if (!attachment.storage_path) return;

    const { data, error } = await supabase.storage
      .from("inception-files")
      .createSignedUrl(attachment.storage_path, 3600);
    if (error) {
      toast.error("Não foi possível abrir o arquivo", {
        description: error.message,
      });
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function removeAttachment(attachment: Attachment) {
    const { error } = await supabase
      .from("attachments")
      .delete()
      .eq("id", attachment.id);
    if (error) {
      toast.error("Não foi possível remover", { description: error.message });
      return;
    }
    if (attachment.storage_path) {
      await supabase.storage
        .from("inception-files")
        .remove([attachment.storage_path]);
    }
    setAttachments((items) => items.filter((item) => item.id !== attachment.id));
    toast.success("Anexo removido");
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void uploadFile(file);
          }}
        />
        <Button
          variant={compact ? "ghost" : "outline"}
          size={compact ? "sm" : "default"}
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <FileUp className="size-4" aria-hidden="true" />
          )}
          Enviar arquivo
        </Button>

        <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
          <DialogTrigger asChild>
            <Button
              variant={compact ? "ghost" : "outline"}
              size={compact ? "sm" : "default"}
            >
              <Link2 className="size-4" aria-hidden="true" />
              Adicionar link
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar link</DialogTitle>
              <DialogDescription>
                Salve uma página, documento ou ativo relacionado.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label htmlFor="attachment-name">Nome</Label>
                <Input
                  id="attachment-name"
                  value={linkName}
                  onChange={(event) => setLinkName(event.target.value)}
                  placeholder="Ex.: Landing page final"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="attachment-url">Endereço</Label>
                <Input
                  id="attachment-url"
                  type="url"
                  value={linkUrl}
                  onChange={(event) => setLinkUrl(event.target.value)}
                  placeholder="https://"
                />
              </div>
              <Button
                className="w-full"
                disabled={!linkUrl.trim()}
                onClick={addLink}
              >
                Salvar link
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Carregando anexos...
        </div>
      ) : attachments.length ? (
        <div className="mt-4 divide-y rounded-xl border">
          {attachments.map((attachment) => (
            <div
              key={attachment.id}
              className="flex items-center gap-3 px-3 py-3"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                {attachment.tipo === "arquivo" ? (
                  <File className="size-4" aria-hidden="true" />
                ) : (
                  <Link2 className="size-4" aria-hidden="true" />
                )}
              </span>
              <button
                type="button"
                onClick={() => openAttachment(attachment)}
                className="min-w-0 flex-1 truncate text-left text-sm font-medium hover:text-primary"
              >
                {attachment.nome}
              </button>
              <Badge variant="outline" className="hidden sm:inline-flex">
                {attachment.tipo === "arquivo" ? "Arquivo" : "Link"}
              </Badge>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => openAttachment(attachment)}
                aria-label={`Abrir ${attachment.nome}`}
              >
                <ExternalLink className="size-4" aria-hidden="true" />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={`Remover ${attachment.nome}`}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Remover anexo?</AlertDialogTitle>
                    <AlertDialogDescription>
                      “{attachment.nome}” será removido permanentemente.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={() => removeAttachment(attachment)}
                    >
                      Remover
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed text-center">
          <Paperclip className="size-5 text-muted-foreground" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium">Nenhum anexo ainda</p>
        </div>
      )}
    </div>
  );
}
