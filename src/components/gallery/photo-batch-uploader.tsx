"use client";

import { ImagePlus, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { prepareMediaUploadAction } from "@/lib/actions/gallery";
import { GALLERY_PHOTO_SIZE, UPLOAD_BATCH_MAX } from "@/lib/constants/gallery";
import { resizeImage } from "@/lib/image-resize";
import { createClient } from "@/lib/supabase/client";
import type { UploadFolder } from "@/lib/validations/gallery";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type Props = {
  folder: UploadFolder;
  /** Registra no banco um arquivo já enviado ao Storage. */
  register: (path: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  /** Chamada ao fim do lote (limpeza e revalidação no servidor). */
  onFinish?: () => Promise<void>;
  /** Campos extras exibidos antes do botão (tipo, prova…). */
  children?: ReactNode;
  label?: string;
  maxFiles?: number;
};

const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024;

/**
 * Envio de várias fotos: cada uma é comprimida no navegador, enviada direto
 * ao Storage num caminho escolhido pelo servidor e registrada no banco
 * (o servidor confere o arquivo antes de gravar).
 */
export function PhotoBatchUploader({
  folder,
  register,
  onFinish,
  children,
  label = "Enviar fotos",
  maxFiles = UPLOAD_BATCH_MAX,
}: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  async function uploadOne(file: File): Promise<string | null> {
    if (!ACCEPT.split(",").includes(file.type)) return `${file.name}: formato não suportado (use JPG, PNG ou WEBP).`;
    if (file.size > MAX_ORIGINAL_BYTES) return `${file.name}: arquivo muito grande (máximo 25 MB).`;
    try {
      const blob = await resizeImage(file, GALLERY_PHOTO_SIZE);
      const prepared = await prepareMediaUploadAction({ folder, contentType: blob.type, size: blob.size });
      if (!prepared.ok) return `${file.name}: ${prepared.error}`;
      const { error } = await createClient()
        .storage.from("media")
        .uploadToSignedUrl(prepared.path, prepared.token, blob, { contentType: blob.type, cacheControl: "3600" });
      if (error) return `${file.name}: falha no envio. Verifique sua conexão.`;
      const result = await register(prepared.path);
      return result.ok ? null : `${file.name}: ${result.error}`;
    } catch (err) {
      return `${file.name}: ${err instanceof Error ? err.message : "não foi possível enviar."}`;
    }
  }

  async function handleFiles(list: FileList) {
    const files = Array.from(list).slice(0, maxFiles);
    setErrors([]);
    setSuccess(null);
    const failures: string[] = [];
    if (list.length > maxFiles) failures.push(`Só as primeiras ${maxFiles} fotos foram enviadas. Envie o restante em seguida.`);
    setProgress({ done: 0, total: files.length });
    let sent = 0;
    // Uma por vez: menos memória no celular e mensagens de erro por arquivo.
    for (const [index, file] of files.entries()) {
      const failure = await uploadOne(file);
      if (failure) failures.push(failure);
      else sent++;
      setProgress({ done: index + 1, total: files.length });
    }
    await onFinish?.();
    setProgress(null);
    setErrors(failures);
    if (sent > 0) setSuccess(sent === 1 ? "1 foto enviada." : `${sent} fotos enviadas.`);
    if (inputRef.current) inputRef.current.value = "";
    router.refresh();
  }

  const busy = progress !== null;

  return (
    <div className="space-y-4">
      {children}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          if (event.target.files?.length) void handleFiles(event.target.files);
        }}
      />
      <Button onClick={() => inputRef.current?.click()} disabled={busy} aria-busy={busy}>
        {busy ? (
          <>
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Enviando {Math.min(progress.done + 1, progress.total)} de {progress.total}…
          </>
        ) : (
          <>
            <ImagePlus className="size-4" aria-hidden="true" />
            {label}
          </>
        )}
      </Button>
      <p className="text-xs text-navy-400">
        JPG, PNG ou WEBP. Até {maxFiles} por vez; as fotos são reduzidas antes do envio.
      </p>
      <div aria-live="polite" className="space-y-2">
        {success ? <Alert tone="success">{success}</Alert> : null}
        {errors.length ? (
          <Alert tone="error">
            <ul className="space-y-1">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </Alert>
        ) : null}
      </div>
    </div>
  );
}
